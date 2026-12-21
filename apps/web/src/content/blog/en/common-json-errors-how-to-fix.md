---
title: 'Invalid JSON: the common errors and how to fix them'
description: 'Trailing commas, single quotes, comments, BOM, large numbers rounded: the most frequent JSON errors, their messages and how to fix them.'
summary: 'A config file rejected, an API answering “Unexpected token”: nine times out of ten it is one of the same errors. What the JSON standard forbids, how to read the error message, and the large-number trap that raises no error at all.'
date: 2026-12-21
translationOf: 'erreurs-json-courantes-corriger'
category: web
tags: ['JSON', 'API', 'Configuration', 'Syntax', 'JavaScript', 'RFC 8259']
---

An application will not start, an API call returns a 400 error, a PowerShell script fails on `ConvertFrom-Json`: behind it there is often a malformed JSON document edited by hand. JSON syntax is deliberately strict, and the errors all look alike. The site's [JSON formatter and validator](/en/tools/json-formatter/) shows the line and column of each error, in your browser.

## In short

- JSON (RFC 8259) allows **no trailing comma, no single quotes, no comments, no unquoted key**.
- The error message gives a **position**: the error is there or just before.
- An integer above **9,007,199,254,740,991** is **rounded without any error** in JavaScript: an identifier can change silently.

## What the standard forbids

| Written             | Problem                                             | Fix                          |
| ------------------- | --------------------------------------------------- | ---------------------------- |
| `{"a": 1,}`         | comma after the last item                           | `{"a": 1}`                   |
| `{'a': 1}`          | single quotes                                       | `{"a": 1}`                   |
| `{a: 1}`            | unquoted key                                        | `{"a": 1}`                   |
| `{"a": 1 // note}`  | comment                                             | remove the comment           |
| `{"a": NaN}`        | `NaN`, `Infinity`, `undefined` do not exist in JSON | `null` or a string           |
| `"C:\folder"`       | unescaped backslash                                 | `"C:\\folder"`               |
| tab inside a string | raw control character                               | `\t`                         |
| `{"a":1}{"b":2}`    | two documents in a row                              | an array `[{"a":1},{"b":2}]` |

Many of these are valid JavaScript, which explains the confusion. Some related formats accept them (JSON5, the JSONC of VS Code settings files), but a standard JSON parser rejects them.

## Reading the error message

`JSON.parse` messages (Chrome, Edge, Node.js) give the position of the offending character:

- `Expected double-quoted property name in JSON at position 7 (line 1 column 8)`: after a comma, the parser expected a key. Look for a **trailing comma** just before.
- `Expected property name or '}'` at column 2: **single quotes** or an **unquoted key**.
- `Expected ',' or '}' after property value`: a comma is missing between two items, or a **comment** is lying around.
- `Bad control character in string literal`: a raw tab or line break inside a string.
- `Unexpected non-whitespace character after JSON`: something follows the end of the document (two objects stuck together, stray text).
- `Unexpected token` on the very first character while the file looks fine: often a **BOM** (byte order mark) added by a Windows editor. Save the file as "UTF-8", not "UTF-8 with BOM".

The position is where the parser gave up. The real error is sometimes one line higher: a missing comma at the end of a line is only detected at the start of the next.

## The silent trap: large numbers

```text
{"id": 12345678901234567890}
```

This document is perfectly valid. But read by JavaScript, the identifier becomes `12345678901234567000`: beyond 2⁵³ − 1 (9,007,199,254,740,991), a number can no longer be represented exactly, and it is rounded without any message. RFC 8259 points this out: interoperability is only guaranteed within that range.

In practice: message, order or account identifiers (often 64-bit) that no longer match anything. APIs that handle such identifiers usually return them **as a string as well** (`"id_str"`). The site's formatter copies numbers as written instead of converting them.

## Duplicate keys

```json
{ "timeout": 30, "timeout": 300 }
```

The standard only says that keys **should** be unique. Most parsers keep the last value without warning: in a config file edited by several people, a classic source of "the setting does not work".

## How to fix it

1. Paste the document into a validator and go to the line shown.
2. Look at the character pointed to **and at the end of the previous line**.
3. Fix one error at a time, then validate again: one error often hides another.
4. Once valid, indent the document (2 or 4 spaces) to read it, and sort the keys if you need to compare two versions with a diff tool.

In PowerShell, `Get-Content file.json -Raw | ConvertFrom-Json` reads the document; `-Raw` stops the file from being split into lines before parsing.

## Sources

- [RFC 8259: the JSON format](https://www.rfc-editor.org/rfc/rfc8259)
- [MDN: Number.MAX_SAFE_INTEGER](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER)
