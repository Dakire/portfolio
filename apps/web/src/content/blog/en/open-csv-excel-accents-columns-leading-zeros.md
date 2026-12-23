---
title: 'CSV in Excel: broken accents, merged columns, lost zeros'
description: 'A CSV opened badly in Excel loses its accents, columns or leading zeros. How to import it properly, and how to produce a good file.'
summary: 'Double-clicking a CSV lets Excel guess the delimiter, the encoding and the type of each column. It often guesses wrong, and some losses are permanent once you save. The right method takes a few clicks.'
date: 2026-12-23
translationOf: 'ouvrir-csv-excel-accents-colonnes-zeros'
category: poste-de-travail
tags: ['CSV', 'Excel', 'Encoding', 'PowerShell', 'JSON']
---

`RenÃ©` instead of `René`, the whole table in column A, a `02108` zip code turned into `2108`: three different problems, one cause. A CSV is plain text, which states neither its encoding, nor its delimiter, nor the type of its columns. On a double-click, Excel guesses.

## In short

- Do not open a CSV with a double-click: use **Data > From Text/CSV**.
- In countries where the comma is the decimal mark, such as France or Germany, Excel expects **semicolons**.
- A number over **15 digits** is rounded, and a **leading zero** disappears: import those columns as **text**.
- **Do not save** a badly opened file: lost zeros and digits do not come back.

## Recognizing the problem

| What you see              | Cause                                            | Fix                                 |
| ------------------------- | ------------------------------------------------ | ----------------------------------- |
| `RenÃ©`                   | UTF-8 file read with the old Windows encoding    | import and choose “65001: UTF-8”    |
| Everything in column A    | delimiter different from the expected one        | choose the delimiter when importing |
| `2108` instead of `02108` | column converted to a number                     | import the column as text           |
| `1.23457E+17`             | long identifier taken for a number, then rounded | import the column as text           |
| `4-Mar` instead of `3-4`  | value taken for a date                           | import the column as text           |

## Importing properly

1. Open an empty workbook, then **Data > From Text/CSV**.
2. Choose the file origin (**65001: Unicode UTF-8** in most cases) and the delimiter. The preview updates.
3. Click **Transform Data**, select the code columns (zip codes, phone numbers, references) and set their type to **Text**.
4. **Close & Load**, then save as `.xlsx` to keep these settings.

Recent versions of Excel can also turn these conversions off: **File > Options > Data**, under “Automatic Data Conversion”. Microsoft states that these options do not affect data imported with Power Query, meaning the method above, where the type is chosen column by column.

## Producing a CSV that opens well

For someone who will double-click the file, three precautions:

- a **comma** for an English Excel, a **semicolon** if their Excel uses the comma as the decimal mark;
- the **UTF-8 with BOM** encoding, three bytes at the start of the file that let Excel recognize UTF-8;
- **quotes** around cells that contain the delimiter, a quote or a line break, as described in RFC 4180.

In PowerShell 7:

```powershell
$data | Export-Csv customers.csv -Encoding utf8BOM
```

In Windows PowerShell 5.1, the default encoding of `Export-Csv` is ASCII, which replaces accented letters with question marks:

```powershell
$data | Export-Csv customers.csv -Encoding UTF8 -NoTypeInformation
```

For a program rather than Excel, keep it simple: comma, UTF-8 without BOM, decimal point.

## From CSV to JSON, and back

An API or a script often expects JSON. The site's [CSV ↔ JSON converter](/en/tools/csv-json-converter/) detects the delimiter, keeps leading zeros and long identifiers, and points out uneven rows. The other way round, it writes a CSV ready for Excel. The file is not sent anywhere, which helps with a customer list.

## Watch out for formulas

A cell starting with `=`, `+`, `-` or `@` can be read by Excel as a formula. If the CSV contains data typed by third parties (form, registration), someone can slip a malicious formula into it. Import those columns as text, and do not accept a request to enable content on an export from which you only expect data.

## Sources

- [Microsoft: keeping leading zeros and large numbers](https://support.microsoft.com/en-us/excel/keeping-leading-zeros-and-large-numbers)
- [Microsoft: set automatic data conversions](https://support.microsoft.com/en-gb/excel/set-automatic-data-conversions)
- [Microsoft: Export-Csv](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/export-csv)
- [RFC 4180: the CSV format](https://www.rfc-editor.org/rfc/rfc4180)
