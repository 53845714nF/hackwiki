---
title: "Build Your Own CI Images 🏗️"
date: 2026-12-26T16:36:40+01:00
draft: false
hideLastModified: true
summaryImage: "img/ci-images.webp"
keepImageRatio: true
summary: "Do you know which images your software is built on? I wasn't really sure, so now I build my CI images myself."
showInMenu: false
tags: ["Containers", "Git", "DevOps"]
---

In times of AI, reducing dependencies matters a lot to me.
Yet I had overlooked one of my biggest dependencies for a long time: CI images.

What really gave me the idea was Markus Schlichting in [Binärgewitter Talk #378](https://blog.binaergewitter.de/2026/04/04/binaergewitter-talk-number-378-chatkontrolle/) (a German podcast).
Around minute 52, he explains that shell scripts which install the same dependencies on every run waste runtime and therefore money.
That kind of thing should be cached or pre-baked into Docker images.

Only then did I realize: I don't really have a clue which images my software is built and tested on.

## Inspiration

While looking for inspiration, I came across [Maik Hummel](https://github.com/beevelop/docker-base).
He provides a wide variety of images that are perfect for CI pipelines.

I adapted many of them for myself. Unfortunately, he relies entirely on Ubuntu, and I only want to use Debian in my infrastructure.
So I had to rewrite a lot.

## My Images

Everything starts with a slim Debian image that contains only the essentials, such as Git, curl and Node.js.
All other images build on top of it:

- **base**: Debian with the basic tools
- **podman**: base with Podman, for building images
- **bun**: base with Bun
- **playwright**: bun with Playwright and Chromium
- **java**: bun with OpenJDK
- **android**: java with Gradle and the Android SDK
- **ionic**: android with Cordova and Ionic

Much of this is just plain Debian packages, and there is no `curl | bash` anywhere.
The Podman image, for example, consists of just these few lines:

{{< codeWide >}}
FROM git.hackwiki.de/root/base:latest

RUN apt-get update && apt-get install -y --no-install-recommends \
    podman \
    && rm -rf /var/lib/apt/lists/*
{{< /codeWide >}}

At this point, a big thank you to the many package maintainers, some of whom are volunteers. You do the real work in IT!

## Gone Is Gone

An incident on November 17 confirmed my decision: Microsoft simply took the ONNX Runtime GitHub repository offline.
It's back by now, but it was unavailable for about a month.

After that, it was clear to me that I need to keep far more data locally than I had previously assumed.
Other people's images can disappear overnight, too.
That's why I now mirror a lot more projects to my Gitea than I used to.

## Baron Munchausen Sends His Regards

In my [last post](/en/blog/salt_automation/), I wrote about Baron Munchausen pulling himself out of the swamp. That works here, too. 😄

Of course, I set up Renovate again and have the images built automatically.
For Debian, Renovate detects new versions from the tag in the `FROM` line. For tools like Bun, a comment above the version number does the trick again:

{{< codeWide >}}
# renovate: datasource=github-releases depName=oven-sh/bun extractVersion=^bun-v(?<version>.+)$
ARG BUN_VERSION=1.4.5
{{< /codeWide >}}

As soon as an update lands on `main`, a Gitea Action rebuilds all images in the right order and pushes them to my registry.
So my Podman image also builds new Podman images.

![Pipeline that builds my CI images](img/ci-images.png)

The complete run takes about 15 minutes, and almost ten of those go to Android.
That's exactly the time you don't want to pay for again on every build.

## Conclusion

With this post, I want to encourage you: build your own images!
It's not nearly as hard as you might think at first. Start with a small base image, and the rest will follow step by step.
