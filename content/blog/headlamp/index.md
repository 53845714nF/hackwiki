---
title: "Headlamp: Licht im Kubernetes-Cluster 🔦"
date: 2026-12-28T15:30:00+01:00
draft: false
hideLastModified: true
keepImageRatio: true
summaryImage: "img/headlamp.jpg"
summary: "Eine Oberfläche für Kubernetes, die als Desktop-App oder direkt im Cluster läuft. Headlamp ist mittlerweile fast ein No-Brainer, und genau deshalb einen Post wert."
showInMenu: false
tags: ["Kubernetes", "DevOps", "HomeLab"]
---

Zugegeben: Headlamp vorzustellen, ist inzwischen ein bisschen so, als würde man jemandem `git` empfehlen. Eigentlich ein No-Brainer.
Ich finde das Tool aber so cool, dass es hier trotzdem einen Platz bekommt.

[**Headlamp**](https://headlamp.dev/) ist eine Open-Source-Weboberfläche für Kubernetes. Sie zeigt, was im Cluster läuft, und man kann damit auch direkt eingreifen.

![Workload-Übersicht in Headlamp](img/workloads.webp)

## Und das Kubernetes Dashboard?

Das klassische Kubernetes Dashboard wurde Anfang 2026 archiviert, weil aktive Maintainer fehlten. Im [Repository](https://github.com/kubernetes-retired/dashboard) wird seitdem Headlamp als Alternative empfohlen.
Headlamp selbst gehört inzwischen zur Kubernetes SIG UI, also zu der Gruppe, die auch das Dashboard betreut hat.

Wer noch das alte Dashboard betreibt, sollte also umziehen. Im Kubernetes-Blog gibt es dafür eine [Schritt-für-Schritt-Anleitung](https://kubernetes.io/blog/2026/07/13/kubernetes-dashboard-to-headlamp/).

## Was kann Headlamp?

- **Mehrere Cluster**: Alle Cluster aus der kubeconfig in einer Oberfläche.
- **Logs und Terminal**: Logs mitlesen oder eine Shell im Container öffnen, ohne vorher den Pod-Namen zusammenzukopieren.
- **Editor**: Ressourcen direkt als YAML bearbeiten, mit Dokumentation der Felder und einem Dry Run vor dem Speichern.
- **Map**: Eine Karte, die zeigt, wie Deployments, ReplicaSets, Pods und Services zusammenhängen.
- **RBAC**: Die Oberfläche richtet sich nach den eigenen Rechten. Was man nicht darf, bietet sie auch nicht an.
- **Plugins**: Dazu gleich mehr.

So sieht die Startseite mit mehreren Clustern aus:

![Cluster-Übersicht in Headlamp](img/multiple_clusters.webp)

Die Logs lassen sich sogar für alle Pods eines Deployments gleichzeitig anzeigen:

![Logs aller Pods eines Deployments](img/logs.webp)

Und so sieht der Editor aus:

![YAML-Editor in Headlamp](img/editor.webp)

Wer bei den Begriffen noch unsicher ist, findet in meinem Post über [Kubernetes Ressourcen]({{< ref "/blog/kubernetes" >}}) einen Überblick.

## Variante 1: Desktop-App 🖥️

Der schnellste Weg. Headlamp liest wie `kubectl` die vorhandene kubeconfig, im Cluster muss nichts installiert werden.

Unter Linux geht das per Flatpak:

{{< codeWide language="bash" >}}
flatpak install flathub io.kinvolk.Headlamp
flatpak run io.kinvolk.Headlamp
{{< /codeWide >}}

Für Linux gibt es außerdem ein AppImage, und auch macOS und Windows werden [unterstützt](https://headlamp.dev/docs/latest/installation/desktop/).

{{< notificationBlue >}}
Ruft die kubeconfig externe Tools wie `aws`, `az` oder `gcloud` auf, kommt die Flatpak-Sandbox in die Quere. Dann hilft: `sudo flatpak override --talk-name=org.freedesktop.Flatpak io.kinvolk.Headlamp`
{{< /notificationBlue >}}

## Variante 2: Im Cluster ☸️

Soll die Oberfläche für mehrere Leute im Browser erreichbar sein, installiert man sie per Helm:

{{< codeWide language="bash" >}}
helm repo add headlamp https://kubernetes-sigs.github.io/headlamp/
helm repo update
helm install headlamp headlamp/headlamp --namespace headlamp --create-namespace
{{< /codeWide >}}

Zum Ausprobieren reicht ein Port-Forward:

{{< codeWide language="bash" >}}
kubectl port-forward -n headlamp svc/headlamp 8080:80
{{< /codeWide >}}

Danach ist Headlamp unter `http://localhost:8080` erreichbar und fragt nach einem Token.

### Token erstellen

Dafür legt man einen eigenen Service Account an. Zum Umschauen genügt die mitgelieferte Rolle `view`:

{{< codeWide language="bash" >}}
kubectl -n headlamp create serviceaccount headlamp-viewer
kubectl create clusterrolebinding headlamp-viewer \
  --clusterrole=view \
  --serviceaccount=headlamp:headlamp-viewer
kubectl -n headlamp create token headlamp-viewer
{{< /codeWide >}}

Mit `view` kann man nichts verändern und auch keine Secrets lesen. Clusterweite Ressourcen wie Nodes fehlen ebenfalls.

{{< notificationBlue >}}
In vielen Anleitungen bekommt der Account einfach `cluster-admin`. Das ist bequem, aber wer dieses Token hat, dem gehört der ganze Cluster. Also bitte nur vergeben, wenn es wirklich nötig ist, und Headlamp nicht ungeschützt ins Internet stellen.
{{< /notificationBlue >}}

Für den Dauerbetrieb bietet sich ein Ingress mit TLS an. Wie man an die Zertifikate kommt, steht in meinem Post zur [DNS Challenge für K3s]({{< ref "/blog/let_s_encrypt_dns_challenge_for_kubernetes" >}}).
Statt Tokens herumzureichen, kann man den Login außerdem per [OIDC](https://headlamp.dev/docs/latest/installation/in-cluster/oidc) an einen Identity Provider anbinden.

## Plugins 🧩

Über Plugins lernt Headlamp auch Ressourcen kennen, die nicht zum Kubernetes-Standard gehören. Ein paar Beispiele:

- **cert-manager**: Zertifikate und Issuer verwalten
- **Flux**: den GitOps-Stand im Blick behalten
- **Prometheus**: Metriken direkt bei den Workloads anzeigen
- **Trivy**: Schwachstellen und Compliance-Berichte anzeigen
- **KubeVirt**: virtuelle Maschinen im Cluster verwalten

In der Desktop-App ist ein Plugin-Katalog dabei, über den man sie mit einem Klick installiert. Eine Übersicht gibt es im [Plugin-Repository](https://github.com/headlamp-k8s/plugins) und auf [Artifact Hub](https://artifacthub.io/packages/search?kind=21).
Fehlt etwas, kann man auch ein eigenes Plugin schreiben.

## Fazit

Headlamp ersetzt `kubectl` nicht, und Änderungen gehören bei GitOps weiterhin ins Git und nicht in den YAML-Editor.
Aber um schnell zu sehen, was im Cluster los ist und warum ein Pod schon wieder im `CrashLoopBackOff` hängt, ist es genau das richtige Werkzeug.

Die Desktop-App ist in ein paar Minuten ausprobiert und hinterlässt im Cluster keine Spuren. Ein No-Brainer eben. 🔦
