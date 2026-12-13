#!/usr/bin/env python3
"""Rollt geänderte Salt-States über die Salt-API aus.

Aufruf aus .gitea/workflows/deploy.yaml. Nur Python-Standardbibliothek.

Lokal testen ohne Salt-API:
    DRY_RUN=1 BEFORE_SHA=origin/master .gitea/scripts/deploy.py

Umgebungsvariablen:
    SALT_API_URL, SALT_USER, SALT_PASSWORD  Zugang zur Salt-API (nicht nötig bei DRY_RUN=1)
    EVENT_NAME   push | workflow_dispatch (workflow_dispatch = Highstate auf allen Minions)
    BEFORE_SHA   Commit vor dem Push; leer/ungültig -> HEAD~1
    DRY_RUN=1    nur anzeigen, was ausgeführt würde
    SALT_BATCH   so viele Minions gleichzeitig (Standard 2, schont die Infrastruktur)
    VERBOSE=1    auch unveränderte States einzeln auflisten
    NO_COLOR=1   keine ANSI-Farben

Regeln:
    - states/top.sls, common/, debian/, alpine/ oder pillars/top.sls geändert -> Highstate auf '*'
    - Pillar geändert -> Highstate auf den Minions, denen sie in pillars/top.sls zugeordnet ist
      (pillars/environments/production/gitea.sls = environments.production.gitea;
      eine Pillar für '*' wie common -> Highstate auf '*')
    - sonst pro geändertem State: Minions laut top.sls + Minions von States,
      die ihn per include/import einbinden (z. B. services/apache)
    - State nirgends zugeordnet -> übersprungen (nie auf '*' anwenden)
"""
from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
from functools import partial
from json import JSONDecodeError, dumps, load
from os import environ
from pathlib import Path
from re import MULTILINE, escape, fullmatch, match
from re import compile as compile_regex
from subprocess import run
from sys import exit as sys_exit
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

STATES_DIR = Path("states")
TOP_FILE = STATES_DIR / "top.sls"
PILLAR_TOP_FILE = Path("pillars") / "top.sls"
GLOBAL_PATTERN = compile_regex(
    r"^(states/top\.sls|states/(common|debian|alpine)/|pillars/top\.sls$)"
)
# Highstates können lange dauern (z. B. Snort-Build ~30 min); gilt pro Batch
API_TIMEOUT = 3600
DEFAULT_BATCH = 2
# Läuft vor jedem state.apply mit (im Highstate über debian/init.sls enthalten):
# repariert abgebrochene dpkg-Läufe, auf Nicht-Debian-Minions ein No-op.
PRE_STATES = ("debian/dpkg",)

# ---------------------------------------------------------------- Ausgabe

def paint(text: str, code: str) -> str:
    """Färbt Text mit einem ANSI-Code ein, außer NO_COLOR ist gesetzt."""
    if environ.get("NO_COLOR"):
        return text
    return f"\033[{code}m{text}\033[0m"


red = partial(paint, code="31")
green = partial(paint, code="32")
yellow = partial(paint, code="33")
cyan = partial(paint, code="36")
dim = partial(paint, code="2")
bold = partial(paint, code="1")


def indent(text: object, prefix: str = "      ") -> str:
    """Rückt jede Zeile von `text` mit `prefix` ein."""
    return "\n".join(prefix + line for line in str(text).strip().splitlines())


def section(title: str) -> None:
    """Gibt eine Abschnittsüberschrift aus."""
    line = "=" * 60
    print(f"\n{line}\n==> {title}\n{line}", flush=True)


# ---------------------------------------------------------------- Bericht


