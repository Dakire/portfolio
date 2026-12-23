---
title: 'Comparing two files: find the difference, even an invisible one'
seoTitle: 'Comparing two files: find every difference'
description: 'Compare two texts or files with git, PowerShell or online, and spot invisible differences: line endings, non-breaking spaces, BOM.'
summary: 'Two files look identical, yet one works and the other does not. The difference is sometimes a character the screen does not show. The useful commands, and the four usual suspects.'
date: 2026-12-23
translationOf: 'comparer-deux-fichiers-differences-caracteres-invisibles'
category: poste-de-travail
tags: ['Diff', 'Git', 'PowerShell', 'Encoding', 'UTF-8', 'Configuration']
---

“The same file works on the other server.” Before looking any further, really compare them. By eye, an `80` turned into `443` is visible. A non-breaking space is not.

The site's [text compare tool](/en/tools/text-compare/) shows changed lines and words, and displays invisible characters. The files stay in your browser, which matters for a configuration.

## In short

- To know **whether** two files differ: a hash (`Get-FileHash`).
- To know **where**: `git diff --no-index`, even outside a Git repository.
- If every line is reported, think of **line endings** (CRLF and LF).
- Copying from a web page, Word or an email can bring **invisible characters**.

## The commands

### Identical or not?

```powershell
Get-FileHash old.conf, new.conf
```

Two equal hashes: the files are identical to the byte, no need to go on.

### Where are the differences?

```text
git diff --no-index old.conf new.conf
git diff --no-index --word-diff old.conf new.conf
```

The second form shows the changed words instead of repeating the whole line. The `--ignore-space-change` option hides spacing differences.

With PowerShell alone:

```powershell
Compare-Object (Get-Content old.conf) (Get-Content new.conf)
```

Beware, `Compare-Object` compares **sets** of lines: it ignores case by default (add `-CaseSensitive`) and does not clearly show a moved line. For a file where order matters, prefer `git diff`.

## The four invisible differences

| Suspect                   | Symptom                                             | How to check                         |
| ------------------------- | --------------------------------------------------- | ------------------------------------ |
| CRLF / LF line endings    | every line differs, script rejected on Linux        | `git diff --ignore-space-at-eol`     |
| Non-breaking space U+00A0 | command or password rejected after a copy and paste | a compare tool that shows invisibles |
| BOM at the start          | first line or first key not recognized              | encoding shown by the editor         |
| Trailing space            | configuration value rejected                        | whitespace display in the editor     |

### Line endings

Windows ends a line with two characters (CRLF), Linux with one (LF). A shell script saved on Windows fails with `/bin/bash^M: bad interpreter`: that `^M` is the extra character. VS Code shows CRLF or LF at the bottom right, and a click changes it. In a repository, a `.gitattributes` file sets the rule for everyone:

```text
* text=auto
*.sh text eol=lf
```

### Non-breaking space

It looks like a space, but a program does not always treat it as one. Web pages and word processors use it to keep two words on the same line. So do not copy a command from a formatted document, or paste it into a plain text editor first.

To find it in a file:

```powershell
Select-String -Path new.conf -Pattern '\u00A0'
```

## Before comparing

1. **Work on copies**, never on the production file open in an editor.
2. **Normalize what you can.** For JSON, [format both documents](/en/tools/json-formatter/) with the same indentation and sorted keys: only the real differences will remain.
3. **Mask secrets** before sharing a result: a configuration comparison often contains a password.

From then on, the safest option is to keep these files in Git: the question “what changed?” then always has an answer, with a date and an author.

## Sources

- [Git: git diff](https://git-scm.com/docs/git-diff)
- [Git: gitattributes](https://git-scm.com/docs/gitattributes)
- [Microsoft: Compare-Object](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/compare-object)
