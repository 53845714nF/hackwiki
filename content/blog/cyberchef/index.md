---
title: "CyberChef 🧑‍🍳"
date: 2026-12-26T14:23:43+01:00
draft: false
hideLastModified: true
keepImageRatio: true
summaryImage: "img/cyber_chef.jpg"
summary: "Das Schweizer Taschenmesser für Daten. Warum CyberChef in fast jedem CTF nützlich ist und wie man es einsetzt."
showInMenu: false
tags: ["Hacking", "CTF"]
---

In vielen CTFs stößt man irgendwann auf Daten, die "irgendwie seltsam" aussehen:
eine lange Base64-Zeichenkette, ein Hex-Dump, eine Flagge, die durch ROT13 oder XOR verfremdet wurde.
Statt für jede Umwandlung ein eigenes Tool zu suchen, nimmt man [CyberChef](https://gchq.github.io/CyberChef/).

CyberChef ist ein kostenloses Web-Tool des britischen GCHQ, das Dutzende von Operationen zum Umwandeln, Kodieren und Analysieren von Daten bietet.
Es läuft komplett im Browser, deine Daten verlassen den Rechner also nicht.

{{< notificationBlue >}}
Da alles im Browser läuft, kann man CyberChef auch herunterladen und offline nutzen. Praktisch, wenn man in einer abgeschotteten CTF-Umgebung ohne Internet sitzt.
{{< /notificationBlue >}}

## Das Rezept-Prinzip 🍳

Der Name ist Programm: In CyberChef kocht man ein **Rezept** (Recipe).

- Links ist die **Operations**-Liste mit allen verfügbaren Bausteinen.
- In die Mitte, den **Recipe**-Bereich, zieht man die gewünschten Operationen per Drag-and-drop.
- Rechts oben kommt die Eingabe (**Input**) hinein, rechts unten erscheint sofort die Ausgabe (**Output**).

Das Schöne: Man kann mehrere Operationen hintereinanderschalten.
Die Ausgabe der einen Operation ist die Eingabe der nächsten.
So baut man sich Schritt für Schritt eine ganze Verarbeitungskette.

## Typische Aufgaben im CTF 🎯

### Kodierungen

Das Brot-und-Butter-Geschäft von CyberChef:

- **From Base64** / **To Base64**
- **From Hex** / **To Hex**
- **URL Decode** / **URL Encode**
- **From Charcode** (für Zeichenketten wie `72 101 108 108 111`)

Man erkennt Base64 oft an den `=` am Ende und daran, dass nur Buchstaben, Ziffern, `+` und `/` vorkommen.

### Klassische Chiffren

- **ROT13** und **ROT47**
- **Vigenère Decode**
- **Atbash Cipher**
- **A1Z26** (Buchstabe zu Zahl)

### XOR

XOR taucht ständig auf. Mit **XOR** probiert man einen bekannten Schlüssel, mit **XOR Brute Force** lässt man alle Ein-Byte-Schlüssel durchlaufen und sucht in der Ausgabe nach dem Flaggenformat.

### Analyse

Wenn man gar nicht weiß, was man vor sich hat, helfen diese Operationen:

- **Magic**: Der wichtigste Trick überhaupt. Magic errät automatisch, wie die Daten kodiert sind, und schlägt passende Rezepte vor. Oft reicht das schon, um die Flagge zu sehen.
- **Entropy**: Hohe Entropie deutet auf Verschlüsselung oder Kompression hin.
- **Detect File Type**: Erkennt an den Magic Bytes, um was für eine Datei es sich handelt.

## Ein kleines Beispiel 👨‍🏫

Angenommen, man findet in einer Aufgabe folgende Zeichenkette:

{{< codeWide line-numbers="false" >}}
RkxBR3tjeWJlcmNoZWZfaXNfYXdlc29tZX0=
{{< /codeWide >}}

Das `=` am Ende und die Zeichen verraten Base64.
Man zieht also **From Base64** in das Rezept, fügt die Zeichenkette als Input ein, und im Output steht:

{{< codeWide line-numbers="false" >}}
FLAG{cyberchef_is_awesome}
{{< /codeWide >}}

Wüsste man es nicht, hätte auch die Operation **Magic** die Base64-Kodierung sofort erkannt.

## Tipps für CTFs 💡

- Fang immer mit **Magic** an, wenn du nicht weiterweißt.
- Oft sind Daten **mehrfach** kodiert, zum Beispiel erst Hex, dann Base64. Einfach weitere Operationen anhängen, bis etwas Lesbares erscheint.
- Mit **Find / Replace** oder dem regulären Ausdruck in **Magic** kann man gezielt nach dem Flaggenformat (`FLAG{`, `CTF{`) suchen.
- Das aktuelle Rezept lässt sich über den Link oben rechts als URL teilen. Gut für den Write-up.

## Fazit

CyberChef ersetzt kein spezialisiertes Reverse-Engineering-Werkzeug, aber für die vielen kleinen Umwandlungen im CTF-Alltag ist es unschlagbar schnell.
Spätestens beim nächsten komischen Datenblock lohnt sich ein Blick. 🚩
