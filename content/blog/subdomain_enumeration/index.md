---
title: "Subdomains aufspüren: von Sublist3r zu Amass 🔎"
date: 2026-12-26T13:30:00+01:00
draft: false
hideLastModified: true
summaryImage: "img/subdomain_enumeration.jpg"
keepImageRatio: true
summary: "Eine Domain ist selten nur eine Domain. Wie man alle Subdomains eines Ziels findet, warum Sublist3r so geil war und warum ich heute zu Amass greife."
showInMenu: false
tags: ["Hacking", "CTF"]
---

{{< notificationBlue >}}
Disclaimer vorab: Subdomain-Enumeration ist Teil der Aufklärung (Reconnaissance). Macht das nur für Domains, die euch gehören oder für die ihr eine ausdrückliche Erlaubnis habt. In CTFs und Bug-Bounty-Programmen ist der Rahmen klar abgesteckt, im wilden Netz nicht.
{{< /notificationBlue >}}

Eine Domain ist selten nur eine Domain. Hinter `example.com` stecken oft Dutzende Subdomains: `mail.example.com`, `dev.example.com`, `staging.example.com`, `vpn.example.com` und so weiter.
Und genau diese Nebenschauplätze sind spannend. Die Hauptseite ist meist gut gepflegt, aber die vergessene `old.example.com` oder das `test.example.com` mit Debug-Modus ist oft das, was eine CTF oder ein Pentest wirklich interessant macht.

Die Kunst ist, diese Subdomains zu finden, ohne sie zu kennen. Das nennt man **Subdomain Enumeration**, und über die Jahre haben sich meine Werkzeuge dafür verändert.

## Früher war Sublist3r der Hammer

Als ich angefangen habe, fand ich [**Sublist3r**](https://github.com/aboul3la/sublist3r) einfach **sau geil**. 😄
Das Tool fragt eine ganze Reihe öffentlicher Quellen gleichzeitig ab, Suchmaschinen, Zertifikatsdatenbanken und ähnliches, und wirft einem die gefundenen Subdomains vor die Füße:

{{< codeWide >}}
sublist3r -d example.com
{{< /codeWide >}}

Das Beeindruckende: Bei manchen Domains konnte man damit praktisch **die gesamte Infrastruktur** auf einen Blick sehen. Ein Kommando, und plötzlich lag die halbe Serverlandschaft eines Ziels offen vor einem.
Für den Einstieg in die Aufklärung war das ein echter Aha-Moment.

Der Haken: Das Projekt wird leider **nicht mehr aktiv weiterentwickelt**. Die Technik dahinter ist super, aber Datenquellen ändern ihre APIs, Endpunkte verschwinden, und ohne Pflege liefert so ein Tool mit der Zeit immer weniger.
Schade um ein wirklich geniales Werkzeug.

## Heute: Amass

Heute greife ich stattdessen zu [**Amass**](https://github.com/owasp-amass/amass), einem Projekt unter dem Dach der [OWASP](https://owasp.org/).
Es verfolgt denselben Grundgedanken wie Sublist3r, geht aber deutlich weiter und, viel wichtiger, es wird aktiv gepflegt.

{{< codeWide >}}
amass enum -d example.com
{{< /codeWide >}}

Amass kombiniert sehr viele Quellen: Zertifikatstransparenz-Logs, DNS-Daten, Suchmaschinen, Web-Archive und mehr. Es kann passiv arbeiten (nur öffentliche Daten abfragen) oder aktiv (selbst DNS-Auflösungen und Brute Forcing machen).
Dadurch bekommt man ein sehr vollständiges Bild und kann die Zusammenhänge zwischen den Hosts erkennen. Der Preis dafür ist etwas mehr Komplexität: Amass hat mehr Schalter als Sublist3r, und ein vollständiger Lauf dauert auch mal länger.

## Woher kommen diese Daten überhaupt?

Das Faszinierende an beiden Tools: Sie „hacken" nichts. Sie fragen nur geschickt zusammen, was ohnehin öffentlich ist.
Eine besonders ergiebige Quelle sind die **Certificate-Transparency-Logs**. Jedes öffentlich ausgestellte TLS-Zertifikat landet in diesen öffentlichen Logs, inklusive des Hostnamens.
Wer also für `secret-dev.example.com` ein Let's-Encrypt-Zertifikat holt, trägt den Namen damit faktisch in ein öffentliches Verzeichnis ein. Genau das machen sich die Tools zunutze.

Das ist auch gleich der wichtigste Lerneffekt für die Verteidigung: Eine Subdomain ist kein Geheimnis. „Security durch einen schwer zu erratenden Namen" funktioniert nicht, sobald ein Zertifikat im Spiel ist.

## Fazit

Subdomain-Enumeration ist für mich einer der ersten Schritte bei jeder Web-Aufklärung, weil sie die eigentliche Angriffsfläche erst sichtbar macht.
Sublist3r hat mir damals gezeigt, wie viel man allein aus öffentlichen Daten herausholen kann, auch wenn es heute leider verwaist ist.
Amass führt diesen Gedanken konsequent weiter und ist das Werkzeug, das ich heute empfehle.

Probiert es bei der nächsten Challenge mal aus. Ihr werdet überrascht sein, wie viel da plötzlich auftaucht. 🌐
