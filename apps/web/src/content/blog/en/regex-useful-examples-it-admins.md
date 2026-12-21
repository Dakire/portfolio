---
title: 'Regular expressions: 8 useful examples for IT support and admins'
seoTitle: 'Regex: 8 useful examples for IT admins'
description: 'IPv4 address, MAC address, email, log extraction, dates: tested regexes for IT support and administration, and the traps to avoid.'
summary: 'Filter a log, check an input, reformat dates: eight tested regular expressions explained piece by piece, with the differences between JavaScript, PowerShell and grep, and the expression that can freeze a server.'
date: 2026-12-21
translationOf: 'regex-exemples-utiles-admin-it'
category: web
tags: ['Regex', 'PowerShell', 'grep', 'Logs', 'JavaScript', 'Automation']
---

Finding SMTP errors in a 200,000-line log, checking that an Excel column only holds MAC addresses, renaming dates in an export: regular expressions (regex) do the job in one line. Every example below has been tested; paste them into the site's [regex tester](/en/tools/regex-tester/) to try them on your own data and see each element explained.

## In short

- A regex describes a text **pattern**: `\d` a digit, `+` "one or more times", `^` and `$` the start and end.
- **Anchor** (`^…$`) a validation regex, otherwise it accepts any text that _contains_ the pattern.
- **Escape the dot**: `.` means "any character", `\.` a dot.
- Engines differ a little: JavaScript, PowerShell (.NET), PHP (PCRE) and `grep` do not share exactly the same syntax.

## 1. Valid IPv4 address

```text
^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$
```

Each octet is described case by case: 250 to 255, 200 to 249, 100 to 199, or 0 to 99 without a leading zero. Result: `192.168.1.10` passes; `256.1.1.1`, `10.0.0` and `01.2.3.4` are rejected. The naive `\d+\.\d+\.\d+\.\d+` would accept `999.999.999.999`.

## 2. MAC address

```text
^(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$
```

Six hexadecimal pairs separated by `:` or `-`: `00:1A:2B:3C:4D:5E` and `00-1A-2B-3C-4D-5E` pass. The Cisco format `001A.2B3C.4D5E` is rejected: add it as an alternative if your exports use it.

## 3. Email: a shape check, nothing more

```text
^[^\s@]+@[^\s@]+\.[^\s@]+$
```

"Something, an at sign, something, a dot, something", without spaces. `a@b.fr` passes, `a@b` and `a b@c.fr` do not. Do not hunt for the perfect regex: the full address syntax (RFC 5322) is far too broad for a readable regex, and a well-formed address may not exist. The only real check is a confirmation email.

## 4. Extracting lines from a log

On lines such as `2026-12-21 10:15:02 ERROR [smtp] 550 5.7.1 rejected from 203.0.113.7`:

```text
^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ERROR .*? from (\S+)$
```

With the `m` flag (`^` and `$` per line), each error line yields three **groups**: date, time and source IP address. `INFO` lines are ignored. That is the basis of a "who was rejected, and when" table.

## 5. Reformatting dates

Search:

```text
(?<a>\d{4})-(?<m>\d{2})-(?<j>\d{2})
```

Replace: `$<j>/$<m>/$<a>`. `2026-12-21` becomes `21/12/2026`. **Named groups** (`?<name>`) make the replacement readable; in PowerShell the same idea is written `'2026-12-21' -replace '(?<a>\d{4})-(?<m>\d{2})-(?<j>\d{2})', '${j}/${m}/${a}'`.

## 6. Greedy or lazy

On the text `<b>one</b> and <b>two</b>`:

- `<b>.*</b>` captures **everything**, from the first tag to the last: `.*` is _greedy_ and goes as far as possible;
- `<b>.*?</b>` stops at the first closing tag: `<b>one</b>`. The `?` makes the repetition _lazy_.

This is the most frequent cause of a regex "that catches too much".

## 7. Files with a given extension

```text
[^;]+\.(?:pdf|docx)\b
```

In `file.txt;report.pdf;a.docx`, you get `report.pdf` and `a.docx`. The `\.` avoids matching `reportXpdf`, and `\b` avoids matching `.pdfx`.

## 8. The expression that freezes everything

```text
^(a+)+$
```

Applied to 26 "a" followed by a "!", this regex took **almost 5 seconds** in Node.js, and each extra character doubles the time. Nested repetitions (`(a+)+`, `(.*)*`) force the engine to try every way of splitting the text before failing: this is _catastrophic backtracking_, exploited in regular expression denial-of-service attacks (ReDoS). On a web form or a server, avoid nested repetitions and limit input length. The site's tester runs expressions in a separate thread (Web Worker), which it stops after one and a half seconds.

## JavaScript, PowerShell, grep: the differences that bite

- **PowerShell** (`-match`, `-replace`, `Select-String`) uses the .NET engine and **ignores case by default**; `-cmatch` respects it. Found groups are in `$Matches`.
- **grep**: `grep -E` (extended expressions) does not reliably know `\d`; write `[0-9]`. `grep -P` (PCRE, in GNU grep) accepts the syntax of this article.
- **PHP** (`preg_match`) wraps the regex in delimiters: `'/^\d+$/'`.
- **JavaScript**: flags go after the regex (`/…/gm`) or as the second argument of `new RegExp`.

## Sources

- [MDN: regular expressions in JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions)
- [Microsoft: about_Regular_Expressions (PowerShell)](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_regular_expressions)
- [OWASP: Regular expression Denial of Service (ReDoS)](https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS)
