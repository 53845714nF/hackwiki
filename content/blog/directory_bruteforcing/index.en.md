---
title: "Directory Brute Forcing: from dirb to dirsearch 📂"
date: 2026-12-26T13:00:00+01:00
draft: false
hideLastModified: true
summaryImage: "img/directory_bruteforcing.jpg"
keepImageRatio: true
summary: "You find hidden paths on web servers by trying them out. A little journey from dirb through gobuster to dirsearch, my current favorite for CTFs."
showInMenu: false
tags: ["Hacking", "CTF"]
---

{{< notificationBlue >}}
Disclaimer upfront: Directory brute forcing generates a lot of requests against a web server and is only allowed on systems you have explicit permission to test. In CTFs that's part of the game, on the real internet without permission it isn't.
{{< /notificationBlue >}}

Almost every web challenge in a CTF starts the same way: you get a URL and at first you see... nothing exciting. An empty landing page, maybe a login.
The interesting stuff often lives in paths that aren't linked anywhere: `/admin`, `/backup`, `/.git`, `/api/v1`, `/uploads`, and so on.

You don't find these hidden paths by thinking, but by **trying**. You take a long wordlist of typical directory and file names and ask the server for each entry: "Do you exist?"
That's called **directory brute forcing** (or content discovery). Over the years, three tools have kept me company doing this.

## The classic: dirb

I started with [**dirb**](https://salsa.debian.org/pkg-security-team/dirb). The tool is old, preinstalled in every Kali, and about as simple as it gets:

{{< codeWide >}}
dirb http://target.local/ /usr/share/wordlists/dirb/common.txt
{{< /codeWide >}}

It even ships with its own wordlists, which makes getting started easy. In return, it's noticeably slow these days, and the interface feels a bit dated.
As a first tool to understand the principle, though, it's still perfectly fine.

## The all-rounder: gobuster

At some point I switched to [**gobuster**](https://github.com/oj/gobuster). Written in Go, so nice and fast and parallel.
The really cool part: gobuster can brute force not just directories, but also **subdomains via DNS**, along with virtual hosts (vhosts) and S3 buckets. You pick the mode via a subcommand:

{{< codeWide >}}
# Directories
gobuster dir -u http://target.local/ -w wordlist.txt

# Subdomains
gobuster dns -d target.local -w subdomains.txt
{{< /codeWide >}}

That DNS mode in particular has often helped me when a challenge hid the actual application behind a subdomain.

The downside for me was always this: it felt a little complicated. You had to know the right mode, set the right flags, and above all **have the right wordlist at hand**.
Without a well-organized [SecLists](https://github.com/danielmiessler/SecLists) to fall back on, you were quickly stuck, and that very "which list do I pick now?" always cost time.

## My current favorite: dirsearch

These days I almost always reach for [**dirsearch**](https://github.com/maurosoria/dirsearch) in CTFs. The reason is simple: **it's just simple.** 😄

{{< codeWide >}}
dirsearch -u http://target.local/
{{< /codeWide >}}

That's basically it. dirsearch comes with a well-thought-out default wordlist, tries sensible file extensions, and prints the hits neatly with their status codes.
You don't have to wonder which list is the right one; you get usable results right away. And if you want more, you can of course keep tweaking:

{{< codeWide >}}
# Custom extensions and wordlist
dirsearch -u http://target.local/ -e php,txt,bak -w wordlist.txt
{{< /codeWide >}}

But the point is: for a quick first scan in a challenge, I don't have to remember anything beyond `-u`. That lowers the barrier enormously, and in a CTF that very speed at the start often matters most.

## Which one to pick?

All three do essentially the same thing, and there is no single "best" tool. My rough take:

- **dirb**: perfect for understanding the principle, preinstalled everywhere, but slow.
- **gobuster**: fast and flexible, strong especially for **subdomains and vhosts**, but takes a bit more learning.
- **dirsearch**: my default for quickly getting into web challenges, because it delivers useful hits with no configuration.

In practice I usually start with dirsearch for directories and bring in gobuster as soon as subdomains come into play.

## Conclusion

Content discovery is one of those fundamental techniques you need in almost every web challenge, and it's nice to see how the tools have become more convenient over the years.
From dirb, where you still had to know a lot yourself, through the flexible gobuster, to dirsearch, which takes most of the decisions off your hands.

My tip: just give dirsearch a try next time. One `-u`, and the treasure hunt is on. 🗺️
