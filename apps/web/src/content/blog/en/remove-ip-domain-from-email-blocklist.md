---
title: 'IP or domain on a blocklist: check, fix, request removal'
description: 'Is your mail rejected because of a blocklist (DNSBL)? Read the bounce, find the cause, fix it, then request removal in the right order.'
summary: 'Asking for removal before finding the cause is pointless: the address goes back on the list, and later requests are harder. The method, how to read a result, and the lists where being present is normal.'
date: 2026-12-23
translationOf: 'sortir-liste-noire-ip-domaine-dnsbl'
category: messagerie
tags: ['DNSBL', 'Blocklist', 'Deliverability', 'Spamhaus', 'SMTP']
---

A contact no longer receives your messages, and the bounce mentions an IP address and the name of a list. Blocklists (DNSBL) record the IP addresses and domains seen sending spam, and many mail servers consult them before accepting a message.

The site's [blocklist checker](/en/tools/blocklist-checker/) queries thirteen lists, for an IP address or a domain.

## In short

- The **bounce message** names the list that matters. The others are secondary.
- **Fix the cause before requesting removal**, or the address will come back.
- Being on a **PBL**-type list is normal for an ordinary internet connection.
- At Spamhaus, removal is **free**: a paid offer is a scam.

## 1. Read the bounce

```text
550 5.7.1 Service unavailable; client host [203.0.113.25] blocked using bl.example.org
```

Two pieces of information are enough: **the blocked address** and **the list**. First check that the address is yours. With Microsoft 365, Google Workspace or shared hosting, it belongs to a server shared with other customers: the provider has to act, so send them the full bounce.

## 2. Check without being misled

A list is queried through DNS: reverse the address and append the name of the list.

```text
nslookup 25.113.0.203.bl.example.org
```

- An answer in `127.0.0.x`: the address is listed.
- “Non-existent domain”: it is not.
- An answer in `127.255.255.x` from Spamhaus: **this is not a listing** but a refusal to answer, for example because the query goes through a public resolver such as Google's or Cloudflare's.

That last case causes false alarms in tools that treat any answer as a listing. For Spamhaus, use [their own check page](https://check.spamhaus.org/).

## 3. Find the cause

| Situation                          | Where to look                                            |
| ---------------------------------- | -------------------------------------------------------- |
| Your own mail server               | abnormal queue, compromised account, open relay          |
| Company internet connection        | infected computer sending directly on port 25            |
| Website                            | unprotected contact form, compromised plugin             |
| Domain listed (not the IP address) | link to a compromised site, campaign to a purchased list |
| Recently assigned IP address       | mail sent by the previous holder of the address          |

For a company connection, blocking outbound port 25 for every computer except the mail server solves the problem and shows the culprit in the firewall logs.

## 4. Request removal

Once the cause is fixed, use the list's official page. Some rules at Spamhaus:

- **CSS and XBL**: online request. A CSS listing expires by itself, normally three days after the last spam detected.
- **SBL**: the request goes through the abuse team of your internet or hosting provider.
- **PBL**: this list covers ranges that should not send mail directly. Only request removal if you run a mail server on that address. Otherwise, send through your provider's SMTP relay.

Some small lists offer no manual removal, or sell an “express” one. Before paying, ask yourself whether any of your contacts uses that list: the bounce from step 1 has the answer.

## 5. Avoid coming back

1. Publish correct [SPF, DKIM and DMARC](/en/blog/spf-dkim-dmarc-explained/) records.
2. Give your server a reverse name (PTR) that matches its name.
3. Turn on multi-factor authentication for mail accounts: a compromised account is a classic cause.
4. Monitor your address for a few weeks after removal.

No list comes up and your messages still land in spam? The problem is elsewhere: follow the [full troubleshooting method](/en/blog/email-deliverability-troubleshooting-spam-bounces/).

## Sources

- [RFC 5782: how DNS lists work](https://www.rfc-editor.org/rfc/rfc5782)
- [Spamhaus: using the lists and return codes](https://check.spamhaus.org/faqs/dnsbl-usage/)
- [Spamhaus: CSS list](https://check.spamhaus.org/faqs/combined-spam-sources-css/)
- [Spamhaus: Policy Blocklist (PBL)](https://www.spamhaus.org/blocklists/policy-blocklist/)
