---
title: 'Password in a data breach: check without revealing it, then act'
seoTitle: 'Leaked password: how to check and what to do'
description: 'Find out whether a password appears in a data breach without sending it to anyone: how Have I Been Pwned works, and what to change first.'
summary: 'A long, complex password protects nothing if it already appears in a breach. You can check without ever transmitting it, thanks to a simple calculation. And if the answer is yes, the order of actions matters.'
date: 2026-12-23
translationOf: 'mot-de-passe-compromis-verifier-fuite'
category: securite
tags: ['Password', 'Data breach', 'Have I Been Pwned', 'MFA', 'Security']
---

When a site has its user database stolen, the recovered passwords end up in lists. Attackers then try them, automatically, on other services: email, banking, social networks. This attack guesses nothing. It replays.

The strength of a password and its presence in a breach are therefore **two separate questions**. The first is covered in [strong passwords](/en/blog/strong-password-length-entropy-nist/). Here is the second.

## In short

- A password found in a breach must be **abandoned everywhere**, even if it is long.
- You can check it by transmitting only **5 characters of its hash**.
- “Not found” does not prove it is safe: only that it is not in this database.
- Change your **email** password first: it can reset all the others.

## How to check without revealing it

[Have I Been Pwned](https://haveibeenpwned.com/Passwords), the service created by Troy Hunt, provides a database of passwords from breaches. Querying it does not mean handing over yours:

1. Your browser computes the SHA-1 hash of the password, a string of 40 characters.
2. It sends only the **first 5**.
3. The service answers with every hash ending that starts this way, usually hundreds.
4. Your browser looks for yours in that list, **on your side**.

Example with `password`, whose hash is `5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8`: only `5BAA6` goes over the network. The service cannot tell which of the matching passwords you care about.

The site's [password strength tester](/en/tools/password-strength/) offers this search as an option. It is off by default, and the strength analysis sends nothing.

> Never type a password you use into a site when you do not know what it transmits. If in doubt, use the check built into your browser or your password manager.

## If the password is found

In this order:

1. **Your main email account.** New unique password, then multi-factor authentication.
2. **Banking and payment**, then administration accounts.
3. **Every account sharing that password**, variants included: adding `2026` or an exclamation mark does not fool attack tools.
4. **Sign out the other sessions** of the account, an option found in the security settings of most services. Changing the password does not always close the open ones.
5. **Check your mail rules.** An unknown automatic forward is a sign of intrusion: the attacker keeps reading your messages after the change.

A [generator](/en/tools/password-generator/) and a password manager save you from remembering or reusing them.

## Checking an address rather than a password

Have I Been Pwned can also search an **email address**: the service shows which breaches it appears in and what kind of data was affected. An address being found does not mean your mailbox was hacked, but that a site where you had an account was compromised.

Then beware of messages quoting an old password to prove a supposed hack. It comes from these lists: do not pay, and change it if it is still in use.

## In a company

The US standard [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) requires rejecting, at creation, passwords known to be compromised or too common. It also requires not imposing periodic changes, except when there is evidence of compromise. A blocklist and multi-factor authentication protect better than a renewal every 90 days.

## Sources

- [Have I Been Pwned: API documentation](https://haveibeenpwned.com/API/v3)
- [Troy Hunt: privacy of password searches](https://www.troyhunt.com/enhancing-pwned-passwords-privacy-with-padding/)
- [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html)
