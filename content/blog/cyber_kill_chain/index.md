---
title: "Die Cyber Kill Chain 🔗"
date: 2026-12-26T14:59:37+01:00
draft: false
summaryImage: "img/kill_chain.jpg"
hideLastModified: true
keepImageRatio: true
summary: "Die sieben Phasen eines Cyberangriffs nach dem Modell von Lockheed Martin, kompakt erklärt."
showInMenu: false
tags: ["Hacking"]
---

Ein Cyberangriff ist selten ein einzelner Knopfdruck, sondern ein Ablauf aus mehreren Schritten.
Genau diesen Ablauf beschreibt die **Cyber Kill Chain**, ein Modell, das der Rüstungskonzern **Lockheed Martin** 2011 vorgestellt hat.
Der Begriff "Kill Chain" stammt ursprünglich aus dem Militär und beschreibt dort die Phasen eines Angriffs.

Ich fand das Modell schon immer wichtig, weil es hilft, Angriffe zu **strukturieren**: Man versteht, in welcher Phase man sich als Angreifer gerade befindet und wo ein Verteidiger den Angriff unterbrechen kann.

{{< notificationBlue >}}
Der Grundgedanke der Verteidigung: Die Kette ist nur so stark wie ihr schwächstes Glied, aber für den Angreifer gilt das umgekehrt. Wird die Kette an nur einer Stelle unterbrochen, scheitert der gesamte Angriff.
{{< /notificationBlue >}}

## Die sieben Phasen

### 1. Reconnaissance 🔍

Die **Aufklärung**. Der Angreifer sammelt Informationen über das Ziel: Mitarbeiter, E-Mail-Adressen, verwendete Technologien, offene Ports. Vieles davon geht passiv über öffentliche Quellen (OSINT), manches aktiv. Genau hier setzen viele CTF-Tools an: [Nmap](/blog/nmap/) für offene Ports, [Amass](/blog/subdomain_enumeration/) für Subdomains und [dirsearch](/blog/directory_bruteforcing/) für versteckte Verzeichnisse auf Webservern.

### 2. Weaponization 🔧

Die **Bewaffnung**. Aus den gesammelten Informationen baut der Angreifer seine Waffe, zum Beispiel ein präpariertes PDF mit einem Exploit oder ein Office-Dokument mit Makro. Den passenden Exploit sucht man etwa in der [Exploit-DB](https://www.exploit-db.com/), lokal durchsuchbar mit `searchsploit`. Diese Phase läuft noch komplett beim Angreifer ab, das Ziel merkt nichts.

### 3. Delivery 📨

Die **Zustellung**. Die Waffe wird zum Ziel gebracht, klassisch per Phishing-Mail, über eine manipulierte Webseite oder physisch über ein präpariertes USB-Gerät wie ein [Rubber Ducky](/blog/rubber_ducky/). Für Phishing-Kampagnen gibt es fertige Werkzeuge wie [Gophish](https://github.com/gophish/gophish) oder das [Social-Engineer Toolkit (SET)](https://github.com/trustedsec/social-engineer-toolkit).

### 4. Exploitation 💥

Die **Ausnutzung**. Der Code wird ausgelöst, indem eine Schwachstelle ausgenutzt wird, etwa wenn das Opfer den Anhang öffnet. Jetzt beginnt der eigentliche Einbruch. In CTFs ist dafür das [Metasploit Framework](https://github.com/rapid7/metasploit-framework) der Klassiker, mit einer riesigen Sammlung fertiger Exploits.

### 5. Installation 🏗️

Die **Installation**. Der Angreifer nistet sich dauerhaft ein, zum Beispiel über eine Backdoor oder einen Autostart-Eintrag. So überlebt der Zugang auch einen Neustart (Persistenz). Eine gute Übersicht über die gängigen Techniken bietet die Taktik [Persistence](https://attack.mitre.org/tactics/TA0003/) bei MITRE ATT&CK.

### 6. Command & Control (C2) 📡

Der Angreifer baut einen **Kommunikationskanal** zu seinem Server auf und kann das System nun fernsteuern. Mehr zu diesem Thema habe ich im [Post über C2-Frameworks](/blog/c2-frameworks/) geschrieben.

### 7. Actions on Objectives 🎯

Die **Zielhandlung**. Erst jetzt erreicht der Angreifer sein eigentliches Ziel: Daten stehlen, verschlüsseln (Ransomware), weitere Systeme übernehmen oder einfach sabotieren. Ein auf Windows allgegenwärtiges Beispiel ist [Mimikatz](https://github.com/gentilkiwi/mimikatz), mit dem man Passwörter und Hashes aus dem Speicher zieht, um sich damit weiter auszubreiten.

## Warum das Modell nützlich ist 💡

Für **Verteidiger** ist die Kill Chain eine Landkarte: Für jede Phase lassen sich passende Gegenmaßnahmen einordnen, etwa ein Spamfilter in der Delivery-Phase oder eine Netzwerküberwachung, die C2-Verkehr erkennt. Je früher man den Angriff stoppt, desto weniger Schaden entsteht.

Für **Angreifer** und in CTFs ist es eine gute Gedächtnisstütze, in welcher Reihenfolge man typischerweise vorgeht.

## Grenzen des Modells ⚠️

Die Kill Chain ist stark auf klassische Angriffe von außen ausgelegt und bildet zum Beispiel Innentäter oder reine Web-Angriffe nicht gut ab.
Zudem wirkt die klare Reihenfolge in der Realität oft verwaschen.
Als Ergänzung oder Alternative hat sich daher das deutlich feinere [MITRE ATT&CK](https://attack.mitre.org/) etabliert, das einzelne Techniken viel detaillierter katalogisiert.

## Fazit

Die Cyber Kill Chain ist kein Kochrezept, aber ein sehr eingängiges Modell, um Angriffe zu verstehen und einzuordnen.
Wer die sieben Phasen im Kopf hat, denkt sowohl beim Angreifen als auch beim Verteidigen strukturierter. 🚩
