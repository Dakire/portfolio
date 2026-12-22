---
title: 'Strong passwords: length, entropy and the rules that changed'
seoTitle: 'Strong passwords: length, entropy, NIST rules'
description: 'How many characters a strong password needs, how to compute its entropy, and why NIST dropped composition rules and forced periodic changes.'
summary: 'Length matters more than symbols, 90-day rotation is gone and two-factor authentication changes everything. The current rules, verifiable maths and a simple policy to apply in a business.'
date: 2026-12-21
translationOf: 'mot-de-passe-solide-longueur-entropie-nist'
category: securite
tags: ['Password', 'Entropy', 'NIST', 'MFA', 'Security', 'Policy']
---

"Eight characters, one capital, one digit, one symbol, changed every three months": that policy was the norm for years, and mostly produced `Spring2026!` followed by `Summer2026!`. The recommendations have changed. Here is what they say, with calculations you can redo, and the site's [password generator](/en/tools/password-generator/) to put it into practice (it runs in the browser: nothing is sent).

## In short

- **Length comes first**: at least 15 characters for a password used on its own (NIST, 2025).
- **No imposed composition rules**, **no forced periodic change**, but an immediate change after a breach.
- **Block known passwords** (already leaked, too common).
- **Turn on two-factor authentication** wherever possible: it is what stops most attacks.

## What NIST says (SP 800-63B-4)

Revision 4 of NIST's authentication guidelines, finalised in 2025, sets out for services that verify passwords:

- a minimum of **15 characters** when the password is the only factor, and **8** when it is part of multi-factor authentication;
- acceptance of at least **64 characters**, spaces and all printable characters (to allow passphrases);
- **no composition rules** ("at least one digit and one symbol");
- **no mandatory periodic change**, but a required change as soon as a compromise is known;
- comparison against a **blocklist**: leaked, common, service-specific or user-related passwords.

The reason is simple: complexity rules and rotation push people towards predictable patterns, which cracking tools try first.

In France, the CNIL (deliberation no. 2022-100 of 21 July 2022) reasons in terms of **entropy** and recommends at least **80 bits** for a password used alone, less when other measures limit guessing (lockout after several failures, second factor).

## Computing entropy

For a **randomly generated** password, entropy = length × log₂(alphabet size).

| Random password                               | Alphabet | Entropy    |
| --------------------------------------------- | -------- | ---------- |
| 4-digit PIN                                   | 10       | 13.3 bits  |
| 12 characters (lower, upper, digits, symbols) | 94       | 78.7 bits  |
| 13 characters, same alphabet                  | 94       | 85.2 bits  |
| 16 characters, same alphabet                  | 94       | 104.9 bits |
| 6 words drawn from a 7,776-word list          | 7,776    | 77.5 bits  |
| 7 words from the same list                    | 7,776    | 90.5 bits  |

Each bit doubles the number of guesses needed. The calculation only holds when chance does the choosing: a password invented by a person (`Camille1987!`) has far less real entropy than its length suggests, because it follows known patterns. The [password strength tester](/en/tools/password-strength/) shows these patterns in your browser and can, on request, look the password up in known leaks. That is why a generator relies on the system's cryptographic randomness (`crypto.getRandomValues` in a browser), not on imagination.

The 13-bit PIN is only acceptable because the device locks after a few attempts: the entropy you need depends on how many guesses an attacker can make.

## Passphrase or random string?

- A **random string** of 16 characters or more: ideal in a **password manager**, which remembers and types it for you.
- A **passphrase** of 6 to 7 randomly drawn words (not a known quotation): easier to type and remember, useful for the few passwords you must know by heart (Windows session, the password manager itself).

Either way: a **different password for each service**. A breach on one website must not open your mailbox.

## A simple policy for a small business

1. Minimum length of 12 to 15 characters, generous maximum, passphrases accepted.
2. No composition rules, no periodic expiry; forced change after a leak or on suspicion.
3. A banned-password list: Microsoft Entra ID offers _password protection_ (global and custom lists, extended to on-premises Active Directory with an agent).
4. Multi-factor authentication for everyone, starting with admin accounts and email.
5. A company-provided password manager rather than Excel files or sticky notes.

The baseline settings on the Microsoft 365 and Google Workspace side are covered in [Securing Microsoft 365 and Google Workspace: baseline settings](/en/blog/secure-microsoft-365-google-workspace-baseline-settings/).

## Sources

- [NIST SP 800-63B-4: Authentication and Authenticator Management](https://pages.nist.gov/800-63-4/sp800-63b.html)
- [Microsoft: Microsoft Entra password protection](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-password-ban-bad)
