---
title: 'Infomaniak and IONOS: Two Hosting Providers Attacked in the Same Week, What to Do'
seoTitle: 'Infomaniak and IONOS Attacked: What to Do'
description: "Database backups downloaded at Infomaniak, unauthorized access to IONOS's cloud: the confirmed facts and what customers should do now."
summary: 'In early December 2026, two European hosting providers announced a security incident. On 4 December, Infomaniak detected the unauthorized download of database backups of customer websites. On 2 December, IONOS confirmed unauthorized access to its Public Cloud, including credentials and configuration data. What is confirmed, what is not, and what customers should do.'
date: 2026-12-06
updated: 2026-12-25
translationOf: 'cyberattaques-hebergeurs-infomaniak-ionos-decembre-2026'
category: actualites
tags: ['Infomaniak', 'IONOS', 'Hosting', 'Data breach', 'GDPR']
---

_Written on 6 December 2026, from Infomaniak's status page, the specialist press and IONOS's statements as reported by the German press. Sources at the end._

## Update of 25 December 2026

- **Infomaniak** declared the incident closed on 9 December. It affected "a few hundred customer accounts", and websites were never interrupted. The provider advises affected customers to replace the keys and credentials stored in the databases, to ask their site's users to change their password, and to check their notification duties (GDPR or the Swiss data protection act).
- **IONOS** published a statement on 3 December. The unauthorized access, detected in the second half of November, reached **credentials and configuration data** in parts of the platform and, for some customers, their own systems; those customers were told directly. IONOS is still working out whether customer data was read or copied, and sees no sign of encryption, deletion or sabotage. It has filed a criminal complaint. Its status page asks customers to renew the pre-shared keys of VPN gateways before restoring tunnels.

The rest of the article describes what was known on 6 December.

## 1. Infomaniak: database backups downloaded

### What is confirmed (by Infomaniak)

Infomaniak, a Swiss hosting provider, posted a message titled "Security incident on database backups" on its status page on 5 December:

- **On 4 December 2026**, its security systems detected "an unauthorized download of part of the backup copies of customer websites' databases".
- **Scale**: "less than 0.2% of all our customers are potentially affected". The number of customers, sites or databases is not given.
- **Measures**: access blocked, affected security keys replaced, backup protection strengthened; "the flaw behind this download has been identified and fixed". External specialists are involved in the analysis.
- **Customer notice**: affected customers received an email on the evening of 4 December listing the databases involved. According to Infomaniak, **a customer who did not receive this message is not affected**.
- **Services** were not interrupted.

### What is not known

- **Who** downloaded the copies, and **since when** access was possible.
- **The nature of the flaw**.
- **What the databases contained**: this depends on each site. For a WordPress site or an online shop, a database typically holds user accounts (email addresses, password hashes), orders, messages received through forms, and sometimes API keys or SMTP passwords saved by plugins.

### What to do if you received the email

The stolen data is not Infomaniak's, it is **your visitors' and customers' data**. Under the GDPR, **you** are usually the data controller.

1. **List the databases named** in the email and, for each, what it holds: accounts, orders, forms, any health or payment data. That determines how serious it is.
2. **Notify your data protection authority if needed** (the CNIL in France): a personal data breach must be notified within **72 hours** of becoming aware of it, unless it poses no risk to people. An incomplete notification can be completed later. When in doubt, notify. If the risk is high (weak passwords, sensitive data), **also inform the people concerned**.
3. **Change the secrets stored in the database**: API keys, SMTP passwords, third-party tokens saved by plugins. Most of the time they are in plain text.
4. **Have the site's administrator passwords changed**, and enable two-factor authentication if the software supports it. Visitors' passwords are normally stored as hashes; a forced reset is justified if the algorithm is old (MD5, unsalted SHA-1).
5. **Change the database user's password**: not strictly necessary (it is not part of a database's backup), but it costs nothing.
6. **Warn your customers about phishing**: with their email addresses and order history, a scammer can write very convincing messages in your shop's name.
7. **Keep a record**: Infomaniak's email, the decisions taken and their dates. GDPR requires you to document every breach, even when it is not notified.

If you did not receive the email, check your spam folder and the contact address on your account before concluding you are not affected.

