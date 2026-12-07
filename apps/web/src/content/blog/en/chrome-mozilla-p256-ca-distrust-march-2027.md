---
title: 'End of P-256: Chrome Will Block P-256 Certificate Chains on 15 March 2027'
seoTitle: 'End of P-256: Chrome Blocks These Chains in 2027'
description: 'From 15 March 2027, Chrome will reject certificates issued by a P-256 authority; Firefox is moving away too. Who is affected and how to check.'
summary: 'On 3 December 2026, Google announced that Chrome will stop trusting ECDSA P-256 certificate authorities on 15 March 2027. About a quarter of current certificates depend on such an authority. Mozilla is moving away from P-256 too, with no date yet. What changes, what does not, and how to check your sites.'
date: 2026-12-07
translationOf: 'fin-autorites-p256-chrome-mozilla-mars-2027'
severity: warning
category: securite
tags: ['TLS', 'Certificates', 'Chrome', 'Firefox', 'Post-quantum']
---

_Written on 7 December 2026, from the announcements by Google, the Chrome Root Program, Mozilla, Let's Encrypt, Google Trust Services and the US agencies. Sources at the end._

In one week, the **P-256** elliptic curve (also known as secp256r1 or prime256v1), one of the most widely used on the Web, went from default choice to algorithm to phase out. Chrome has set a date: **15 March 2027**. But beware the shortcut "end of P-256 certificates": what Chrome will block are **certificate authorities** with a P-256 key, not (yet) your site's own key.

To find out in a minute whether a site is affected: the [P-256 checker](/en/tools/p256-checker/) reads the certificate chain it sends and flags any P-256 authority.

## What happened

- **2 December 2026**: the NSA urges national security system owners to "immediately" accelerate their move to post-quantum cryptography. It refers to AI-assisted discoveries, disclosed privately to the US government, that affect "some cryptographic systems currently in use". The same day, a joint statement by ONCD, NSA and CISA says these advances do not present "an immediate and widespread threat". **No algorithm is publicly named.**
- **3 December 2026**: Google announces that Chrome will stop trusting P-256 authorities. Mozilla publishes its transition plan the same day. Let's Encrypt and Google Trust Services set out their choices.

No announcement reports a public practical attack on P-256. Chrome does not mention the NSA advisory; Mozilla does, and speaks of a substantial advance in classical cryptanalysis of at least one widely deployed public-key system, without knowing its exact nature.

## Chrome's rule

According to the Chrome Root Program's message:

- from **15 March 2027 at 00:00 UTC**, in **Chrome 164 and later**;
- Chrome will block TLS certificates that chain to a root in its store (the Chrome Root Store) **if any authority certificate in the chain has an ECDSA P-256 key**: root, intermediate or cross-certificate;
- whatever the certificate's issue or expiry date: **no grace period**;
- users will see a **full-page warning**, as for an invalid certificate.

Google's figures as of 2 December: about **330 intermediate authorities and 3 roots**, run by 8 organisations, or roughly **25% of the unexpired TLS certificates** Chrome trusts. More than 99% of those certificates were going to expire before the deadline anyway: the real issue is **renewals**. Google says so explicitly: a 90-day certificate issued by a P-256 authority from **15 December 2026** will still be valid on 15 March and will stop working in Chrome before it expires.

Google also warns that the date **could be brought forward**, and that other algorithms, including site certificate keys, could be restricted at shorter notice. Authorities are asked to stop issuing from P-256 authorities now and to move to **P-384 or RSA of at least 3,072 bits** (compliant with the CNSA 1.0 suite).

## What is not affected (for now)

| Situation                                                  | Blocked on 15 March 2027?           |
| ---------------------------------------------------------- | ----------------------------------- |
| P-256 site certificate, issued by a P-384 or RSA authority | No (but Chrome advises changing it) |
| P-384 or RSA site certificate, issued by a P-256 authority | **Yes**                             |
| Chain leading to one of the 3 P-256 roots                  | **Yes**                             |
| Internal enterprise authority (outside Chrome Root Store)  | Not covered by this rule            |
| P-256 TLS key exchange (ECDHE)                             | Not covered by Chrome's rule        |

The rule covers the **signatures** in the certificate chain, not the connection's key exchange. Google nevertheless recommends enabling the hybrid post-quantum key exchange **X25519MLKEM768** and moving server keys off P-256.

## What about Firefox?

Mozilla has **not set a date**. Its 3 December announcement says:

- for key exchange, Firefox keeps preferring the hybrid X25519MLKEM768 (already used, according to Mozilla, by 52% of TLS connections initiated by Firefox) and, failing that, will put **P-384 ahead of X25519 and P-256**;
- in the Web PKI, Mozilla is "evaluating interim mitigations to move away from weaker cryptosystems like P-256", and will coordinate with the affected authorities before sharing a plan;
- more details on post-quantum authentication are promised "in coming weeks".

