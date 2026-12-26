---
title: "Enumerating Subdomains: from Sublist3r to Amass 🔎"
date: 2026-12-26T13:30:00+01:00
draft: false
hideLastModified: true
summaryImage: "img/subdomain_enumeration.jpg"
keepImageRatio: true
summary: "A domain is rarely just a domain. How to find all subdomains of a target, why Sublist3r was so awesome, and why I reach for Amass today."
showInMenu: false
tags: ["Hacking", "CTF"]
---

{{< notificationBlue >}}
Disclaimer upfront: Subdomain enumeration is part of reconnaissance. Only do it for domains you own or have explicit permission to test. In CTFs and bug bounty programs the scope is clearly defined, in the wild it isn't.
{{< /notificationBlue >}}

A domain is rarely just a domain. Behind `example.com` there are often dozens of subdomains: `mail.example.com`, `dev.example.com`, `staging.example.com`, `vpn.example.com`, and so on.
And those side stages are exactly what's exciting. The main site is usually well maintained, but the forgotten `old.example.com` or the `test.example.com` with debug mode enabled is often what makes a CTF or a pentest truly interesting.

The art is finding those subdomains without knowing them. That's called **subdomain enumeration**, and over the years my tools for it have changed.

## Sublist3r used to be the bomb

When I started out, I thought [**Sublist3r**](https://github.com/aboul3la/sublist3r) was simply **awesome**. 😄
The tool queries a whole range of public sources at once, search engines, certificate databases and the like, and drops the subdomains it finds right at your feet:

{{< codeWide >}}
sublist3r -d example.com
{{< /codeWide >}}

The impressive part: for some domains you could practically see **the entire infrastructure** at a glance. One command, and suddenly half of a target's server landscape lay open in front of you.
As an introduction to reconnaissance, that was a real "aha" moment.

The catch: the project is sadly **no longer actively maintained**. The technique behind it is great, but data sources change their APIs, endpoints disappear, and without upkeep a tool like this delivers less and less over time.
A shame about a truly brilliant tool.

## Today: Amass

These days I reach for [**Amass**](https://github.com/owasp-amass/amass) instead, a project under the umbrella of [OWASP](https://owasp.org/).
It follows the same basic idea as Sublist3r, but goes considerably further and, much more importantly, it is actively maintained.

{{< codeWide >}}
amass enum -d example.com
{{< /codeWide >}}

Amass combines a great many sources: certificate transparency logs, DNS data, search engines, web archives, and more. It can work passively (only querying public data) or actively (doing DNS resolution and brute forcing itself).
That gives you a very complete picture and lets you see the relationships between hosts. The price is a bit more complexity: Amass has more switches than Sublist3r, and a full run can take a while.

## Where does all this data even come from?

The fascinating thing about both tools: they don't "hack" anything. They just cleverly piece together what is public anyway.
A particularly rich source is the **certificate transparency logs**. Every publicly issued TLS certificate ends up in these public logs, including the hostname.
So if you fetch a Let's Encrypt certificate for `secret-dev.example.com`, you effectively enter that name into a public directory. That's exactly what the tools take advantage of.

That's also the most important lesson for the defense: a subdomain is not a secret. "Security through a hard-to-guess name" doesn't work once a certificate is involved.

## Conclusion

Subdomain enumeration is, to me, one of the first steps in any web recon, because it's what makes the actual attack surface visible in the first place.
Sublist3r showed me back then just how much you can extract from public data alone, even if it's sadly abandoned today.
Amass takes that idea further in a consistent way and is the tool I recommend today.

Give it a try in your next challenge. You'll be surprised how much suddenly shows up. 🌐
