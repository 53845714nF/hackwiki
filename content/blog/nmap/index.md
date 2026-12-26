---
title: "Nmap für CTFs 🗺️"
date: 2026-12-26T14:09:50+01:00
draft: false
hideLastModified: true
keepImageRatio: true
summaryImage: "img/nmap.jpg"
summary: "Die wichtigsten Nmap-Befehle für CTFs, vom ersten Portscan bis zu den NSE-Skripten."
showInMenu: false
tags: ["Hacking", "CTF", "Network"]
---

Fast jede CTF-Maschine beginnt mit derselben Frage: Welche Ports sind offen, und was läuft dahinter?
Die Antwort liefert [Nmap](https://nmap.org/).
`nmap --help` spuckt allerdings über 100 Zeilen aus, und davon braucht man in einem CTF nur einen Bruchteil.
Diesen Bruchteil habe ich hier zusammengefasst.

{{< notificationBlue >}}
Scannt nur Systeme, die euch gehören oder für die ihr eine Erlaubnis habt. Zum Üben gibt es Plattformen wie Hack The Box und TryHackMe, oder `scanme.nmap.org`, das vom Nmap-Projekt für gelegentliche Testscans bereitgestellt wird.
{{< /notificationBlue >}}

In den Beispielen ist `10.10.10.10` das Ziel.

## Das Wichtigste zuerst 🚀

Wer nur zwei Befehle mitnehmen will, nimmt diese.
Zuerst alle TCP-Ports schnell scannen:

{{< codeWide language="bash" line-numbers="false" >}}
sudo nmap -p- --min-rate 5000 -oA allports 10.10.10.10
{{< /codeWide >}}

Danach die gefundenen Ports genauer ansehen:

{{< codeWide language="bash" line-numbers="false" >}}
sudo nmap -sC -sV -p 22,80,445 -oA services 10.10.10.10
{{< /codeWide >}}

- `-p-` scannt alle 65535 Ports. Ohne diese Option prüft Nmap nur die 1000 häufigsten, und in CTFs versteckt sich gerne etwas auf einem hohen Port.
- `--min-rate 5000` sendet mindestens 5000 Pakete pro Sekunde.
- `-sC` startet die Standard-Skripte.
- `-sV` erkennt Dienste und deren Versionen.
- `-oA` speichert das Ergebnis in drei Formaten.

Die Aufteilung spart Zeit: Skripte und Versionserkennung sind langsam und laufen so nur auf Ports, die wirklich offen sind.

Damit man die Ports nicht abtippen muss, kann man sie aus der `.gnmap`-Datei holen:

{{< codeWide language="bash" line-numbers="false" >}}
ports=$(grep -oP '\d+(?=/open)' allports.gnmap | paste -sd,)
sudo nmap -sC -sV -p "$ports" -oA services 10.10.10.10
{{< /codeWide >}}

## Ergebnisse lesen 🔍

So sieht die Ausgabe des zweiten Befehls bei einem kleinen Python-Webserver aus:

{{< codeWide line-numbers="false" >}}
PORT      STATE SERVICE VERSION
18080/tcp open  http    SimpleHTTPServer 0.6 (Python 3.14.10)
|_http-title: CTF
|_http-server-header: SimpleHTTP/0.6 Python/3.14.10
{{< /codeWide >}}

Die Zeilen mit `|` stammen von den Skripten.
Mit der Version kann man direkt nach bekannten Schwachstellen suchen, zum Beispiel mit `searchsploit`.

Bei `STATE` sind vor allem diese Werte wichtig:

- `open`: Hier antwortet ein Dienst.
- `closed`: Der Port ist erreichbar, aber es lauscht nichts.
- `filtered`: Es kommt keine brauchbare Antwort, meist wegen einer Firewall.
- `open|filtered`: Nmap kann es nicht unterscheiden. Das sieht man oft bei UDP.

## Hosts finden 📡

Meistens ist die IP vorgegeben. Falls nicht, zum Beispiel bei einer VM im eigenen Netz, hilft ein Ping-Scan ohne Portscan:

{{< codeWide language="bash" line-numbers="false" >}}
sudo nmap -sn 192.168.56.0/24
{{< /codeWide >}}

Meldet Nmap `Host seems down`, obwohl die Maschine läuft, blockiert sie vermutlich Pings. Das ist bei Windows häufig der Fall.
Mit `-Pn` überspringt man die Prüfung:

{{< codeWide language="bash" line-numbers="false" >}}
sudo nmap -Pn 10.10.10.10
{{< /codeWide >}}

## Scan-Arten

- `-sS`: SYN-Scan. Er ist schnell und mit Root-Rechten der Standard.
- `-sT`: Connect-Scan. Er baut die Verbindung vollständig auf und braucht kein Root. Auch beim Pivoting über `proxychains` ist er die richtige Wahl, am besten zusammen mit `-Pn`.
- `-sU`: UDP-Scan. Er ist langsam, wird aber gerne vergessen.

Für UDP reichen am Anfang die häufigsten Ports:

{{< codeWide language="bash" line-numbers="false" >}}
sudo nmap -sU --top-ports 50 10.10.10.10
{{< /codeWide >}}

Lohnende Funde sind zum Beispiel SNMP (161), TFTP (69) und DNS (53).

## NSE-Skripte 📜

Mit der Nmap Scripting Engine kann Nmap deutlich mehr als Ports scannen.
Die Skripte liegen meist unter `/usr/share/nmap/scripts/`:

{{< codeWide language="bash" line-numbers="false" >}}
# Passende Skripte suchen
ls /usr/share/nmap/scripts/ | grep smb

# Beschreibung eines Skripts anzeigen
nmap --script-help smb-enum-shares
{{< /codeWide >}}

Ein paar, die in CTFs oft nützlich sind:

{{< codeWide language="bash" line-numbers="false" >}}
# FTP: Ist ein anonymer Login möglich?
nmap -p 21 --script ftp-anon 10.10.10.10

# HTTP: Bekannte Pfade und Dateien suchen
nmap -p 80 --script http-enum 10.10.10.10

# SMB: Freigaben und Benutzer auflisten
nmap -p 445 --script smb-enum-shares,smb-enum-users 10.10.10.10

# SMB: Anfällig für EternalBlue?
nmap -p 445 --script smb-vuln-ms17-010 10.10.10.10

# NFS: Exportierte Verzeichnisse anzeigen
nmap -p 111 --script nfs-showmount 10.10.10.10

# DNS: Zonentransfer versuchen
nmap -p 53 --script dns-zone-transfer --script-args dns-zone-transfer.domain=example.htb 10.10.10.10
{{< /codeWide >}}

Statt einzelner Skripte kann man auch eine ganze Kategorie starten:

{{< codeWide language="bash" line-numbers="false" >}}
sudo nmap -sV --script vuln -p 80,445 10.10.10.10
{{< /codeWide >}}

Das dauert länger und liefert auch Fehlalarme. Die Treffer sind also Hinweise, keine Beweise.

## Geschwindigkeit ⏱️

- `-T4`: Schnelleres Timing und für CTFs ein guter Wert. `-T5` kann Ports übersehen.
- `--min-rate <Zahl>`: Mindestanzahl an Paketen pro Sekunde.
- `--max-retries <Zahl>`: Begrenzt die Wiederholungen pro Port.
- `-n`: Schaltet die DNS-Auflösung ab.

Wirkt ein Ergebnis unvollständig, lohnt sich ein zweiter Scan mit niedrigerer Rate. Gerade über ein VPN gehen bei hohem Tempo Pakete verloren.

## Ausgabe 💾

- `-oN`, `-oX`, `-oG`: Speichert als Text, XML oder grepbares Format.
- `-oA <Name>`: Speichert alle drei auf einmal.
- `-v`: Zeigt offene Ports schon während des Scans an.
- `--open`: Zeigt nur offene Ports.
- `--reason`: Zeigt, warum Nmap einen Port so einstuft.

Speichert eure Scans immer. Spätestens beim Write-up braucht ihr sie wieder.

## Wenn eine Firewall stört 🧱

Das braucht man seltener, aber manche Aufgaben zielen genau darauf ab:

- `-sA`: Der ACK-Scan zeigt, welche Ports gefiltert werden, aber nicht, welche offen sind.
- `--source-port 53`: Sendet von Port 53, weil schlecht konfigurierte Firewalls diesen manchmal durchlassen.
- `-f`: Fragmentiert die Pakete.
- `-D RND:5`: Mischt fünf zufällige Absenderadressen als Köder unter den Scan.

## Spickzettel 📝

| Befehl | Zweck |
| --- | --- |
| `nmap -sn 192.168.56.0/24` | Hosts im Netz finden |
| `nmap -p- --min-rate 5000 <IP>` | Alle TCP-Ports schnell scannen |
| `nmap -sC -sV -p <Ports> <IP>` | Dienste, Versionen und Standard-Skripte |
| `nmap -sU --top-ports 50 <IP>` | Häufigste UDP-Ports |
| `nmap -Pn <IP>` | Host antwortet nicht auf Ping |
| `nmap -A <IP>` | OS, Versionen, Skripte und Traceroute |
| `nmap --script vuln -p <Ports> <IP>` | Nach bekannten Schwachstellen suchen |
| `nmap -oA <Name> <IP>` | Ergebnisse speichern |

Alles Weitere steht in `man nmap` und in der [offiziellen Dokumentation](https://nmap.org/book/man.html).
Viel Spaß beim Flaggenjagen! 🚩
