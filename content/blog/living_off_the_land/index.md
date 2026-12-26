---
title: "Living Off the Land 🌾"
date: 2026-12-26T12:00:00+01:00
draft: false
hideLastModified: true
summaryImage: "img/living_off_the_land.jpg"
keepImageRatio: true
summary: "Warum eigene Tools hochladen, wenn das System schon alles mitbringt? Eine kleine Einführung in Living Off the Land, plus meine drei wichtigsten Nachschlage-Links für CTFs."
showInMenu: false
tags: ["Hacking", "CTF"]
---

{{< notificationBlue >}}
Disclaimer vorab: Dieser Post handelt von Hacking-Techniken, die ausschließlich für Bildungszwecke, Schulungen und legale Penetrationstests bestimmt sind. Sie sollen aufzeigen, wie Angreifer vorgehen und wie man sich davor schützen kann. Setzt das nur auf Systemen ein, für die ihr eine ausdrückliche Erlaubnis habt.
{{< /notificationBlue >}}

Kennt ihr das? Ihr habt euch bei einer CTF-Challenge oder einem Pentest den ersten Fuß ins System gesetzt, und dann geht die eigentliche Arbeit erst los.
Oft fehlt genau jetzt das passende Werkzeug, und Nachladen ist keine gute Idee: Es fällt auf, wird geblockt oder es gibt schlicht keinen Weg nach draußen.

Die Lösung heißt **Living Off the Land** (LotL). Die Idee dahinter: Man nutzt ausschließlich das, was auf dem Zielsystem ohnehin schon installiert ist.
Keine eigenen Binaries, keine verdächtigen Downloads, sondern ganz normale Systemprogramme, die man zweckentfremdet.

## Was ist das Besondere daran?

Viele Standardprogramme können weit mehr, als ihr Name vermuten lässt. Ein Programm zum Suchen von Dateien kann vielleicht auch Befehle ausführen.
Ein Tool zum Herunterladen von Zertifikaten kann vielleicht auch beliebige Dateien aus dem Internet laden.
Diese Programme sind nicht verwundbar im klassischen Sinne, sie machen einfach genau das, wofür sie gebaut wurden, nur eben in einem Kontext, den niemand vorgesehen hat.

Das macht LotL so interessant:

- **Unauffällig**: Es laufen nur Programme, die sowieso zum System gehören. Für ein Monitoring sieht das oft erstmal normal aus.
- **Immer verfügbar**: Kein Upload nötig, kein Internetzugang vom Ziel aus.
- **Schwer zu blocken**: Man kann schlecht das halbe Betriebssystem verbieten.

Für die Verteidigung ist genau das die Herausforderung. Man muss nicht nur fremde Programme erkennen, sondern auch, wenn vertraute Programme plötzlich seltsame Dinge tun.

## Meine drei wichtigsten Links

Ehrlich gesagt ist der eigentliche Grund für diesen Post, dass ich diese drei Seiten bei jeder CTF aufs Neue zusammensuche. Also schreibe ich sie mir hier endlich einmal auf. 😄

### [GTFOBins](https://gtfobins.org/)

Die erste Anlaufstelle für **Unix/Linux**. Eine kuratierte Liste von Programmen und was man damit anstellen kann, wenn sie zum Beispiel mit `sudo`-Rechten oder mit gesetztem SUID-Bit laufen.
Man kann nach Funktionen filtern, etwa Reverse Shell, Datei lesen, Datei schreiben oder Privilege Escalation. Wer bei einem falsch konfigurierten `sudo`-Eintrag nicht weiterkommt, findet hier fast immer den entscheidenden Hinweis.

### [LOLBAS](https://lolbas-project.github.io/)

Das Pendant für **Windows**: Living Off The Land Binaries, Scripts and Libraries.
Hier findet man die ganzen mitgelieferten `.exe`- und `.dll`-Dateien, die man zum Herunterladen, Ausführen oder Umgehen von Schutzmechanismen missbrauchen kann.
Praktisch ist die direkte Zuordnung zu den [MITRE ATT&CK](https://attack.mitre.org/)-Techniken, inklusive Hinweisen auf passende Erkennungsregeln, was für die Blue-Team-Seite Gold wert ist.

### [RevShells](https://www.revshells.com/)

Kein Nachschlagewerk, sondern ein Generator: Man gibt IP und Port ein und bekommt den passenden Reverse-Shell-Einzeiler in unzähligen Varianten, von Bash über Python bis PowerShell.
Dazu gibt es direkt den passenden Listener-Befehl und ein paar Helfer, um ein eingeschränktes TTY aufzuwerten. Spart enorm viel Tipp- und Suchzeit, wenn es schnell gehen muss.

## Und die Verteidigung?

Wer diese Techniken kennt, versteht auch, warum man sie so schwer verhindert. Ein paar Ansätze, die trotzdem helfen:

- **Minimale Systeme**: Was nicht installiert ist, kann auch nicht missbraucht werden. Gerade Container profitieren davon enorm.
- **Rechte sparsam vergeben**: Jeder unnötige `sudo`-Eintrag und jedes überflüssige SUID-Bit ist eine potenzielle Abkürzung nach oben.
- **Verhalten statt Dateien beobachten**: Ein Zertifikats-Tool, das plötzlich eine `.exe` aus dem Netz lädt, ist verdächtig, auch wenn das Programm selbst völlig legitim ist. Genau hier setzen die Erkennungsregeln an, die LOLBAS verlinkt.

## Fazit

Living Off the Land ist für mich eines der elegantesten Konzepte in der Offensive Security: Man braucht fast nichts mitzubringen, das System liefert die Werkzeuge gleich mit.
Für CTFs sind GTFOBins, LOLBAS und RevShells meine ständigen Begleiter, und jetzt muss ich sie wenigstens nicht mehr jedes Mal neu googeln.

Viel Spaß beim nächsten Fuß in der Tür! 🚪
