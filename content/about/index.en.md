---
title: "About Me"
date: 2019-06-17T23:53:00+01:00
draft: false
hideLastModified: true
showInMenu: true
---

Hello, I'm Sebastian – a computer scientist with a Master's degree in Computer Science
and a vocational qualification as an IT specialist for system integration (Fachinformatiker für Systemintegration).
My main interests are IT security and forensics, Linux administration, and cloud and DevOps.

### Master's Degree

I completed my Master's degree at the [Brandenburg University of Applied Sciences](https://www.th-brandenburg.de/startseite/), where I had also earned my Bachelor's degree.
My specialization was **Security and Forensics**.

##### Projects

- **EventTom – full-stack web application** (1st semester): [EventTom](https://github.com/53845714nF/EventTom) is a web application for managing and selling event tickets.
  It was developed in the course "Software Architecture and Quality Assurance" using **FastAPI** and **Vue**.
- **Automated deployment of EventTom** (1st semester): In the course "Cloud Computing – Development and Operations", the deployment of EventTom to **AWS** was automated with **Terraform** and **GitHub Actions**.
- **Malware clustering** (2nd and 3rd semester): Investigation of a method for grouping malware into families.
  The opcodes of the samples were converted into vectors using an embedding language model and stored in the vector database **Weaviate**, which served as the basis for forming clusters. ([Malwareuniverse](https://www.malwareuniverse.org/))
- **Voice bot** (2nd semester): Development of a bot using the **Microsoft Bot Framework** that responds to speech and text input, hosted on **Azure**.

##### IT and Media Forensics

In the IT and Media Forensics course, I learned forensic investigation methods.
The focus was on network analysis with **Wireshark** and on disk and memory analysis with **Autopsy** and **Volatility**.
The course concluded with an introduction to **reverse engineering**.

##### Media Security

In the Media Security course, I studied techniques for analyzing and protecting digital media:
detecting steganography in images, embedding and detecting digital watermarks,
and using perceptual hashing to robustly identify image content.
The course also covered the fundamentals of biometrics, in particular authentication based on physiological characteristics.

##### Cryptography and Network Security

This course deepened my knowledge of classical and modern cryptography – including block and stream ciphers, secure random number generation, and public-key cryptography.
It also covered key exchange and digital signatures, and how they ensure confidentiality, integrity, and authenticity in networks.
The course concluded with an introduction to quantum cryptography and post-quantum methods.
As part of the course, I gave a technical talk on command-and-control (C2) frameworks, focusing on their communication structures and evasion techniques. ([Slides, German](data/C2-Frameworks.pdf))

##### Research

Co-author of the paper ["Attributierung von Stego-Malware Vorfällen mittels Open Source Intelligence"](https://doi.org/10.18420/sicherheit2026_11) (attribution of stego-malware incidents using open-source intelligence, in German).

### Bachelor's Degree

I completed my Bachelor's degree at the [Brandenburg University of Applied Sciences](https://www.th-brandenburg.de/startseite/).
There I built a solid foundation in the core areas of computer science, including logic, algorithms and data structures, databases, and programming –
primarily in **Java**, **JavaScript**, **C**, and **ARM assembly**.

##### Projects

- **Password security** (1st semester): Group [presentation](https://passwortunsicherheit.hackwiki.de/) on password security.
- **Kanban Board web app** (2nd semester): [Kanban Board web application](https://github.com/53845714nF/OSWC-Semesteraufgabe) implemented as a CGI script together with a fellow student.
- **Reverse engineering** (3rd semester): Team analysis of the [communication protocol of a KVM switch](https://github.com/53845714nF/Reverse_Engineering_KVM_Switch).
- **Format string attacks** (3rd semester): [Talk](https://fsv.hackwiki.de) on format string attacks in the course "Security Fundamentals".
- **Image management in the cloud** (3rd semester): [Web app for image management](https://github.com/53845714nF/dockerize_bottletube) on **AWS** with **Python**, **Boto3**, and **Bottle** in the course "Cloud Computing".
- **Infrastructure as code** (3rd semester): Automated my [course assignments](https://github.com/53845714nF/Cloud_computing_basics) in "Cloud Computing" with **Terraform**.
- **Quiz web app** (4th semester): [Quiz app](https://github.com/53845714nF/TypeQuiz) built with **TypeScript**, **React**, and **Material UI**, tested with **Jest**.
- **2D space shooter** (4th semester): [Game](https://github.com/53845714nF/excellent_space_shooter) written in **Python** with the **Pygame** library.
- **Beer database** (4th semester): [Web application](https://github.com/53845714nF/Best_Beers) built with **Python** and **Django**.
- **Image search engine** (4th semester): Group project using the vector database **Weaviate** and **Flask**.
- **Web shop** (5th semester): Fictional web shop built with **Spring** and **React** as a group project.
- **2D puzzle game** (5th semester): Top-down puzzle game made with the **Godot Engine** together with a fellow student.
- **Solar panel optimization** (5th semester): Group project – a web application for making the best use of solar panels, built with **Flask**, **Go**, **Keycloak**, **PVGIS**, and **Next.js**.

Many of these projects used **Docker** and **GitHub Actions** for automation.

##### Network Security

In my fifth semester, I took the elective Network Security, which dealt in depth with network attacks and how to defend against them.
Topics included MAC flooding, MAC spoofing, ARP spoofing, DHCP starvation, DNS spoofing, and attacks on Wi-Fi networks.
On the defensive side, I set up a **RADIUS** server, configured **firewalls**, and centralized logs with **Loki**.
I also gained hands-on experience with the intrusion detection system **Snort** and the SIEM **Wazuh**.

##### Internship

I completed my internship at [KDAB](https://www.kdab.com/), a consultancy specializing in **C++** and **Qt** development.
There I contributed to the GUI testing framework [Spix](https://github.com/53845714nF/spix) and deepened my knowledge of software testing.

##### Bachelor's Thesis

In my Bachelor's thesis, I compared static vulnerability scanners for OCI container images.
The test subject was a [web application](https://github.com/53845714nF/MarketMinder) I developed myself, with a **Flask** backend (flask-restful, flask-sqlalchemy, flask-migrate)
and a **React** frontend in **TypeScript** (Material UI, react-query).
The scanners compared were Trivy, Clair, Grype, Snyk, ThreatMapper, Veinmind-tools, OpenSCAP, Dagda, Docker Scout, and Vesta.
The results were evaluated with **Python** and **Matplotlib** ([evaluation code](https://github.com/53845714nF/analysis_market_minder)).
The thesis is published at [doi.org/10.25933/opus4-3202](https://doi.org/10.25933/opus4-3202).

### Vocational Training

I completed my training as an IT specialist for system integration at the [Max Planck Institute for Gravitational Physics](https://www.aei.mpg.de/), specializing in Linux system administration.

In my very first week, I rebuilt an [Arduino project](https://github.com/marcofischer/arduino-zabbix-agent) that measures the server room temperature and reports it to the monitoring system **Zabbix**.
I later presented the project in a poster session at the DV-Treffen, the internal IT conference of the Max Planck Institutes.

In my first year, I worked on an apprentice project on high availability:
**HAProxy** served as a load balancer distributing requests across several **Apache** web servers, and the **MySQL** database was made highly available with **Corosync** and **Pacemaker**.
I also compared network storage via **NFS**, **iSCSI**, and **Fibre Channel**, and worked with the file systems **ZFS**, **Btrfs**, and **Bcachefs**.

In my second year, I gave my first lightning talk on **Bcachefs** to an audience of more than 100 at the DV-Treffen in Göttingen, which led to my first [podcast interview](https://www.radiotux.de/index.php?/archives/2019/09.html) with RadioTux (in German).
I also attended training courses on **Graylog** (centralized log management) and **Bareos** (open-source backup).
Alongside system administration, I gained insight into web development with **PHP** and **Symfony**; vocational school added **SQL** and **Java**.

My regular responsibilities included network management (**VLAN**, **LAG**), **LDAP** and **DNS** administration, and automating recurring tasks with **Bash** and **Python**.

Towards the end of my second year, I taught myself **SaltStack** to manage configurations centrally.
I versioned the Salt states with **Git** and built a CI pipeline in **GitLab** that tested them automatically and applied them to a test environment – which was also my first hands-on experience with **Docker**.

In my third year, I introduced the vulnerability management tool **Greenbone** and used **Jira** for project management.

My final project covered the migration from **VMware** to **Proxmox VE**.

### School

My interest in computer science started early: in computer science classes at school, I developed my first GUI applications with **Delphi**.
In a web development elective, I also built the [website of a fictional web agency](https://think.hackwiki.de/) using **HTML**, **CSS**, and **JavaScript**.

### Personal Projects

- [packer-proxmox-debian](https://github.com/53845714nF/packer-proxmox-debian) – a Packer configuration that builds a Debian template for Proxmox.
- [hasura-jwt](https://github.com/53845714nF/hasura-jwt) – a service that issues JWTs for Hasura.
- [Dinofind](https://github.com/53845714nF/dinofind) – a reverse image search engine.
- [vuln2pve](https://github.com/53845714nF/vuln2pve) – a script that imports VMs from VulnHub into Proxmox.
- [time2boot](https://github.com/53845714nF/time2boot) – an Arduino project that boots a computer at a scheduled time.
- [steganoai](https://steganoai.hackwiki.de/) – a website for detecting steganography in text generated by ChatGPT.

### Beyond Work

- 📣 Volunteer press officer of the [Brandenburg Linux User Group](https://www.bralug.de/) 🐧
- 🧪 I've been running my own Proxmox-based homelab for more than six years.
- 👯 You can occasionally find me at the [Chaostreff Potsdam](https://www.ccc-p.org/) 🚀
- 🏋️‍♂️ I go to the gym regularly.
- 🏊‍♂️ And I love swimming.
- 📝 I write on this blog whenever I find the time.
- 🧩 I enjoy CTFs and would like to play them more often.
