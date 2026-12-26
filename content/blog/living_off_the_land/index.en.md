---
title: "Living Off the Land 🌾"
date: 2026-12-26T12:00:00+01:00
draft: false
hideLastModified: true
summaryImage: "img/living_off_the_land.jpg"
keepImageRatio: true
summary: "Why upload your own tools when the system already ships with everything? A short intro to Living Off the Land, plus my three most important reference links for CTFs."
showInMenu: false
tags: ["Hacking", "CTF"]
---

{{< notificationBlue >}}
Disclaimer upfront: This post is about hacking techniques that are exclusively intended for educational purposes, training, and legal penetration testing. They are meant to show how attackers operate and how to protect against them. Only use this on systems you have explicit permission to test.
{{< /notificationBlue >}}

You know the feeling? You've just gotten your first foot in the door during a CTF challenge or a pentest, and now the actual work begins.
More often than not, the right tool is missing at exactly that moment, and pulling one in is a bad idea: it stands out, it gets blocked, or there simply is no way out to the internet.

The answer is called **Living Off the Land** (LotL). The idea behind it: you only use what is already installed on the target system.
No binaries of your own, no suspicious downloads, just ordinary system programs repurposed for something they were never meant to do.

## What makes it special?

Many standard programs can do far more than their name suggests. A tool for finding files might also be able to run commands.
A tool for downloading certificates might also be able to fetch arbitrary files from the internet.
These programs aren't vulnerable in the classic sense; they do exactly what they were built for, just in a context nobody anticipated.

That's what makes LotL so interesting:

- **Stealthy**: only programs that belong to the system are running. To monitoring, that often looks normal at first.
- **Always available**: no upload needed, no internet access required from the target.
- **Hard to block**: you can't very well forbid half the operating system.

For the defense, that's exactly the challenge. You don't just have to spot foreign programs, but also notice when familiar ones suddenly do strange things.

## My three most important links

Honestly, the real reason for this post is that I end up hunting down these three sites at every single CTF. So I'm finally writing them down here. 😄

### [GTFOBins](https://gtfobins.org/)

The first place to look for **Unix/Linux**. A curated list of programs and what you can do with them when they run, for example, with `sudo` rights or with the SUID bit set.
You can filter by function, such as reverse shell, file read, file write, or privilege escalation. If you're stuck on a misconfigured `sudo` entry, you'll almost always find the decisive hint here.

### [LOLBAS](https://lolbas-project.github.io/)

The counterpart for **Windows**: Living Off The Land Binaries, Scripts and Libraries.
This is where you find all the bundled `.exe` and `.dll` files that can be abused for downloading, executing, or bypassing protection mechanisms.
The direct mapping to [MITRE ATT&CK](https://attack.mitre.org/) techniques is handy, including pointers to matching detection rules, which is gold for the blue team side.

### [RevShells](https://www.revshells.com/)

Not a reference, but a generator: you enter an IP and a port and get the matching reverse shell one-liner in countless variants, from Bash to Python to PowerShell.
It also gives you the matching listener command right away, plus a few helpers for upgrading a limited TTY. It saves an enormous amount of typing and searching when things need to move fast.

## And the defense?

Once you know these techniques, you also understand why they're so hard to prevent. A few approaches that help anyway:

- **Minimal systems**: what isn't installed can't be abused. Containers in particular benefit enormously.
- **Grant privileges sparingly**: every unnecessary `sudo` entry and every superfluous SUID bit is a potential shortcut upwards.
- **Watch behavior, not files**: a certificate tool that suddenly downloads an `.exe` from the network is suspicious, even though the program itself is perfectly legitimate. That's exactly where the detection rules linked from LOLBAS come in.

## Conclusion

Living Off the Land is, to me, one of the most elegant concepts in offensive security: you barely need to bring anything, the system hands you the tools itself.
For CTFs, GTFOBins, LOLBAS and RevShells are my constant companions, and now at least I don't have to google them from scratch every time.

Have fun getting your next foot in the door! 🚪