def describe_changes(changes: object) -> str:
    """Kurzfassung der Änderungen, ohne Inhalte (Diffs können Secrets enthalten)."""
    if not isinstance(changes, dict):
        return str(changes)
    parts: list[str] = []
    for key, value in changes.items():
        if key == "diff":
            parts.append("Inhalt")
        elif isinstance(value, dict) and key.startswith("/"):
            # file.directory meldet dieselben Änderungen zusätzlich pro Pfad
            if not any(k in changes for k in value):
                parts.extend(value)
        elif isinstance(value, dict) and {"old", "new"} <= value.keys():
            parts.append(f"{key}: {value['old'] or '-'} -> {value['new']}")
        elif isinstance(value, (str, int, float, bool)) and len(str(value)) <= 40:
            parts.append(f"{key}: {value}")
        else:
            parts.append(key)
    return ", ".join(dict.fromkeys(parts))


def state_function(state_key: str) -> str:
    """'pkg_|-qdrant_package_|-qdrant_package_|-installed' -> 'pkg.installed'"""
    parts = state_key.split("_|-")
    return f"{parts[0]}.{parts[-1]}" if len(parts) >= 4 else state_key


def report_without_states(ret: object) -> bool:
    """Bericht für Antworten ohne State-Ergebnisse; liefert True bei Fehlern."""
    if ret is False or ret is None:
        print(f"  {red('✗ Minion hat nicht geantwortet')}\n")
        return True
    if isinstance(ret, list):  # Render-/Kompilierfehler
        print(f"  {red('✗ Fehler beim Rendern:')}")
        for line in ret:
            print(red(indent(line, "    ")))
        print()
        return True
    if isinstance(ret, str):
        print(red(indent(ret, "  ")) + "\n")
        return True
    print(indent(dumps(ret, indent=2), "  ") + "\n")
    return False


def report_state(key: str, state: dict, counts: Counter) -> None:
    """Gibt die Zeile eines States aus und zählt sein Ergebnis in `counts`."""
    label = f"{state_function(key):<18} {state.get('__id__', key)}"

    if state.get("result") is False and state.get("__state_ran__") is False:
        counts["skipped"] += 1
        print(f"  {yellow('↷')} {label}  {dim('(übersprungen: Abhängigkeit fehlgeschlagen)')}")
    elif state.get("result") is False:
        counts["failed"] += 1
        print(f"  {red('✗')} {red(label)}")
        print(red(indent(state.get("comment", ""))))
    elif state.get("changes"):
        counts["changed"] += 1
        print(f"  {green('✓')} {label}  {dim(describe_changes(state['changes']))}")
    elif state.get("result") is None:  # test=True
        counts["changed"] += 1
        print(f"  {yellow('?')} {label}  {dim(str(state.get('comment', '')))}")
    else:
        counts["unchanged"] += 1
        if environ.get("VERBOSE") == "1":
            print(f"  {dim('·')} {dim(label)}")


def report_minion(minion: str, ret: object) -> bool:
    """Gibt den Bericht eines Minions aus; liefert True bei Fehlern."""
    print(bold(cyan(minion)))
    if not isinstance(ret, dict):
        return report_without_states(ret)

    states = sorted(ret.items(), key=lambda kv: kv[1].get("__run_num__", 0))
    counts: Counter = Counter()
    for key, state in states:
        report_state(key, state, counts)
    seconds = sum(float(state.get("duration") or 0) for _, state in states) / 1000

    summary = [f"{len(states)} States", green(f"{counts['changed']} geändert"), f"{counts['unchanged']} unverändert"]
    if counts["failed"]:
        summary.append(red(f"{counts['failed']} fehlgeschlagen"))
    if counts["skipped"]:
        summary.append(yellow(f"{counts['skipped']} übersprungen"))
    summary.append(dim(f"{seconds:.1f}s"))
    print(f"  {' · '.join(summary)}\n")
    return bool(counts["failed"] or counts["skipped"])


