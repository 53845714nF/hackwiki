---
title: "Headlamp: Shedding Light on Your Kubernetes Cluster 🔦"
date: 2026-12-28T15:30:00+01:00
draft: false
hideLastModified: true
keepImageRatio: true
summaryImage: "img/headlamp.jpg"
summary: "A UI for Kubernetes that runs as a desktop app or right inside the cluster. Headlamp is almost a no-brainer by now, which is exactly why it deserves a post."
showInMenu: false
tags: ["Kubernetes", "DevOps", "HomeLab"]
---

Admittedly, introducing Headlamp these days is a bit like recommending `git` to someone. It's really a no-brainer.
But I think the tool is so cool that it gets a spot here anyway.

[**Headlamp**](https://headlamp.dev/) is an open-source web UI for Kubernetes. It shows you what's running in your cluster and lets you step in directly.

![Workload overview in Headlamp](img/workloads.webp)

## What about the Kubernetes Dashboard?

The classic Kubernetes Dashboard was archived in early 2026 because it lacked active maintainers. Its [repository](https://github.com/kubernetes-retired/dashboard) now recommends Headlamp as an alternative.
Headlamp itself has become part of Kubernetes SIG UI, the same group that looked after the Dashboard.

So if you're still running the old Dashboard, it's time to move. The Kubernetes blog has a [step-by-step guide](https://kubernetes.io/blog/2026/07/13/kubernetes-dashboard-to-headlamp/) for that.

## What can Headlamp do?

- **Multiple clusters**: All the clusters from your kubeconfig in one interface.
- **Logs and terminal**: Follow logs or open a shell in a container without copying the pod name together first.
- **Editor**: Edit resources directly as YAML, with documentation for the fields and a dry run before saving.
- **Map**: A map showing how Deployments, ReplicaSets, Pods and Services are connected.
- **RBAC**: The interface adapts to your permissions. If you aren't allowed to do something, it isn't offered.
- **Plugins**: More on those in a moment.

This is the home page with multiple clusters:

![Cluster overview in Headlamp](img/multiple_clusters.webp)

You can even view the logs of all pods in a Deployment at once:

![Logs of all pods in a Deployment](img/logs.webp)

And this is what the editor looks like:

![YAML editor in Headlamp](img/editor.webp)

If you're still unsure about the terminology, my post on [Kubernetes resources]({{< ref "/blog/kubernetes" >}}) gives an overview.

## Option 1: Desktop app 🖥️

The quickest way. Like `kubectl`, Headlamp reads your existing kubeconfig, and nothing has to be installed in the cluster.

On Linux, you can use Flatpak:

{{< codeWide language="bash" >}}
flatpak install flathub io.kinvolk.Headlamp
flatpak run io.kinvolk.Headlamp
{{< /codeWide >}}

There's also an AppImage for Linux, and macOS and Windows are [supported](https://headlamp.dev/docs/latest/installation/desktop/) too.

{{< notificationBlue >}}
If your kubeconfig calls external tools such as `aws`, `az` or `gcloud`, the Flatpak sandbox gets in the way. This helps: `sudo flatpak override --talk-name=org.freedesktop.Flatpak io.kinvolk.Headlamp`
{{< /notificationBlue >}}

## Option 2: In the cluster ☸️

If several people should be able to reach the UI in their browser, install it with Helm:

{{< codeWide language="bash" >}}
helm repo add headlamp https://kubernetes-sigs.github.io/headlamp/
helm repo update
helm install headlamp headlamp/headlamp --namespace headlamp --create-namespace
{{< /codeWide >}}

A port-forward is enough to try it out:

{{< codeWide language="bash" >}}
kubectl port-forward -n headlamp svc/headlamp 8080:80
{{< /codeWide >}}

Headlamp is then available at `http://localhost:8080` and asks for a token.

### Creating a token

For this, create a dedicated service account. The built-in `view` role is enough for looking around:

{{< codeWide language="bash" >}}
kubectl -n headlamp create serviceaccount headlamp-viewer
kubectl create clusterrolebinding headlamp-viewer \
  --clusterrole=view \
  --serviceaccount=headlamp:headlamp-viewer
kubectl -n headlamp create token headlamp-viewer
{{< /codeWide >}}

With `view` you can't change anything or read Secrets. Cluster-wide resources such as Nodes are missing as well.

{{< notificationBlue >}}
Many guides simply give the account `cluster-admin`. That's convenient, but whoever holds that token owns the entire cluster. So please only grant it when it's really necessary, and don't expose Headlamp to the internet unprotected.
{{< /notificationBlue >}}

For permanent use, an Ingress with TLS is a good fit. My post on the [DNS challenge for K3s]({{< ref "/blog/let_s_encrypt_dns_challenge_for_kubernetes" >}}) explains how to get the certificates.
Instead of passing tokens around, you can also connect the login to an identity provider via [OIDC](https://headlamp.dev/docs/latest/installation/in-cluster/oidc).

## Plugins 🧩

Plugins teach Headlamp about resources that aren't part of standard Kubernetes. A few examples:

- **cert-manager**: manage certificates and issuers
- **Flux**: keep an eye on your GitOps state
- **Prometheus**: show metrics right next to your workloads
- **Trivy**: show vulnerabilities and compliance reports
- **KubeVirt**: manage virtual machines in the cluster

The desktop app comes with a plugin catalog that installs them with one click. You'll find an overview in the [plugin repository](https://github.com/headlamp-k8s/plugins) and on [Artifact Hub](https://artifacthub.io/packages/search?kind=21).
If something is missing, you can also write your own plugin.

## Conclusion

Headlamp doesn't replace `kubectl`, and with GitOps, changes still belong in Git and not in the YAML editor.
But for quickly seeing what's going on in the cluster and why a pod is stuck in `CrashLoopBackOff` yet again, it's exactly the right tool.

The desktop app takes a few minutes to try and leaves no traces in the cluster. A no-brainer, really. 🔦
