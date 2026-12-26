---
title: "Dogbolt: Der Decompiler Explorer 🐕"
date: 2026-12-26T12:30:00+01:00
draft: false
hideLastModified: true
keepImageRatio: true
summaryImage: "img/dogbolt.jpg"
summary: "Eine Binary hochladen und sie von einem Dutzend Decompilern gleichzeitig zerlegen lassen. Dogbolt ist für Reverse Engineering, was Godbolt für Compiler ist, nur andersherum."
showInMenu: false
tags: ["Hacking", "CTF"]
---

Wer schon mal eine Reversing-Challenge bei einer CTF hatte, kennt das: Man wirft die Binary in seinen Lieblings-Decompiler, bekommt irgendeinen C-Pseudocode heraus und der sieht dann... na ja, so semi-lesbar aus.
Manchmal fehlt eine Schleife, manchmal ist eine `switch`-Anweisung ein unentwirrbarer Knoten, und manchmal fragt man sich, ob ein anderes Tool das vielleicht sauberer hinbekommen hätte.

Genau da setzt [**Dogbolt**](https://dogbolt.org/) an, der *Decompiler Explorer*.

## Was macht Dogbolt?

Man lädt eine Binary hoch (bis 2 MB), und Dogbolt jagt sie durch **ein ganzes Arsenal an Decompilern gleichzeitig** und stellt die Ergebnisse nebeneinander dar.
Mit dabei sind unter anderem:

- **Ghidra** (der Klassiker von der NSA)
- **Hex-Rays** (das kommerzielle Schwergewicht aus IDA)
- **Binary Ninja**
- **angr**
- **RetDec**, **dewolf**, **Boomerang**, **Reko**, **Snowman** und einige mehr

Das Praktische: Jeder Decompiler hat seine Stärken und Schwächen. Was Ghidra zu Brei verarbeitet, sieht bei Hex-Rays vielleicht glasklar aus, und umgekehrt.
Statt mehrere Tools lokal zu installieren und die Binary durch jedes einzeln zu schieben, bekommt man hier alle Varianten auf einen Blick und kann die lesbarste auswählen.

Wer gerade keine eigene Binary zur Hand hat, findet direkt ein paar Samples zum Ausprobieren, inklusive expliziter CTF-Challenges.

## Godbolt rückwärts

Der Name ist ein Insider-Witz, und ein richtig guter. Es gibt nämlich [**Godbolt**](https://godbolt.org/), den *Compiler Explorer* von Matt Godbolt.
Dort schreibt man Quellcode und sieht live, welches Assembly der Compiler daraus macht. Ein unverzichtbares Werkzeug, um zu verstehen, was der Compiler mit dem eigenen Code anstellt.

Dogbolt dreht das genau um:

- **Godbolt**: Quellcode rein → Assembly raus (*compile*)
- **Dogbolt**: Binary rein → Quellcode raus (*decompile*)

Und weil das Projekt diesen Richtungswechsel schon im Namen tragen wollte, hat man einfach das **"god" in "godbolt" rückwärts geschrieben: "dog"**. 🐕
Aus dem Compiler Explorer wird so der Decompiler Explorer. Herrlich.

## Warum das für CTFs so nützlich ist

Bei Reversing- und Pwn-Challenges zählt oft jede Minute, und der schnellste Weg zum Verständnis einer Funktion ist selten der erste Decompiler, den man probiert.
Dogbolt nimmt einem die Arbeit ab, mehrere Tools zu vergleichen:

- Man sieht sofort, welcher Decompiler die Zielfunktion am saubersten rekonstruiert.
- Unterschiede zwischen den Ausgaben helfen, Fehlinterpretationen zu erkennen (wenn drei Tools das Gleiche sagen und eines etwas anderes, weiß man meist, wem man glauben kann).
- Man spart sich die lokale Installation von Tools, die man vielleicht nur selten braucht.

{{< notificationBlue >}}
Ein Hinweis zum Datenschutz: Hochgeladene Binaries werden laut Dogbolt gespeichert. Ladet dort also nichts hoch, was vertraulich ist oder nicht öffentlich sein darf. Für CTF-Challenges und eigene Testbinaries ist das völlig in Ordnung, für die streng geheime Firmen-Binary eher nicht.
{{< /notificationBlue >}}

## Fazit

Godbolt und Dogbolt sind für mich zwei der coolsten Seiten im Netz, wenn es um das Innenleben von Programmen geht.
Das eine zeigt, wie aus Code Maschine wird, das andere, wie man aus Maschine wieder Code macht.
Für die nächste Reversing-Challenge gehört Dogbolt auf jeden Fall in die Lesezeichen.

Und mal ehrlich: Ein Projekt, das seinen Namen aus „god" rückwärts baut, muss man einfach mögen. 🐾