def report(response: dict) -> bool:
    """Bericht über eine API-Antwort; liefert True bei Fehlern."""
    results: dict = {}
    for chunk in response.get("return", []):
        if isinstance(chunk, dict):
            results.update(chunk)
    if not results:
        print(red("✗ Kein Minion hat geantwortet (Ziel passt auf keinen Minion?)\n"))
        return True
    errors = [report_minion(m, results[m]) for m in sorted(results)]
    return any(errors)


# ---------------------------------------------------------------- top.sls / States


@dataclass(frozen=True)
class Target:
    """Salt-Ziel: Ausdruck und Target-Typ (glob, compound, ...)."""

    expr: str
    tgt_type: str = "glob"


def parse_top(text: str) -> dict[str, list[Target]]:
    """Ordnet jedem State seine Ziele aus top.sls zu (inkl. `- match: compound`)."""
    mapping: dict[str, list[Target]] = {}
    targets: list[tuple[str, list[str], list[str]]] = []  # (ziel, [match-typ], [states])
    for raw in text.splitlines():
        line = raw.split("#", 1)[0].rstrip()
        if not line.strip():
            continue
        m = match(r"^ {2}(?! )(?!-)(.+?):\s*$", line)
        if m:
            targets.append((m.group(1).strip("'\""), ["glob"], []))
            continue
        m = match(r"^\s+-\s*(.+)$", line)
        if m and targets:
            item = m.group(1).strip()
            mm = match(r"match:\s*(\w+)", item)
            if mm:
                targets[-1][1][0] = mm.group(1)
            else:
                targets[-1][2].append(item)
    for expr, match_type, states in targets:
        for state in states:
            mapping.setdefault(state, []).append(Target(expr, match_type[0]))
    return mapping


def state_of(path: str) -> str | None:
    """'states/database/qdrant/init.sls' -> 'database/qdrant'"""
    parts = path.split("/")
    if len(parts) >= 4 and parts[0] == "states":
        return f"{parts[1]}/{parts[2]}"
    return None


def pillar_of(path: str) -> str | None:
    """'pillars/environments/production/gitea.sls' -> 'environments.production.gitea'

    Wie Salt: 'pillars/k3s/init.sls' -> 'k3s'. Andere Dateien (Templates) -> None.
    """
    if not (path.startswith("pillars/") and path.endswith(".sls")):
        return None
    name = path.removeprefix("pillars/").removesuffix(".sls").removesuffix("/init")
    return name.replace("/", ".")


def states_using(state: str, root: Path = STATES_DIR) -> list[str]:
    """States, die `state` per include oder Jinja-Import verwenden."""
    pattern = compile_regex(
        rf"""(^\s*-\s*|["']){escape(state)}([/."']|\s*$)""", MULTILINE
    )
    users = set()
    for path in root.rglob("*"):
        if path.suffix not in (".sls", ".jinja") or not path.is_file():
            continue
        rel = path.relative_to(root.parent).as_posix()
        user = state_of(rel)
        if user is None or user == state:
            continue
        if pattern.search(path.read_text(encoding="utf-8", errors="replace")):
            users.add(user)
    return sorted(users)


@dataclass(frozen=True)
class Job:
    """Ein Salt-Aufruf, der ausgeführt werden soll."""

    target: Target
    fun: str
    arg: str = ""
    reason: str = ""

    def salt_arg(self) -> str:
        """Argument für Salt; state.apply bekommt PRE_STATES vorangestellt."""
        if self.fun == "state.apply" and self.arg:
            return ",".join((*PRE_STATES, self.arg))
        return self.arg


def pillar_jobs(files: list[str], pillar_top: dict[str, list[Target]]) -> list[Job]:
    """Highstate auf den Minions der geänderten Pillars.

    Eine Pillar kann jeden State des Minions betreffen (z. B. apache + bookstack).
    """
    jobs: list[Job] = []
    for pillar in sorted({p for f in files if (p := pillar_of(f))}):
        targets = pillar_top.get(pillar, [])
        jobs += [Job(t, "state.highstate", reason=f"Pillar {pillar}") for t in targets]
        if not targets:
            print(yellow(f"==> Pillar '{pillar}' ist keinem Minion zugeordnet, übersprungen."))
    return jobs