## 2. IONOS: unauthorized access to the Public Cloud

### What is confirmed (by IONOS)

- **On 2 December 2026**, IONOS confirmed to the German site Golem that its security systems had identified **unauthorized access to its Public Cloud**.
- IONOS says it **restricted some services as a precaution**, informed affected customers and is working with the competent authorities. The forensic investigation is ongoing.
- IONOS has **not commented on the method**. Whether any **customer data was stolen** is still being investigated.
- **Disruptions** began in late November: VPN and NAT gateways, load balancers, the Kubernetes control plane, the cloud panel. As of 3 December, the **Paris (FR/PAR)** region was still shown as degraded (managed Kubernetes and resource provisioning), with compute, storage and networking shown as operational.

### What the press reports, unconfirmed

According to German media (Wirtschaft TV, Golem, Heise), administrator credentials were stolen in late October and the intrusion discovered in late November; the attackers allegedly reached identity management and obtained **VPN pre-shared keys**. IONOS has not confirmed this. No theft of customer data is confirmed so far.

### What to do if you use the IONOS Public Cloud

1. **Read IONOS's messages** in your customer account and follow its status page.
2. **Change the pre-shared keys** of your VPN gateways. The theft of these keys is unconfirmed, but IONOS itself asks customers to renew them, and a stolen VPN key opens access to the private network.
3. **Renew access credentials** for the cloud API and panel (tokens, keys, service accounts), and check that they are protected by two-factor authentication.
4. **Check the logs**: unusual panel logins, machines or firewall rules created for no reason, unexpected Kubernetes access.
5. **Do not rely only on the provider's encryption** for sensitive data: encrypting disks and backups with keys you hold limits what access to the infrastructure can read.

## What these two incidents are a reminder of

- **A backup is a full copy of the data**: it deserves the same protection as production, often more, because it is less watched. If your plan allows it, encrypt the backups you export yourself.
- **Only store in the database what needs to be there**: an SMTP password or an API key saved in plain text by a plugin leaves with the database.
- **Know who to call and what to do** before the incident: who decides to notify the authority, who warns customers, where the list of secrets to change is.
- **Depending on a single provider** is a risk like any other. The same reflexes apply to an outage: see [the Microsoft 365 outage of 12 November](/en/blog/microsoft-365-outlook-outage-12-november-2026/).

To check that an email "from your hosting provider" really comes from it, the [email header analyzer](/en/tools/email-headers/) shows where it was actually sent from.

## Key takeaways

- Infomaniak: database backups of under 0.2% of customers potentially downloaded; only customers who received the 4 December email are affected. It is their personal data: the question of notifying the authority (72 hours) is theirs to answer.
- IONOS: unauthorized access to credentials and configuration data confirmed, method and data theft unconfirmed; change VPN keys and credentials.

## Sources

- [Infomaniak, status page, 5 December 2026: security incident on database backups (in French)](https://infomaniakstatus.com/fr/l1jPWM4PEW)
- [IONOS, statement of 3 December 2026 (in German)](https://www.ionos.de/newsroom/news/angriff-durch-cyberkriminelle-bei-ionos-schutzmassnahmen-fuer-kunden-eingeleitet/)
- [IONOS Cloud, status page](https://status.ionos.cloud/)
- [Fuites Infos, 5 December 2026: data leak in hosted sites' backups (in French)](https://fuitesinfos.fr/article/2026-12-04-infomaniak)
- [DPO Partage, 5 December 2026: databases potentially downloaded, customer checks (in French)](https://www.dpo-partage.fr/infomaniak-sauvegardes-bases-de-donnees-telechargees-clients-hebergement-web/)
- [Cyberattaque.org, 3 December 2026: IONOS hit by a cyberattack, its French infrastructure disrupted (in French)](https://www.cyberattaque.org/ionos-victime-dune-cyberattaque-ses-infrastructures-francaises-perturbees/)
- [LeMagIT, Cyberhebdo of 4 December 2026 (in French)](https://www.lemagit.fr/actualites/366655735/Cyberhebdo-du-4-decembre-2026-de-mal-en-pis)
- [CNIL: notifying a personal data breach (in French)](https://www.cnil.fr/fr/notifier-une-violation-de-donnees-personnelles)