In short: Chrome has a firm deadline, Firefox will probably follow, but nothing is dated.

## Who is affected?

Google does not name the authorities. The main points, from their own announcements:

- **Let's Encrypt is not affected**: its ECDSA roots and intermediates use 384-bit keys. It now recommends that ACME clients request **P-384** (ECDSA) or **3,072-bit RSA** site keys by default, and may enlarge its RSA intermediates (2,048 bits today).
- **Google Trust Services** is temporarily pausing ECDSA issuance until P-384 intermediates are deployed, will revoke all its P-256 intermediates within 90 days, and issues RSA by default.
- According to Ryan Hurst's analysis, the **three P-256 roots** in the Chrome Root Store are Amazon Root CA 3, GlobalSign ECC Root CA – R4 and e-Szigno Root CA 2017.

In practice, the risk is concentrated on certificates **you do not manage yourself**: CDNs, load balancers and cloud services, SaaS platforms on your domain, appliances. On 7 December, the chains served by www.google.com and github.com both still went through a P-256 intermediate: the problem is not marginal, and it only goes away once the authority switches chains.

## What to do

1. **List** all your public names: website, subdomains, webmail, extranet, APIs, and whatever a CDN or provider serves. Each may have its own chain.
2. **Check each name** with the [P-256 checker](/en/tools/p256-checker/), or on the command line (OpenSSL 3):

   ```bash
   openssl s_client -connect example.com:443 -servername example.com -showcerts </dev/null 2>/dev/null \
     | awk '/BEGIN CERTIFICATE/,/END CERTIFICATE/' > chain.pem
   openssl crl2pkcs7 -nocrl -certfile chain.pem | openssl pkcs7 -print_certs -text -noout \
     | grep -E "Subject:|Issuer:|Public-Key:|NIST CURVE"
   ```

   A `NIST CURVE: P-256` line under an authority certificate (not the first one, which is the site's) means the chain is affected.

3. **If a provider manages the certificate** (host, CDN, cloud): ask them **in writing** when they switch chains and whether already-issued certificates will be reissued before 15 March 2027.
4. **If you manage the certificate** with an ACME client: check that no option forces a specific chain (`preferred-chain`) or an outdated key type, and request a P-384 key at the next renewal (`certbot --key-type ecdsa --elliptic-curve secp384r1`, or `acme.sh --keylength ec-384`).
5. **Look for pinned intermediates**: hand-maintained chain files, certificates pinned in a mobile app, software or a connected device. A chain change can break those clients: test them before the deadline.
6. **Check again after every renewal** until March: with certificates of 90 days or less, a site's status changes quickly.

For background on shorter certificate lifetimes, which make automation unavoidable, see [TLS certificates: 200, then 100, then 47 days](/en/blog/tls-certificate-lifetimes-200-100-47-days/).

## Key points

- On **15 March 2027**, Chrome 164 will block any chain containing a P-256 **authority**; your site's own key is not targeted for now.
- About **a quarter** of current certificates are affected; the danger lies mostly in **renewals** from 15 December 2026.
- **Firefox** is moving away from P-256 too, with no date.
- Check every public name, get a date from your providers, and aim for **P-384 or RSA 3,072** for your next certificates.

## Sources

- [Google, 3 December 2026: Keeping HTTPS connections safe in Chrome](https://blog.google/security/keeping-https-connections-safe-in-chrome/)
- [Chrome Root Program, CCADB public list: blocking chains with a P-256 authority](https://groups.google.com/a/ccadb.org/g/public/c/E4M_IG6VT_o)
- [Mozilla, 3 December 2026: post-quantum transition](https://blog.mozilla.org/en/mozilla/post-quantum-transition/)
- [Let's Encrypt, 3 December 2026: cryptographic algorithms](https://letsencrypt.org/2026/12/03/crypto-algorithms)
- [Google Trust Services: issuing CA defaults, December 2026](https://developers.google.com/public-key-infrastructure/updates/december2026-issuing-ca-defaults)
- [CISA, ONCD and NSA, 2 December 2026: joint statement](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities)
- [NSA, 2 December 2026: immediate transition to post-quantum cryptography](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/)
- [Ryan Hurst: analysis of the affected P-256 authorities](https://unmitigatedrisk.com/2026/12/why-your-ca-is-about-to-have-a-busy-december/)
- [Cloud Security Alliance: research note on Chrome's P-256 distrust](https://labs.cloudsecurityalliance.org/research/csa-research-note-chrome-p256-ca-distrust-pki-dependency-202/)
- [The Register, 4 December 2026](https://www.theregister.com/security/2026/12/04/google-mozilla-kicking-out-p-256-in-wake-of-mystery-cryptographic-algo-weakness/5314707)