def plan(
    changed: list[str],
    top: dict[str, list[Target]],
    pillar_top: dict[str, list[Target]] | None = None,
    root: Path = STATES_DIR,
) -> list[Job]:
    """Bestimmt, was für die geänderten Dateien ausgeführt werden muss."""
    salt_files = [f for f in changed if f.startswith(("states/", "pillars/"))]
    if not salt_files:
        return []
    if any(GLOBAL_PATTERN.match(f) for f in salt_files):
        reason = "globale Änderung (top.sls, common, debian, alpine oder pillars/top.sls)"
        return [Job(Target("*"), "state.highstate", reason=reason)]

    jobs = pillar_jobs(salt_files, pillar_top or {})
    star = [job for job in jobs if job.target == Target("*")]
    if star:  # z. B. pillars/common.sls: Highstate auf allen deckt alles andere ab
        return star[:1]
    highstated = {job.target for job in jobs}

    for state in sorted({s for f in salt_files if (s := state_of(f))}):
        found = False
        for target in top.get(state, []):
            jobs.append(Job(target, "state.apply", state))
            found = True
        for user in states_using(state, root):
            for target in top.get(user, []):
                jobs.append(Job(target, "state.apply", user, reason=f"verwendet {state}"))
                found = True
        if not found:
            print(yellow(f"==> '{state}' ist keinem Minion zugeordnet, übersprungen."))
    # Duplikate entfernen (Reihenfolge behalten); state.apply entfällt, wo ohnehin Highstate läuft
    return [
        job for job in dict.fromkeys(jobs)
        if job.fun == "state.highstate" or job.target not in highstated
    ]


# ---------------------------------------------------------------- Git / Salt-API


def changed_files(before: str | None) -> list[str]:
    """Dateien, die seit `before` (bzw. dem letzten Commit) geändert wurden."""

    def valid(ref: str) -> bool:
        return run(
            ["git", "cat-file", "-e", f"{ref}^{{commit}}"], capture_output=True, check=False
        ).returncode == 0

    # Erster Push eines Branches liefert 000…; ungültige SHAs -> letzter Commit
    base = before if before and not fullmatch(r"0+", before) and valid(before) else "HEAD~1"
    out = run(
        ["git", "diff", "--name-only", base, "HEAD"], capture_output=True, text=True, check=True
    )
    return [line for line in out.stdout.splitlines() if line]


class SaltApi:
    """Minimaler Client für den /run-Endpunkt von salt-api (eauth pam)."""

    def __init__(self, url: str, user: str, password: str) -> None:
        self.url = url.rstrip("/") + "/run"
        self.auth = {"username": user, "password": password, "eauth": "pam"}

    def call(self, **params: str) -> dict:
        """Ruft /run mit den Parametern auf und liefert die JSON-Antwort."""
        data = urlencode({**self.auth, **params}).encode()
        req = Request(self.url, data=data, headers={"Accept": "application/json"})
        with urlopen(req, timeout=API_TIMEOUT) as resp:
            return load(resp)

    def minions(self, target: Target) -> list[str]:
        """Minions, die auf `target` passen und erreichbar sind (test.ping)."""
        response = self.call(client="local", tgt=target.expr, tgt_type=target.tgt_type, fun="test.ping")
        found = set()
        for chunk in response.get("return", []):
            if isinstance(chunk, dict):
                found.update(minion for minion, alive in chunk.items() if alive is True)
        return sorted(found)

    def run(self, job: Job, minions: list[str]) -> dict:
        """Führt einen Job über den local-Client auf genau diesen Minions aus."""
        params = {
            "client": "local",
            "tgt": ",".join(minions),
            "tgt_type": "list",
            "fun": job.fun,
        }
        if job.salt_arg():
            params["arg"] = job.salt_arg()
        return self.call(**params)


