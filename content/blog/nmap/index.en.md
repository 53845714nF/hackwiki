---
title: "Nmap for CTFs 👁️"
date: 2026-12-26T14:09:50+01:00
draft: false
hideLastModified: true
keepImageRatio: true
summaryImage: "img/nmap.jpg"
summary: "The most important Nmap commands for CTFs, from the first port scan to NSE scripts."
showInMenu: false
tags: ["Hacking", "CTF", "Network"]
---

Almost every CTF machine starts with the same question: which ports are open, and what is running behind them?
[Nmap](https://nmap.org/) has the answer.
However, `nmap --help` prints more than 100 lines, and you only need a fraction of them in a CTF.
This post sums up that fraction.

{{< notificationBlue >}}
Only scan systems that you own or have permission to scan. For practice, there are platforms like Hack The Box and TryHackMe, or `scanme.nmap.org`, which the Nmap project provides for occasional test scans.
{{< /notificationBlue >}}

In the examples, `10.10.10.10` is the target.

## The Essentials 🚀

If you only remember two commands, make it these.
First, quickly scan all TCP ports:

{{< codeWide language="bash" line-numbers="false" >}}
sudo nmap -p- --min-rate 5000 -oA allports 10.10.10.10
{{< /codeWide >}}

Then take a closer look at the ports you found:

{{< codeWide language="bash" line-numbers="false" >}}
sudo nmap -sC -sV -p 22,80,445 -oA services 10.10.10.10
{{< /codeWide >}}

- `-p-` scans all 65535 ports. Without it, Nmap only checks the 1000 most common ones, and CTFs like to hide things on a high port.
- `--min-rate 5000` sends at least 5000 packets per second.
- `-sC` runs the default scripts.
- `-sV` detects services and their versions.
- `-oA` saves the result in three formats.

Splitting the scan saves time: scripts and version detection are slow, and this way they only run against ports that are actually open.

To avoid typing the ports by hand, you can extract them from the `.gnmap` file:

{{< codeWide language="bash" line-numbers="false" >}}
ports=$(grep -oP '\d+(?=/open)' allports.gnmap | paste -sd,)
sudo nmap -sC -sV -p "$ports" -oA services 10.10.10.10
{{< /codeWide >}}

## Reading the Results 🔍

This is what the output of the second command looks like for a small Python web server:

{{< codeWide line-numbers="false" >}}
PORT      STATE SERVICE VERSION
18080/tcp open  http    SimpleHTTPServer 0.6 (Python 3.14.10)
|_http-title: CTF
|_http-server-header: SimpleHTTP/0.6 Python/3.14.10
{{< /codeWide >}}

The lines starting with `|` come from the scripts.
With the version, you can directly search for known vulnerabilities, for example with `searchsploit`.

These are the most important values for `STATE`:

- `open`: A service is responding.
- `closed`: The port is reachable, but nothing is listening.
- `filtered`: There is no useful response, usually because of a firewall.
- `open|filtered`: Nmap cannot tell the difference. You often see this with UDP.

## Finding Hosts 📡

Usually, you are given the IP. If not, for example with a VM on your own network, a ping scan without a port scan helps:

{{< codeWide language="bash" line-numbers="false" >}}
sudo nmap -sn 192.168.56.0/24
{{< /codeWide >}}

If Nmap reports `Host seems down` although the machine is running, it is probably blocking pings. This is common with Windows.
Use `-Pn` to skip the check:

{{< codeWide language="bash" line-numbers="false" >}}
sudo nmap -Pn 10.10.10.10
{{< /codeWide >}}

## Scan Types

- `-sS`: SYN scan. It is fast and the default when running as root.
- `-sT`: Connect scan. It completes the full connection and does not need root. It is also the right choice for pivoting through `proxychains`, ideally together with `-Pn`.
- `-sU`: UDP scan. It is slow, but easily forgotten.

For UDP, the most common ports are enough to start with:

{{< codeWide language="bash" line-numbers="false" >}}
sudo nmap -sU --top-ports 50 10.10.10.10
{{< /codeWide >}}

Worthwhile finds include SNMP (161), TFTP (69) and DNS (53).

## NSE Scripts 📜

With the Nmap Scripting Engine, Nmap can do much more than scan ports.
The scripts are usually located in `/usr/share/nmap/scripts/`:

{{< codeWide language="bash" line-numbers="false" >}}
# Search for matching scripts
ls /usr/share/nmap/scripts/ | grep smb

# Show the description of a script
nmap --script-help smb-enum-shares
{{< /codeWide >}}

Here are a few that are often useful in CTFs:

{{< codeWide language="bash" line-numbers="false" >}}
# FTP: Is anonymous login allowed?
nmap -p 21 --script ftp-anon 10.10.10.10

# HTTP: Look for known paths and files
nmap -p 80 --script http-enum 10.10.10.10

# SMB: List shares and users
nmap -p 445 --script smb-enum-shares,smb-enum-users 10.10.10.10

# SMB: Vulnerable to EternalBlue?
nmap -p 445 --script smb-vuln-ms17-010 10.10.10.10

# NFS: Show exported directories
nmap -p 111 --script nfs-showmount 10.10.10.10

# DNS: Try a zone transfer
nmap -p 53 --script dns-zone-transfer --script-args dns-zone-transfer.domain=example.htb 10.10.10.10
{{< /codeWide >}}

Instead of individual scripts, you can also run a whole category:

{{< codeWide language="bash" line-numbers="false" >}}
sudo nmap -sV --script vuln -p 80,445 10.10.10.10
{{< /codeWide >}}

This takes longer and also produces false positives, so treat the hits as hints, not as proof.

## Speed ⏱️

- `-T4`: Faster timing and a good value for CTFs. `-T5` can miss ports.
- `--min-rate <number>`: Minimum number of packets per second.
- `--max-retries <number>`: Limits the retries per port.
- `-n`: Disables DNS resolution.

If a result looks incomplete, it is worth running a second scan at a lower rate. Over a VPN in particular, packets get lost at high speed.

## Output 💾

- `-oN`, `-oX`, `-oG`: Saves as text, XML or grepable format.
- `-oA <name>`: Saves all three at once.
- `-v`: Shows open ports while the scan is still running.
- `--open`: Only shows open ports.
- `--reason`: Shows why Nmap classified a port the way it did.

Always save your scans. You will need them again for the write-up at the latest.

## When a Firewall Gets in the Way 🧱

You need this less often, but some challenges are built around it:

- `-sA`: The ACK scan shows which ports are filtered, but not which ones are open.
- `--source-port 53`: Sends from port 53, because badly configured firewalls sometimes let it through.
- `-f`: Fragments the packets.
- `-D RND:5`: Mixes five random source addresses into the scan as decoys.

## Cheat Sheet 📝

| Command | Purpose |
| --- | --- |
| `nmap -sn 192.168.56.0/24` | Find hosts on the network |
| `nmap -p- --min-rate 5000 <IP>` | Quickly scan all TCP ports |
| `nmap -sC -sV -p <ports> <IP>` | Services, versions and default scripts |
| `nmap -sU --top-ports 50 <IP>` | Most common UDP ports |
| `nmap -Pn <IP>` | Host does not respond to ping |
| `nmap -A <IP>` | OS, versions, scripts and traceroute |
| `nmap --script vuln -p <ports> <IP>` | Look for known vulnerabilities |
| `nmap -oA <name> <IP>` | Save the results |

Everything else can be found in `man nmap` and in the [official documentation](https://nmap.org/book/man.html).
Happy flag hunting! 🚩
