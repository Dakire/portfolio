---
title: 'Formatting code: read it, and spot bugs in it'
seoTitle: 'Formatting code to read it and spot bugs'
description: 'Indent minified or messy code: JavaScript, SQL, PowerShell, PHP, Python. What formatting changes, what it leaves alone, and the bugs it brings out.'
summary: 'Automatic formatting rewrites code the way the machine reads it. An unreadable script becomes clear, and some bugs become visible. Examples, limits and settings for a Git repository.'
date: 2026-12-23
translationOf: 'remettre-code-en-forme-minifie-indentation'
category: web
tags: ['JavaScript', 'SQL', 'PowerShell', 'Python', 'Prettier', 'Git']
---

A script found on a server, an SQL query copied from a log, a JavaScript file on a single line: before you can understand that code, you have to be able to read it.

The site's [code beautifier](/en/tools/code-beautifier/) recognizes the language and redoes the indentation and line breaks. The code stays in your browser, which matters for a company script.

## In short

- A formatter **parses** the code and writes it again: it changes the layout, not what the program does.
- The result shows how the machine understands the code. If it surprises you, **you may have found a bug**.
- **Minified** code becomes readable again, but its original names are lost.
- In a Git repository, put the formatting in a **separate commit**.

## Before and after

A query taken from a log:

```text
select c.name,count(*) from customers c left join orders o on o.customer_id=c.id where o.date>='2026-01-01' group by c.name
```

The same one, formatted:

```sql
SELECT
  c.name,
  count(*)
FROM
  customers c
  LEFT JOIN orders o ON o.customer_id = c.id
WHERE
  o.date >= '2026-01-01'
GROUP BY
  c.name
```

With the blocks separated, a problem shows up: the `LEFT JOIN` is meant to keep customers without an order, but the `WHERE` tests the order date and removes them. To keep them, the condition has to move into the `ON`.

## Three bugs that formatting brings out

### The `if` without braces

```text
const stock = read();
if (stock > 0)
  ship();
  invoice();
```

The indentation suggests that both calls depend on the condition. Here is the result:

```js
const stock = read();
if (stock > 0) ship();
invoice();
```

`invoice()` always runs. The code has not changed, its indentation was lying.

### The `return` followed by a line break

```text
function state() {
  return
    { ok: true }
}
```

In JavaScript, a line break right after `return` ends the statement. The formatter spells it out:

```js
function state() {
  return;
  {
    ok: true;
  }
}
```

The function returns `undefined`. The brace has to follow `return` on the same line.

### The forgotten semicolon

```text
const a = 1
const b = a
[1, 2].forEach(log)
```

JavaScript reads the last two lines as a single statement:

```js
const a = 1;
const b = a[(1, 2)].forEach(log);
```

A semicolon after `const b = a` fixes it.

## What it does not do

- **It does not fix a syntax error.** If a brace is missing, the tool stops and points to a line. The real cause is often higher up: a brace forgotten at the start is only detected at the end.
- **It does not bring back lost names.** Minified code contains `t(e, n)` where the author had written something else. Only the project's source map, if it is published, gives the original back.
- **It does not judge the code.** A well-indented script can still be dangerous: read it before you run it.

## Different rules for each language

| Language         | Usual indentation | Good to know                                                         |
| ---------------- | ----------------- | -------------------------------------------------------------------- |
| Python           | 4 spaces          | indentation is part of the language: changing it changes the program |
| YAML             | 2 spaces          | tabs are forbidden                                                   |
| PHP              | 4 spaces          | rule of the PER Coding Style                                         |
| PowerShell       | 4 spaces          | braces delimit the blocks, indentation is free                       |
| JavaScript, JSON | 2 spaces (custom) | indentation is free                                                  |

In Python, indentation lost in a copy and paste cannot always be recovered: the tool has no way to know whether a line belonged to the loop or came after it. Go back to the original file.

## In a project: automate it

An online tool suits a snippet. For a project, install the formatter of the language, it will process every file:

```text
npx prettier --write .
ruff format .
```

In PowerShell, with the PSScriptAnalyzer module:

```powershell
Invoke-Formatter -ScriptDefinition (Get-Content -Raw .\script.ps1)
```

In VS Code, `Shift+Alt+F` formats the open file, and the `editor.formatOnSave` setting does it on every save.

That leaves the Git history. Reformatting a project touches almost every line, and `git blame` then points to that commit everywhere. What to do:

1. **A commit that contains nothing but formatting**, with no fix at all. The real changes can still be reviewed.
2. Write its full hash in a `.git-blame-ignore-revs` file.
3. Tell Git to ignore it:

```text
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

Start with the script you do not dare touch: format it, [compare it with the original](/en/tools/text-compare/), and read first the places where the indentation has changed.

## Sources

- [Prettier: rationale](https://prettier.io/docs/rationale)
- [Python: PEP 8](https://peps.python.org/pep-0008/)
- [PHP-FIG: PER Coding Style](https://www.php-fig.org/per/coding-style/)
- [YAML 1.2.2: specification](https://yaml.org/spec/1.2.2/)
- [Git: git blame](https://git-scm.com/docs/git-blame)
