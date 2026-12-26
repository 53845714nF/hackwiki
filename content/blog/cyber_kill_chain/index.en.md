---
title: "The Cyber Kill Chain 🔗"
date: 2026-12-26T14:59:37+01:00
draft: false
hideLastModified: true
summaryImage: "img/kill_chain.jpg"
keepImageRatio: true
summary: "The seven phases of a cyber attack according to the Lockheed Martin model, explained concisely."
showInMenu: false
tags: ["Hacking"]
---

A cyber attack is rarely a single press of a button, but rather a sequence of several steps.
This sequence is exactly what the **Cyber Kill Chain** describes, a model introduced by the defense company **Lockheed Martin** in 2011.
The term "kill chain" originally comes from the military, where it describes the phases of an attack.

I have always found this model important because it helps to **structure** attacks: you understand which phase you are in as an attacker, and where a defender can interrupt the attack.

{{< notificationBlue >}}
The core idea of defense: a chain is only as strong as its weakest link, but for the attacker the opposite is true. If the chain is broken at just one point, the entire attack fails.
{{< /notificationBlue >}}

## The Seven Phases

### 1. Reconnaissance 🔍

The attacker gathers information about the target: employees, email addresses, technologies in use, open ports. Much of this is done passively through public sources (OSINT), some actively. This is exactly where many CTF tools come in: [Nmap](/blog/nmap/) for open ports, [Amass](/blog/subdomain_enumeration/) for subdomains, and [dirsearch](/blog/directory_bruteforcing/) for hidden directories on web servers.

### 2. Weaponization 🔧

From the gathered information, the attacker builds their weapon, for example a crafted PDF with an exploit or an Office document with a macro. A matching exploit can be found in the [Exploit-DB](https://www.exploit-db.com/), for instance, searchable locally with `searchsploit`. This phase still happens entirely on the attacker's side; the target notices nothing.

### 3. Delivery 📨

The weapon is brought to the target, classically via a phishing email, a manipulated website, or physically through a prepared USB device like a [Rubber Ducky](/blog/rubber_ducky/). For phishing campaigns there are ready-made tools like [Gophish](https://github.com/gophish/gophish) or the [Social-Engineer Toolkit (SET)](https://github.com/trustedsec/social-engineer-toolkit).

### 4. Exploitation 💥

The code is triggered by exploiting a vulnerability, for example when the victim opens the attachment. The actual intrusion now begins. In CTFs, the classic tool for this is the [Metasploit Framework](https://github.com/rapid7/metasploit-framework), with its huge collection of ready-made exploits.

### 5. Installation 🏗️

The attacker settles in permanently, for example via a backdoor or an autostart entry. This way the access survives a reboot (persistence). A good overview of the common techniques is the [Persistence](https://attack.mitre.org/tactics/TA0003/) tactic at MITRE ATT&CK.

### 6. Command & Control (C2) 📡

The attacker establishes a **communication channel** to their server and can now control the system remotely. I wrote more about this topic in the [post on C2 frameworks](/blog/c2-frameworks/).

### 7. Actions on Objectives 🎯

Only now does the attacker reach their actual goal: steal data, encrypt it (ransomware), take over more systems, or simply sabotage. A ubiquitous example on Windows is [Mimikatz](https://github.com/gentilkiwi/mimikatz), which pulls passwords and hashes from memory to spread further.

## Why the Model Is Useful 💡

For **defenders**, the kill chain is a map: for every phase you can assign matching countermeasures, such as a spam filter in the delivery phase or network monitoring that detects C2 traffic. The earlier you stop the attack, the less damage is done.

For **attackers** and in CTFs, it is a good reminder of the order in which you typically proceed.

## Limits of the Model ⚠️

The kill chain is heavily geared toward classic external attacks and does not map insider threats or purely web-based attacks well, for example.
On top of that, the clear order often looks blurry in reality.
As a complement or alternative, the much more fine-grained [MITRE ATT&CK](https://attack.mitre.org/) has therefore become established, cataloging individual techniques in far greater detail.

## Conclusion

The Cyber Kill Chain is not a cooking recipe, but a very intuitive model for understanding and classifying attacks.
Anyone who keeps the seven phases in mind thinks in a more structured way, both when attacking and when defending. 🚩
