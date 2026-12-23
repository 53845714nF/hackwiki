---
title: "Salt-Automatisierung: ein Wintermärchen 🎅"
date: 2026-12-13T11:28:31+01:00
draft: false
hideLastModified: true
summaryImage: "img/salt_automation.webp"
keepImageRatio: true
summary: "Verschlüsselte Pillars, Renovate, pre-commit und ein automatisches Deployment: So macht Saltstack mit LLM-Unterstützung richtig Spaß."
showInMenu: false
tags: ["Git", "IaC", "Saltstack", "DevOps"]
---

Im Internet liest man immer wieder von Leuten, die sich mit KI ihre Server zerschießen.
LLMs direkt auf die eigenen Server loszulassen, halte ich für fahrlässig. Sehr sinnvoll finde ich dagegen,
KI für die Entwicklung von Automatisierungen zu nutzen, ganz gleich ob mit Saltstack, Ansible, Chef oder Puppet.

Ich nutze Salt seit mindestens sechs Jahren, aber teilweise war der Entwicklungsaufwand das Ergebnis nicht wert.
Das hat sich mit dem Aufkommen brauchbarer LLMs drastisch geändert:
Mithilfe eines LLMs habe ich die Qualitätssicherung verbessert und das Deployment komplett automatisiert.

Die Verbesserungen und den Aufbau will ich hier teilen. Vielleicht könnt ihr das eine oder andere ja für eure Infrastruktur übernehmen.

## Secrets verschlüsseln

Der erste Punkt ist eigentlich keine große Änderung, für die Sicherheit aber sehr wichtig: Verschlüsselung.
Verschlüsselt eure Secrets, wenn sie im Git liegen und nicht in einem separaten Vault!
Saltstack kann das von Haus aus. Ich dachte immer, das wäre mit einigem Aufwand verbunden.
Ja, man muss einen zusätzlichen Schritt gehen, aber der ist erstaunlich klein.

Auf dem Master erzeugt man einmalig ein Schlüsselpaar. Der private Schlüssel verlässt den Master nie,
der öffentliche Schlüssel darf ins Git und wird zum Verschlüsseln genutzt:

{{< codeWide >}}
# Einmalig auf dem Master
sudo -u salt gpg --homedir /etc/salt/gpgkeys --batch --passphrase '' \
  --quick-gen-key "salt-master" rsa4096 encrypt never
sudo -u salt gpg --homedir /etc/salt/gpgkeys --armor --export salt-master > salt-master.pub.asc

# Secret verschlüsseln (geht auf jedem Rechner mit dem Public Key)
gpg --import pillars/gpg/salt-master.pub.asc
echo -n 'geheim' | gpg --armor --batch --trust-model always --encrypt -r salt-master
{{< /codeWide >}}

Die Pillar-Datei bekommt in der ersten Zeile den Renderer `#!yaml|gpg`, und der verschlüsselte Block wird einfach als Wert eingesetzt.
Den Rest erledigt der Master beim Rendern der Pillar.

Durch KI-Agenten ist dieser Punkt heute noch wichtiger, insbesondere wenn man die Modelle nicht selbst betreibt.
Was im Klartext im Repo liegt, landet sonst schnell im Kontext eines fremden Rechenzentrums.

## Renovate