# ---------------------------------------------------------------- Ablauf


def batches(items: list[str], size: int) -> list[list[str]]:
    """Teilt `items` in Gruppen zu je `size` (mindestens 1)."""
    size = max(size, 1)
    return [items[i:i + size] for i in range(0, len(items), size)]


def run_job(api: SaltApi, job: Job, batch_size: int) -> bool:
    """Rollt einen Job batchweise aus; liefert True bei Fehlern."""
    try:
        minions = api.minions(job.target)
    except (URLError, TimeoutError, JSONDecodeError) as exc:
        print(red(f"✗ Salt-API-Aufruf fehlgeschlagen: {exc}\n"))
        return True
    if not minions:
        print(red("✗ Kein Minion hat geantwortet (Ziel passt auf keinen Minion?)\n"))
        return True

    groups = batches(minions, batch_size)
    failed = False
    for number, group in enumerate(groups, 1):
        print(dim(f"--- Batch {number}/{len(groups)}: {', '.join(group)}"), flush=True)
        try:
            response = api.run(job, group)
        except (URLError, TimeoutError, JSONDecodeError) as exc:
            print(red(f"✗ Salt-API-Aufruf fehlgeschlagen: {exc}\n"))
            failed = True
            continue
        missing = set(group) - {m for c in response.get("return", []) if isinstance(c, dict) for m in c}
        if missing:
            print(red(f"✗ Keine Antwort von: {', '.join(sorted(missing))}\n"))
            failed = True
        if missing != set(group) and report(response):
            failed = True
    return failed


def main() -> int:
    """Einstiegspunkt; liefert den Exit-Code."""
    dry_run = environ.get("DRY_RUN") == "1"
    api = None
    if not dry_run:
        url, user, pw = (environ.get(k, "") for k in ("SALT_API_URL", "SALT_USER", "SALT_PASSWORD"))
        if not (url and user and pw):
            print(
                "::error::SALT_API_URL, SALT_USER oder SALT_PASSWORD fehlt "
                "(Repository-Einstellungen -> Actions -> Secrets)."
            )
            return 1
        api = SaltApi(url, user, pw)
        print("==> Aktualisiere Salt GitFS Fileserver...", flush=True)
        api.call(client="runner", fun="fileserver.update")

    if environ.get("EVENT_NAME") == "workflow_dispatch":
        print("==> Manuell ausgelöst: Highstate auf allen Minions.")
        jobs = [Job(Target("*"), "state.highstate", reason="manuell ausgelöst")]
    else:
        files = changed_files(environ.get("BEFORE_SHA"))
        print("==> Geänderte Dateien:", *files, sep="\n    ")
        jobs = plan(
            files,
            parse_top(TOP_FILE.read_text(encoding="utf-8")),
            parse_top(PILLAR_TOP_FILE.read_text(encoding="utf-8")),
        )
        if not jobs:
            print("==> Keine Salt-Änderungen auszuführen.")
            return 0

    batch_size = int(environ.get("SALT_BATCH") or DEFAULT_BATCH)
    failed = False
    for job in jobs:
        title = f"{job.fun}{f' ({job.arg})' if job.arg else ''} auf '{job.target.expr}' [{job.target.tgt_type}]"
        section(title + (f" – {job.reason}" if job.reason else "") + f" (je {batch_size} Minions)")
        if api is None:
            print("(DRY_RUN) übersprungen")
            continue
        if run_job(api, job, batch_size):
            print(red(f"[FEHLER] {title} fehlgeschlagen!"))
            failed = True

    if failed:
        print("\n" + red("[FEHLER] Mindestens ein State ist fehlgeschlagen!"))
        return 1
    print("\n" + green("[ERFOLG] Deployment abgeschlossen."))
    return 0


if __name__ == "__main__":
    sys_exit(main())
