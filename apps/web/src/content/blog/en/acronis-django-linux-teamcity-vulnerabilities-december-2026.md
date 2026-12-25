---
title: 'Acronis, Django, Linux Kernel, TeamCity: the Vulnerabilities of the Week of 30 November 2026'
seoTitle: 'Acronis, Django, Linux IPv6 Flaws: What to Do'
description: 'Exploited Acronis flaw (cPanel, Plesk), Django fixes of 2 December, Linux firewall bypass via IPv6, TeamCity: who is affected and what to do.'
summary: "Four things to handle this week if you run servers. A flaw in Acronis's backup extension for cPanel and Plesk is being exploited and has been in CISA's catalog since 3 December. On 2 December, Django fixed seven flaws, two of them serious. A Linux kernel flaw lets IPv6 fragments slip past a firewall. And TeamCity fixes a build agent impersonation, which is being exploited too."
date: 2026-12-06
updated: 2026-12-25
translationOf: 'failles-acronis-django-linux-teamcity-decembre-2026'
category: actualites
tags: ['Acronis', 'Django', 'Linux', 'TeamCity', 'Patches']
---

_Written on 6 December 2026, from the Django and Red Hat advisories, CISA's catalog and the specialist press. The Acronis and JetBrains advisories could not be read directly: their details come from the press and are flagged as such. Sources at the end._

## Where to start

| Priority | Product                                 | Why                                |
| -------- | --------------------------------------- | ---------------------------------- |
| 1        | Acronis Backup extension for cPanel/WHM | Exploited, in CISA's KEV catalog   |
| 1        | Internet-facing TeamCity On-Premises    | Exploited, in CISA's KEV catalog   |
| 2        | Django (sites with GeoDjango, PostGIS)  | Serious, public exploit code       |
| 3        | Linux kernel (firewalls filtering IPv6) | Critical, no reported exploitation |

## 1. Acronis: the backup extension for cPanel and Plesk, exploited

### What is confirmed

- **The flaw**: CVE-2026-87887, an authorization flaw in the **Acronis Backup extension for cPanel/WHM** and for **Plesk** (Linux), which lets an unauthenticated attacker access sensitive information.
- **Exploitation**: CISA added it on **3 December 2026** to its Known Exploited Vulnerabilities (KEV) catalog. According to the press, Acronis confirms targeted attacks on cPanel/WHM installations.

### Versions (according to the press; the Acronis advisory could not be read)

- cPanel/WHM: versions before **1.9.3.1031**, and version **1.9.4**. Acronis advises 1.9.4 users to **roll back to 1.9.3.1031** until a fix for that version is out.
- Plesk: versions before **1.8.12.659**.

### What to do

1. **Update the extension** (or roll back to 1.9.3.1031 if you are on 1.9.4).
2. **Look for traces**: the update does not undo an earlier compromise. Check backup plans (unexplained changes, unknown destinations) and commands run before or after backups, then the server logs.
3. If you are a customer of a hosting provider that runs cPanel or Plesk, there is nothing for you to do: updating is the provider's job.

## 2. Django: seven flaws fixed on 2 December

### What is confirmed