[Renovate](https://www.mend.io/renovate/) überwacht Abhängigkeiten und öffnet bei neuen Versionen automatisch Pull Requests.
Ich nutze Renovate schon länger für mein Kubernetes-Setup. Wie wichtig das ist, ist mir aber erst bei den Schwachstellen
`CVE-2026-123633` und `CVE-2026-123007`, besser bekannt als nginx2shell, so richtig klar geworden.
Ich hatte ein, zwei Tage lang nichts davon mitbekommen. Dank Renovate und automatisiertem Deployment war das System da längst schon gepatcht.
In Zeiten, in denen KI immer schneller immer mehr Sicherheitslücken findet, ist es beinahe fahrlässig, keine Update-Automatisierung zu haben.

Im Docker- und Kubernetes-Umfeld funktioniert Renovate super. Auch npm, Gradle, `pyproject.toml` und Co. laufen einfach so.
Bei Saltstack leider nicht, hier muss man ein wenig tricksen.
(Auch hier hat mir die KI sehr unter die Arme gegriffen.)

Die Versionsnummern werden in den Pillars definiert:

{{< codeWide >}}
#!yaml|gpg
bookstack:
  # renovate: datasource=github-tags depName=BookStackApp/BookStack versioning=regex:^v(?<major>\d+)\.(?<minor>\d+)(\.(?<patch>\d+))?$ extractVersion=^(?<version>v\d+\.\d+(\.\d+)?)$
  version: v26.09.2
  url: https://bookstack.hackwiki.de
  app_key: |
    -----BEGIN PGP MESSAGE-----
    ...
{{< /codeWide >}}

Über die Versionsnummer kommt ein Kommentar, an dem Renovate erkennt, dass es sich um eine Abhängigkeit handelt und wo es nach neuen Versionen suchen soll, hier in den Tags des GitHub-Repos.
Damit Renovate auf github.com nicht ins Rate-Limit läuft, habe ich ein GitHub-Token erstellt, das nur öffentliche Repositories lesen darf.
Zusätzlich muss die Renovate-Config um einen Custom Manager mit passender Regex erweitert werden:

{{< codeWide >}}
  "enabledManagers": [
    ...
    "custom.regex"
    ],
  "customManagers": [
    {
      "customType": "regex",
      "description": "Versions-Pins in Pillars: '# renovate: datasource=... depName=... [versioning=...] [extractVersion=...]' direkt über '{% set x = \"...\" %}' oder 'key: value'",
      "managerFilePatterns": [
        "/^pillars/.+\\.sls$/"
      ],
      "matchStrings": [
        "#\\s*renovate:\\s*datasource=(?<datasource>\\S+)\\s+depName=(?<depName>\\S+)(?:\\s+versioning=(?<versioning>\\S+))?(?:\\s+extractVersion=(?<extractVersion>\\S+))?[^\\n]*\\n\\s*(?:\\{%-?\\s*set\\s+\\w+\\s*=\\s*|[\\w-]+:\\s*)[\"']?(?<currentValue>[^\"'\\s]+)[\"']?"
      ],
      "versioningTemplate": "{{#if versioning}}{{{versioning}}}{{else}}semver-coerced{{/if}}",
      "extractVersionTemplate": "{{#if extractVersion}}{{{extractVersion}}}{{else}}^v?(?<version>.+)${{/if}}"
    },
    ...

  "packageRules": [
    ...
    {
      "description": "States/Pillars: Merge auf master = sofortiges Deployment, daher nie automatisch",
      "matchManagers": ["custom.regex"],
      "automerge": false,
      "labels": ["deploy"],
      "minimumReleaseAge": "3 days"
    },
    ...
{{< /codeWide >}}

Wichtig ist die `packageRules`-Regel: Weil ein Merge auf `master` sofort deployt wird, merged Renovate bei Salt nie selbst.
Außerdem muss ein Release mindestens drei Tage alt sein, bevor es vorgeschlagen wird. Kaputte Releases werden meist innerhalb dieser Zeit zurückgezogen.

## Tests als pre-commit-Hook

Ein weiteres nützliches Tool ist [pre-commit](https://pre-commit.com/). Es führt vor jedem Commit automatisch Checks aus.
Ich habe mich für eine Handvoll Linter und Python-Tests entschieden:

- **salt-lint** für die States
- **yamllint**, auch für die Pillars, die zwar auf `.sls` enden, aber reines YAML sind
- **markdownlint** für die Dokumentation
- **shellcheck**, weil über die States auch Shell-Skripte verteilt werden
- **pylint** und **pytest**, aus demselben Grund und natürlich für das Deployment-Skript

Dazu kommen zwei kleine Eigenbau-Checks per `pygrep`: Einer verhindert States ohne State-ID (z. B. `service.running:` ganz links),
der andere erzwingt einheitliche `from modul import name`-Imports in Python.

Pytest ist vor allem für mein `deploy.py` wichtig, auf das ich gleich noch eingehe.

## Gitea Actions

Damit das alles nicht nur lokal läuft, nutze ich Gitea Actions. Es gibt zwei Workflows:

- **Renovate** läuft einmal täglich und öffnet bei neuen Versionen einen Pull Request.
- **Salt Deployment** startet bei jedem Push auf `master`. Zuerst laufen alle pre-commit-Checks (`pre-commit run --all-files`),
  und nur wenn die grün sind, startet der Deploy-Job und spricht über die Salt-API mit dem Master.

{{< ascii title="git push origin master" color="green" effect="flicker" caption="Vom Renovate-PR bis zum Minion" >}}
┌──────────┐    ┌───────┐    ┌───────┐    ┌───────────┐    ┌──────────────┐        ┌────────┐
│ Renovate ├───>│ Merge ├───>│ Tests ├───>│ deploy.py ├───>│ Salt-Master  ├──┬────>│ Minion │
└──────────┘    └───────┘    └───────┘    └───────────┘    │ (Salt-API)   │  │     └────────┘
                                                           └──────────────┘  │     ┌────────┐
                                                                             └────>│ Minion │
                                                                                   └────────┘
{{< /ascii >}}

Ein fertiger Lauf sieht dann zum Beispiel so aus:

![Gitea-Update über Gitea Actions](img/update_gitea.png)

Zu sehen ist, wie eine Gitea Action ihr eigenes Gitea mit den genannten Tools updatet.
Hat ein bisschen was von Münchhausen, der sich selbst am Schopf aus dem Sumpf zieht. 😄

## Das Deployment-Skript

Nun zum magischen Geheimnis: dem Deployment-Skript. Es wurde mit Claude Code entwickelt und kommt ohne Abhängigkeiten aus, nur mit der Python-Standardbibliothek.

Das Skript schaut, welche Dateien sich seit dem letzten Push geändert haben, und ermittelt anhand der `top.sls`, auf welchen Minions es was ausführen muss:

- Geänderter State: `state.apply` nur auf den Minions, denen der State laut `top.sls` zugeordnet ist, plus allen Minions mit States, die ihn per `include` einbinden.
- Geänderte Pillar: Highstate auf den Minions, denen sie in der `pillars/top.sls` zugeordnet ist.
- Globale Änderungen (z.B. `top.sls`, `common`, `debian`): Highstate auf allen Minions.
- Manuell ausgelöst: ebenfalls Highstate auf allen.
- Ein State, der nirgends zugeordnet ist, wird übersprungen.

Ein Punkt, den ich noch ergänzt habe, ist Batch-Verarbeitung.
Ja, Salt kann das selbst, aber über die API würde die Antwort viel zu lange auf sich warten lassen.
Darum macht das Skript seine eigenen Batches (Standard: zwei Minions gleichzeitig), damit meine Infrastruktur nicht in die Knie geht.

Das Skript ist sehr auf meine Infrastruktur zugeschnitten, aber ich stelle es hier zur Verfügung.
Passt es gerne an oder lasst es von euren KI-Agenten anpassen. 🦾

{{< codeFile
    file="/content/blog/salt_automation/deploy.py" language="Python" title="Python" icon="Python"
>}}

Das soll keine Anleitung für dieses Skript sein. Es zeigt aber ganz gut, wie schnell man heute mit LLMs brauchbaren Code bekommt.
Für mich funktioniert es gut genug, und in meinem Homelab ist es nicht so wild, wenn mal etwas ausfällt.
Wenn man an diesem Konstrukt noch etwas verfeinern kann, dann am ehesten an diesem Skript.

## Fazit

Ehrlich gesagt: Das ist einfach verdammt cooler Scheiß. 🚀

Vor ein paar Jahren hätte ich für so ein Setup Wochen gebraucht und es wahrscheinlich nie fertig gebaut.
Jetzt pushe ich auf `master`, die Linter meckern oder nicht, und ein paar Minuten später sind genau die Minions aktualisiert, die es betrifft.
Renovate schiebt mir die Updates sogar selbst hin, die Secrets liegen verschlüsselt im Repo, und das Gitea updatet sich selbst.

Der Trick dabei: Die KI fasst die Server nie direkt an. Sie hilft beim Bauen von Code, Tests und Regeln, und die eigentliche Arbeit machen deterministische, überprüfbare Pipelines.
So nutzt man KI, ohne sich die Infrastruktur zu zerschießen, und die Qualität geht dabei sogar nach oben statt nach unten.

Probiert es aus. Es macht einfach Spaß!
