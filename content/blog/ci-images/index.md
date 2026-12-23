---
title: "Baut eure eigenen CI-Images 🏗️"
date: 2026-12-23T14:36:40+01:00
draft: false
hideLastModified: true
summaryImage: "img/ci-images.webp"
keepImageRatio: true
summary: "Wisst ihr, auf welchen Images eure Software gebaut wird? Ich wusste es nicht so genau und baue meine CI-Images jetzt selbst."
showInMenu: false
tags: ["Containers", "Git", "DevOps"]
---

In Zeiten von KI ist es mir ein Anliegen, Abhängigkeiten zu reduzieren.
Dabei habe ich eine meiner größten Abhängigkeiten lange außer Acht gelassen: die CI-Images.

So richtig auf die Idee gebracht hat mich Markus Schlichting im [Binärgewitter Talk #378](https://blog.binaergewitter.de/2026/04/04/binaergewitter-talk-number-378-chatkontrolle/).
Etwa ab Minute 52 erklärt er, dass Shell-Skripte, die bei jedem Lauf dieselben Abhängigkeiten installieren, unnötig Laufzeit und damit Geld kosten.
So etwas gehört gecacht oder in Docker-Images vorgebacken.

Erst dabei wurde mir klar: Ich habe eigentlich keine richtige Ahnung, auf welchen Images meine Software gebaut und getestet wird.

## Inspiration

Bei meiner Suche nach Inspiration bin ich auf [Maik Hummel](https://github.com/beevelop/docker-base) gestoßen.
Er stellt verschiedenste Images bereit, die für CI-Pipelines prädestiniert sind.

Viele davon habe ich für mich adaptiert. Leider setzt er voll auf Ubuntu, und ich will in meiner Infrastruktur nur Debian nutzen.
Daher musste ich vieles neu schreiben.

## Meine Images

Alles beginnt mit einem schlanken Debian-Image, in dem nur das Nötigste steckt, zum Beispiel Git, curl und Node.js.
Alle anderen Images bauen darauf auf:

- **base**: Debian mit den Grundwerkzeugen
- **podman**: base mit Podman, um Images zu bauen
- **bun**: base mit Bun
- **playwright**: bun mit Playwright und Chromium
- **java**: bun mit OpenJDK
- **android**: java mit Gradle und Android SDK
- **ionic**: android mit Cordova und Ionic

Vieles davon sind einfache Debian-Pakete, und nirgends gibt es ein `curl | bash`.
Das Podman-Image besteht zum Beispiel nur aus diesen paar Zeilen:

{{< codeWide >}}
FROM git.hackwiki.de/root/base:latest

RUN apt-get update && apt-get install -y --no-install-recommends \
    podman \
    && rm -rf /var/lib/apt/lists/*
{{< /codeWide >}}

Danke an dieser Stelle an die vielen, teils ehrenamtlichen Maintainer der Pakete. Ihr macht den eigentlichen Teil der IT-Arbeit!

## Was weg ist, ist weg

In meiner Entscheidung bestätigt hat mich ein Vorfall vom 17. November: Microsoft hat das GitHub-Repository der ONNX Runtime einfach offline genommen.
Inzwischen ist es wieder da, aber es war rund einen Monat lang nicht erreichbar.

Für mich war danach klar, dass ich viel mehr Daten lokal vorhalten muss, als ich vorher angenommen hatte.
Auch die Images von anderen können von heute auf morgen verschwinden.
Deshalb spiegele ich jetzt auch deutlich mehr Projekte in mein Gitea als früher.

## Münchhausen lässt grüßen

Im [letzten Post](/blog/salt_automation/) hatte ich von Münchhausen geschrieben, der sich selbst aus dem Sumpf zieht. Das geht auch hier. 😄

Natürlich habe ich wieder Renovate konfiguriert und lasse die Images automatisch bauen.
Bei Debian erkennt Renovate neue Versionen am Tag im `FROM`, bei Tools wie Bun hilft wieder ein Kommentar über der Versionsnummer:

{{< codeWide >}}
# renovate: datasource=github-releases depName=oven-sh/bun extractVersion=^bun-v(?<version>.+)$
ARG BUN_VERSION=1.4.5
{{< /codeWide >}}

Sobald ein Update auf `main` landet, baut eine Gitea Action alle Images in der richtigen Reihenfolge neu und schiebt sie in meine Registry.
Somit baut mein Podman-Image auch neue Podman-Images.

![Pipeline, die meine CI-Images baut](img/ci-images.png)

Der komplette Durchlauf dauert rund 15 Minuten, und fast zehn davon gehen für Android drauf.
Genau diese Zeit will man nicht bei jedem Build aufs Neue bezahlen.

## Fazit

Mit diesem Post möchte ich euch animieren: Baut eure eigenen Images!
Es ist gar nicht so schwer, wie man zuerst glaubt. Fangt mit einem kleinen Basis-Image an, der Rest ergibt sich nach und nach.
