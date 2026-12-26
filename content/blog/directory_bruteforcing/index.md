---
title: "Directory Brute Forcing: von dirb zu dirsearch 📂"
date: 2026-12-26T13:00:00+01:00
draft: false
hideLastModified: true
summaryImage: "img/directory_bruteforcing.jpg"
keepImageRatio: true
summary: "Versteckte Pfade auf Webservern findet man durch Ausprobieren. Eine kleine Reise von dirb über gobuster zu dirsearch, meinem heutigen Favoriten für CTFs."
showInMenu: false
tags: ["Hacking", "CTF"]
---

{{< notificationBlue >}}
Disclaimer vorab: Directory Brute Forcing erzeugt viele Anfragen an einen Webserver und ist nur auf Systemen erlaubt, für die ihr eine ausdrückliche Genehmigung habt. In CTFs ist das Teil des Spiels, im echten Netz ohne Erlaubnis nicht.
{{< /notificationBlue >}}

Fast jede Web-Challenge in einer CTF beginnt gleich: Man bekommt eine URL und sieht erstmal... nichts Spannendes. Eine leere Startseite, vielleicht ein Login.
Das Interessante liegt oft in Pfaden, die nirgends verlinkt sind: `/admin`, `/backup`, `/.git`, `/api/v1`, `/uploads` und so weiter.

Diese versteckten Pfade findet man nicht durch Nachdenken, sondern durch **Ausprobieren**. Man nimmt eine lange Wortliste mit typischen Verzeichnis- und Dateinamen und fragt den Server für jeden Eintrag: „Gibt es dich?"
Das nennt man **Directory Brute Forcing** (oder Content Discovery). Über die Jahre haben mich dabei drei Tools begleitet.

## Der Klassiker: dirb

Angefangen habe ich mit [**dirb**](https://salsa.debian.org/pkg-security-team/dirb). Das Tool ist alt, in jedem Kali vorinstalliert und denkbar simpel aufgerufen:

{{< codeWide >}}
dirb http://ziel.local/ /usr/share/wordlists/dirb/common.txt
{{< /codeWide >}}

Es bringt sogar seine eigenen Wortlisten mit, was den Einstieg leicht macht. Dafür ist es heute spürbar langsam, und die Bedienung wirkt etwas aus der Zeit gefallen.
Als erstes Werkzeug, um das Prinzip zu verstehen, ist es aber bis heute völlig in Ordnung.

## Der Allrounder: gobuster

Irgendwann bin ich zu [**gobuster**](https://github.com/oj/gobuster) gewechselt. Geschrieben in Go, also schön schnell und parallel.
Das wirklich Coole: gobuster kann nicht nur Verzeichnisse, sondern unter anderem auch **Subdomains per DNS** durchprobieren, dazu virtuelle Hosts (vhosts) und S3-Buckets. Man wählt den Modus über ein Unterkommando:

{{< codeWide >}}
# Verzeichnisse
gobuster dir -u http://ziel.local/ -w wortliste.txt

# Subdomains
gobuster dns -d ziel.local -w subdomains.txt
{{< /codeWide >}}

Genau dieser DNS-Modus hat mir oft geholfen, wenn eine Challenge die eigentliche Anwendung hinter einer Subdomain versteckt hatte.

Der Nachteil war für mich immer: Es fühlte sich ein bisschen kompliziert an. Man musste den richtigen Modus kennen, die passenden Flags setzen und vor allem **die richtige Wortliste parat haben**.
Ohne ein gut sortiertes [SecLists](https://github.com/danielmiessler/SecLists) im Rücken war man schnell aufgeschmissen, und genau das Suchen nach „welche Liste nehme ich jetzt?" hat Zeit gekostet.

## Mein heutiger Favorit: dirsearch

Heute greife ich bei CTFs fast immer zu [**dirsearch**](https://github.com/maurosoria/dirsearch). Der Grund ist simpel: **es ist einfach einfach.** 😄

{{< codeWide >}}
dirsearch -u http://ziel.local/
{{< /codeWide >}}

Das war's im Prinzip schon. dirsearch bringt eine durchdachte Standard-Wortliste mit, probiert sinnvolle Dateiendungen durch und gibt die Treffer schön übersichtlich mit Statuscodes aus.
Man muss sich nicht erst fragen, welche Liste die richtige ist, sondern bekommt sofort brauchbare Ergebnisse. Wenn man mehr will, kann man natürlich weiter schrauben:

{{< codeWide >}}
# Eigene Endungen und Wortliste
dirsearch -u http://ziel.local/ -e php,txt,bak -w wortliste.txt
{{< /codeWide >}}

Aber der Punkt ist: Für den schnellen ersten Scan in einer Challenge muss ich mir nichts merken außer `-u`. Das senkt die Hürde enorm, und in einer CTF zählt oft genau diese Geschwindigkeit am Anfang.

## Welches nehmen?

Alle drei machen im Kern dasselbe, und das „beste" Tool gibt es nicht. Mein grobes Fazit:

- **dirb**: perfekt zum Verstehen des Prinzips, überall vorinstalliert, aber langsam.
- **gobuster**: schnell und flexibel, stark vor allem für **Subdomains und vhosts**, dafür etwas mehr Einarbeitung.
- **dirsearch**: mein Standard für den schnellen Einstieg in Web-Challenges, weil es ohne Konfiguration sofort nützliche Treffer liefert.

In der Praxis starte ich meist mit dirsearch für die Verzeichnisse und hole gobuster dazu, sobald es um Subdomains geht.

## Fazit

Content Discovery ist eine dieser Grundtechniken, die man bei fast jeder Web-Challenge braucht, und es ist schön zu sehen, wie die Tools über die Jahre bequemer geworden sind.
Von dirb, wo man noch viel selbst wissen musste, über das flexible gobuster bis zu dirsearch, das einem die Entscheidungen weitgehend abnimmt.

Mein Tipp: Probiert dirsearch beim nächsten Mal einfach aus. Ein `-u`, und los geht die Schatzsuche. 🗺️
