---
title: 'SPF: fixing “too many DNS lookups” (the limit of 10)'
description: 'An SPF record over 10 DNS lookups returns permerror and protects nothing. What counts, how to count, and how to trim it without breaking your mail.'
summary: 'Every sending service added to your SPF record costs DNS lookups, and the standard allows ten. Beyond that, the whole record is in error, even for the servers it lists. Here is what counts, and in which order to trim.'
date: 2026-12-23
translationOf: 'spf-trop-de-recherches-dns-limite-10'
category: messagerie
tags: ['SPF', 'DMARC', 'DNS', 'Deliverability', 'RFC 7208']
---

Mail, newsletter, invoicing, support: every service asks you to add an `include:` to the domain's SPF record. One day a report or a header shows `spf=permerror`, often with “too many DNS lookups”. Nothing changed on your side that day? That is possible: a provider may have added a lookup to its own record.

The site's [SPF and DMARC generator](/en/tools/spf-dmarc-generator/) counts these lookups, including those hidden inside each `include:`.

## In short

- An SPF record is allowed **10 DNS lookups**, nested records included.
- Beyond that, the result is `permerror`: SPF **no longer validates any mail**, even legitimate.
- `ip4`, `ip6` and `all` are free. `include`, `a`, `mx`, `ptr`, `exists` and `redirect` cost one lookup each.
- Start by **removing the services you no longer use**.

## What counts towards the ten

| Term              | Lookups                                  |
| ----------------- | ---------------------------------------- |
| `include:domain`  | 1, plus all those of the included record |
| `redirect=domain` | 1, plus all those of the target record   |
| `a`, `mx`         | 1 each                                   |
| `exists:`         | 1                                        |
| `ptr`             | 1, and the standard advises against it   |
| `ip4:`, `ip6:`    | 0                                        |
| `~all`, `-all`    | 0                                        |

The rule comes from [RFC 7208, section 4.6.4](https://www.rfc-editor.org/rfc/rfc7208#section-4.6.4). It sets two other limits that surprise people more often:

- an `mx` must not lead to more than ten mail servers;
- the standard recommends tolerating only **two lookups with no answer**: beyond that, the result is also `permerror`.

Finally, an `include:` pointing to a domain that has no SPF record, or no longer has one, puts the whole record in error by itself. One former provider going away is enough.

## Counting by hand

```text
nslookup -type=TXT example.com
```

Find the `v=spf1` line, then repeat for each domain after `include:`, and for the ones they mention in turn. This cascade is what makes the exercise tedious: three visible `include:` terms can hide six more.

## Trimming, in this order

1. **Remove abandoned services.** The old newsletter tool or the mail platform from before a migration often stay for years. Check in the DMARC reports that they no longer send anything.
2. **Remove duplicates.** `mx` is useless if your receiving servers do not send mail, which is the usual case with Microsoft 365 and Google Workspace, already covered by their `include:`.
3. **Replace `a` and `mx` with `ip4:`** for a server of yours with a fixed address.
4. **Give bulk mail a subdomain.** A newsletter sent from `news.example.com` has its own SPF record, hence its own ten lookups. It also keeps the reputations separate.

### What about “flattening” SPF?

Flattening replaces each `include:` with the current list of IP addresses. The counter drops to zero, but large providers change those addresses without notice. Without automatic updates, legitimate mail eventually fails. Keep it for cases where the four steps above were not enough.

## Other errors that give permerror

- **Two `v=spf1` records** on the same name. There must be only one: merge them.
- **A typo** in a mechanism (`ipv4:` instead of `ip4:`).
- **A badly split string.** A TXT record over 255 characters is split into several strings, joined **without a space**. If one is missing at the junction, two terms merge.

## After the fix

Wait for the TTL to expire, then send a message to an external mailbox and [read its headers](/en/blog/read-email-headers-received-spf-dkim-dmarc/): `spf=pass` should appear. If DMARC is in place, DKIM may have kept your mail flowing while SPF was broken. That is a good reason to set up both: see [SPF, DKIM and DMARC](/en/blog/spf-dkim-dmarc-explained/).

Take the opportunity to review your DMARC record. [RFC 9989](https://www.rfc-editor.org/rfc/rfc9989), published in May 2026, removed the `pct` tag, which applied the policy to a percentage of messages. An old record stays readable, but do not rely on that tag for a gradual rollout any more.

## Sources

- [RFC 7208: SPF, DNS lookup limits](https://www.rfc-editor.org/rfc/rfc7208#section-4.6.4)
- [RFC 9989: DMARC](https://www.rfc-editor.org/rfc/rfc9989)
