---
title: 'Decoding a JWT: what it contains and what it does not prove'
seoTitle: 'Decode a JWT: read it, verify it, avoid the traps'
description: 'Structure of a JWT (header, payload, signature), the exp, iat and aud claims, and why decoding a token is never enough to trust it.'
summary: 'A JWT can be read without any key: it is Base64url, not encryption. How to decode it, read its expiry dates, and the checks an application must make before believing what it says.'
date: 2026-12-21
translationOf: 'decoder-jeton-jwt-lire-verifier'
category: securite
tags: ['JWT', 'OAuth', 'Base64', 'Authentication', 'Security', 'API']
---

An API answers "401 Unauthorized", a user is stuck at the sign-in of a business application, a script can no longer call Microsoft Graph: quite often the answer is written in the **JWT** sent with the request. You still need to know how to read it. The JWT decoder in the site's [encoder/decoder](/en/tools/encoder-decoder/) does it in your browser, without sending anything.

## In short

- A JWT (RFC 7519) is made of **three Base64url-encoded parts** separated by dots: header, payload, signature.
- The first two can be read **without any key**: a signed JWT is **not encrypted**.
- Decoding a token tells you what it **claims**; only **verifying the signature** (and the dates, issuer and audience) tells you whether to believe it.

## Anatomy of a token

Here is a sample token, signed with a demo key:

```text
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0MiIsIm5hbWUiOiJDYW1pbGxlIE1hcnRpbiIsInJvbGUiOiJzdXBwb3J0IiwiaWF0IjoxNzk4MTU2ODAwLCJleHAiOjE3OTgxNjA0MDB9.s4JinHrrJ2gqoCN-3h1_51pUuyhwssNb8uPyRMifE8Q
```

**1. The header** (before the first dot) decodes to:

```json
{ "alg": "HS256", "typ": "JWT" }
```

`alg` names the signature algorithm: here HMAC-SHA256, with a shared secret key. You will also meet `RS256` (RSA) and `ES256` (ECDSA), where the issuer signs with its private key and anyone verifies with its public key.

**2. The payload** (between the two dots):

```json
{
  "sub": "42",
  "name": "Camille Martin",
  "role": "support",
  "iat": 1798156800,
  "exp": 1798160400
}
```

**3. The signature** (after the second dot): binary bytes, also Base64url-encoded. They do not "decode" to text.

Base64url (RFC 4648, section 5) is Base64 where `+` and `/` become `-` and `_`, without trailing `=`: the token can travel in a URL or an HTTP header.

## Claims to read first

RFC 7519 defines standard claims (the _registered claims_):

| Claim | Meaning     | What to check when troubleshooting                            |
| ----- | ----------- | ------------------------------------------------------------- |
| `exp` | expiry time | has the token expired?                                        |
| `nbf` | not before  | is the server clock ahead or behind?                          |
| `iat` | issued at   | how long has the token been around?                           |
| `iss` | issuer      | does it come from the right identity provider (right tenant)? |
| `aud` | audience    | is it meant for this API, or another one?                     |
| `sub` | subject     | which user or application?                                    |

Dates are **seconds** since 1 January 1970 UTC (not milliseconds, as in JavaScript). In the sample, `iat` = 1798156800 is 25 December 2026 at 00:00 UTC, and `exp` comes one hour later. A few minutes of drift between `nbf`, `exp` and the server's clock is enough to cause rejections: check NTP synchronisation before suspecting the application.

Microsoft Entra ID tokens add useful claims such as `tid` (tenant ID), `scp` (delegated permissions) or `roles` (application permissions): a 403 on Microsoft Graph is often explained by a permission missing from these lists.

## Decoding is not verifying

Anyone can craft a token showing `"role": "admin"`: just encode the JSON you want. What makes it trustworthy is the signature, and only if the application verifies it properly. RFC 8725 (JWT best current practices) stresses a few points:

- **Enforce the list of accepted algorithms** on the server instead of trusting the token's `alg`. Otherwise a token announcing `"alg": "none"` (no signature) or switching from `RS256` to `HS256` may be accepted by a misconfigured library.
- **Check `iss` and `aud`**, not just the signature: a valid token issued for another application must not open yours.
- **Check `exp` and `nbf`**, with a tolerance of a few seconds at most.

## Put nothing secret in it

Since the payload can be read by anyone who intercepts or receives the token, it must contain no password and no sensitive data. If the content must stay confidential, you need an **encrypted** JWT (JWE, RFC 7516), recognisable by its **five** parts instead of three.

And a valid token is a pass: do not paste a production token into an online tool that sends it to a server. This site's decoder works entirely in the browser; elsewhere, check before using one.

## Troubleshooting method

1. Grab the token (`Authorization: Bearer …` header in the browser developer tools, or the application logs).
2. Decode it and read `exp`, `nbf`, `iss`, `aud`.
3. Compare with what the API expects (right tenant, right audience, right permissions).
4. If everything matches but the signature is rejected: signing key rotated by the provider, stale public key cache (JWKS), or a disallowed algorithm.

## Sources

- [RFC 7519: JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519)
- [RFC 8725: JWT best current practices](https://www.rfc-editor.org/rfc/rfc8725)
- [RFC 4648: Base16, Base32 and Base64 encodings](https://www.rfc-editor.org/rfc/rfc4648)
- [Microsoft: Microsoft Entra access token claims reference](https://learn.microsoft.com/en-us/entra/identity-platform/access-token-claims-reference)
