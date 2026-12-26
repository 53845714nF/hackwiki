---
title: "NetExec 🕸️"
date: 2026-12-26T15:17:41+01:00
draft: false
hideLastModified: true
summaryImage: "img/netexec.jpg"
keepImageRatio: true
summary: "One tool for many protocols. How to use NetExec in CTFs for SMB, FTP, and more."
showInMenu: false
tags: ["Hacking", "CTF", "Network"]
---

I first stumbled upon [NetExec](https://www.netexec.wiki/) in a CTF, on a simple FTP server.
The tool can do a lot more than that, though, and I can easily imagine using it more often in the future.
So here is a short overview.

NetExec (command `nxc`) is the actively maintained successor to CrackMapExec.
The idea: a single tool to **enumerate** network services across many protocols and to **authenticate** with credentials.

{{< notificationBlue >}}
Disclaimer upfront: NetExec is a tool for legal penetration testing and CTFs. Only use it on systems that you own or have permission to test.
{{< /notificationBlue >}}

## Basic Structure 🧩

Every call follows the same pattern:

{{< codeWide language="bash" line-numbers="false" >}}
nxc <protocol> <target> -u <user> -p <password> [options]
{{< /codeWide >}}

As a protocol, NetExec supports `smb`, `ftp`, `ssh`, `winrm`, `ldap`, `mssql`, `rdp`, and `nfs`, among others.
Which options a protocol knows is shown by, for example, `nxc smb --help`.

## SMB: the Classic 🪟

In CTFs, SMB on port 445 is the most common. Even without credentials you get useful info:

{{< codeWide language="bash" line-numbers="false" >}}
nxc smb 10.10.10.10
{{< /codeWide >}}

NetExec then shows the hostname, domain, operating system, and whether SMB signing is enforced.

Servers often allow anonymous access (null session or guest). With that you can already list the shares:

{{< codeWide language="bash" line-numbers="false" >}}
# Null session
nxc smb 10.10.10.10 -u '' -p '' --shares

# Guest account
nxc smb 10.10.10.10 -u guest -p '' --shares
{{< /codeWide >}}

With valid credentials you can enumerate much more:

{{< codeWide language="bash" line-numbers="false" >}}
nxc smb 10.10.10.10 -u bob -p 'Password1' --shares --users --groups
{{< /codeWide >}}

If the user is a local administrator, NetExec marks it with a `(Pwn3d!)`. You can then, for example, run commands or dump hashes:

{{< codeWide language="bash" line-numbers="false" >}}
# Run a command
nxc smb 10.10.10.10 -u admin -p 'Password1' -x whoami

# Dump local hashes from the SAM
nxc smb 10.10.10.10 -u admin -p 'Password1' --sam
{{< /codeWide >}}

## Checking Credentials 🔑

If you have a list of users and passwords, NetExec tries them against the service (password spraying):

{{< codeWide language="bash" line-numbers="false" >}}
nxc smb 10.10.10.10 -u users.txt -p passwords.txt --continue-on-success
{{< /codeWide >}}

- `--continue-on-success` keeps going even after a hit has been found.
- Successful logins are marked green (`[+]`), failed ones red (`[-]`).

Instead of a password, you can also pass an NTLM hash (pass-the-hash):

{{< codeWide language="bash" line-numbers="false" >}}
nxc smb 10.10.10.10 -u admin -H <ntlm-hash>
{{< /codeWide >}}

## Other Protocols 🔌

The big advantage is that the same pattern works for many services.
My own entry point, as mentioned, was FTP:

{{< codeWide language="bash" line-numbers="false" >}}
# Check FTP login and list the contents
nxc ftp 10.10.10.10 -u anonymous -p '' --ls

# Test SSH credentials
nxc ssh 10.10.10.10 -u bob -p 'Password1'

# WinRM for a shell on Windows
nxc winrm 10.10.10.10 -u admin -p 'Password1' -x whoami
{{< /codeWide >}}

For FTP and SSH in particular, this is handy for quickly checking found credentials against several hosts.

## Cheat Sheet 📝

| Command | Purpose |
| --- | --- |
| `nxc smb <IP>` | Host info without login |
| `nxc smb <IP> -u '' -p '' --shares` | Null session, list shares |
| `nxc smb <IP> -u u -p p --users` | List users |
| `nxc smb <IP> -u u -p p -x whoami` | Run a command |
| `nxc smb <IP> -u u -p p --sam` | Dump local hashes |
| `nxc smb <IP> -u u -H <hash>` | Pass-the-hash |
| `nxc ftp <IP> -u u -p p --ls` | FTP login and contents |

## Conclusion

NetExec is one of those tools that make you wonder how you ever managed without it.
For quick enumeration and checking credentials across many protocols, it is worth its weight in gold in CTFs.
All the details are in the excellent [official wiki](https://www.netexec.wiki/). 🚩