On 2 December 2026, the Django project released **6.1.4, 6.0.11 and 5.2.20**, fixing seven flaws. The two most serious ("high" under Django's policy):

- **CVE-2026-124827**: a value assigned to a `RasterField` (GeoDjango) can make GDAL **write a file to a location chosen by the attacker**, which, depending on the raster driver, can allow **remote code execution**. The field was editable by default in the admin and in `ModelForm`s. Only projects using `RasterField`, and therefore **PostGIS**, are affected; geometry fields are not. Exploit code was published on 2 and 3 December; no exploitation was reported as of 4 December.
- **CVE-2026-132092**: **SQL injection** in the `range` and `in` lookups.

The other five are moderate or low: XSS in the `truncatechars_html` filter, cache poisoning, information leaks in admin changelists, a memory overflow in `OGRGeometry.wkb`.

### What to do

1. **Update** within your branch: `pip install --upgrade "django>=5.2.20,<5.3"` (or the equivalent for 6.0 and 6.1), then run your tests.
2. If you cannot update right away and you use `RasterField`, **make the field non-editable** (`editable=False`): that is what the fix does.
3. Branches older than 5.2 are no longer maintained: they do not get these fixes.

## 3. Linux kernel: bypassing a firewall with IPv6 fragments

### What is confirmed

- **The flaw**: CVE-2026-139281, rated **9.1 out of 10** (CVSS 3.1) by Red Hat. In Netfilter's connection tracking (`nf_conntrack`), IPv6 fragment reassembly can **misclassify traffic and let it bypass the rules of a stateful firewall**. According to the press, the defect dates back to 2006.
- **Fixes**: the stable kernel branches are fixed; on 3 December Red Hat released a critical update (RHSA-2026:107921, for RHEL 6 Extended Life Cycle Support). **A reboot is required.**
- **No exploitation** has been reported.

### Are you affected?

Mainly if a Linux server or router **filters IPv6 traffic from the Internet** with `iptables` or `nftables` in stateful mode (`ct state` or `-m state` rules). A machine that exposes no service is far less exposed.

### What to do

1. **Install your distribution's fixed kernel** as soon as it is out, then **reboot**: `uname -r` should then show the new version.
2. **Meanwhile**, Red Hat suggests disabling IPv6, which cuts all IPv6 connectivity: only for machines that do not need it. Another option: filter inbound IPv6 upstream (perimeter or provider firewall).

The [Linux and Proxmox](/en/cheatsheets/linux-proxmox-commands/) cheatsheet gathers the commands to check the kernel and services after a reboot.

## 4. TeamCity: build agent impersonation

The details below come from the specialist press; the JetBrains advisory could not be read.

- **The flaw**: CVE-2026-136858, rated 9.1, lets an unauthenticated remote attacker **impersonate a build agent** of TeamCity On-Premises. TeamCity Cloud is not affected. **It is being exploited**: watchTowr saw attacks the day after disclosure, and CISA added it to its catalog on 10 December (updated 25 December 2026). An Internet-facing TeamCity therefore moves to the top of the list, alongside Acronis.
- **Fix**: versions **2026.1.7, 2026.2.3 or 2026.3**. JetBrains also offers a security plugin for servers that cannot be restarted right away.
- **What to do**: update; do not expose TeamCity or its agent endpoints to the Internet; on a server that was exposed, check agent registrations and rotate tokens, keys and signing certificates. A compromised build server can inject code into everything it produces.

## Key takeaways

- Acronis for cPanel/Plesk: exploited; update and look for traces.
- Django: move to 6.1.4, 6.0.11 or 5.2.20; urgent if you use `RasterField`.
- Linux: fixed kernel and reboot, especially for firewalls that filter IPv6.
- TeamCity: exploited too; update, do not expose it and look for traces.

## Sources

- [Django, 2 December 2026: security releases 6.1.4, 6.0.11 and 5.2.20](https://www.djangoproject.com/weblog/2026/dec/02/security-releases/)
- [Red Hat: CVE-2026-139281](https://access.redhat.com/security/cve/cve-2026-139281)
- [Red Hat, 3 December 2026: RHSA-2026:107921](https://access.redhat.com/errata/RHSA-2026:107921)
- [CISA: Known Exploited Vulnerabilities catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog)
- [Cyberattaque.org, 5 December 2026: Acronis warns of an exploited flaw (in French)](https://www.cyberattaque.org/acronis-faille-cve-2026-87887/)
- [L'Informatique, 4 December 2026: a 21-year-old Linux flaw bypasses firewalls via IPv6 (in French)](https://www.linformatique.org/faille-noyau-linux-ipv6-pare-feu-cve-2026-139281/)
- [BleepingComputer, 4 December 2026: TeamCity flaw exploited](https://bleepingcomputer.com/news/security/critical-jetbrains-teamcity-flaw-exploited-to-hijack-build-agents)
- [L'Informatique, 4 December 2026: critical flaw in JetBrains TeamCity (in French)](https://www.linformatique.org/faille-jetbrains-teamcity-cve-2026-136858/)
