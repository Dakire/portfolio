---
title: 'Expressions régulières : 8 exemples utiles pour le support et l’admin IT'
seoTitle: 'Regex : 8 exemples utiles pour l’admin IT'
description: 'Adresse IPv4, adresse MAC, e-mail, extraction de journaux, dates : des regex testées pour le support et l’administration, et les pièges à éviter.'
summary: 'Filtrer un journal, vérifier une saisie, reformater des dates : huit expressions régulières testées, expliquées morceau par morceau, avec les différences entre JavaScript, PowerShell et grep, et l’expression qui peut bloquer un serveur.'
date: 2026-12-21
category: web
tags: ['Regex', 'PowerShell', 'grep', 'Journaux', 'JavaScript', 'Automatisation']
---

Chercher les erreurs SMTP dans un journal de 200 000 lignes, vérifier qu'une colonne Excel ne contient que des adresses MAC, renommer des dates dans un export : les expressions régulières (regex) font ce travail en une ligne. Les exemples ci-dessous ont tous été testés ; collez-les dans le [testeur de regex](/outils/testeur-regex/) du site pour les essayer sur vos propres données et voir l'explication de chaque élément.

## En bref

- Une regex décrit un **motif** de texte : `\d` un chiffre, `+` « une fois ou plus », `^` et `$` le début et la fin.
- **Ancrez** (`^…$`) une regex de validation, sinon elle accepte n'importe quel texte qui _contient_ le motif.
- **Échappez le point** : `.` signifie « n'importe quel caractère », `\.` un point.
- Les moteurs diffèrent un peu : JavaScript, PowerShell (.NET), PHP (PCRE) et `grep` n'ont pas exactement la même syntaxe.

## 1. Adresse IPv4 valide

```text
^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$
```

Chaque octet est décrit par cas : 250 à 255, 200 à 249, 100 à 199, ou 0 à 99 sans zéro initial. Résultat : `192.168.1.10` passe, `256.1.1.1`, `10.0.0` et `01.2.3.4` sont refusés. La version naïve `\d+\.\d+\.\d+\.\d+` accepterait `999.999.999.999`.

## 2. Adresse MAC

```text
^(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$
```

Six paires hexadécimales séparées par `:` ou `-` : `00:1A:2B:3C:4D:5E` et `00-1A-2B-3C-4D-5E` passent. Le format Cisco `001A.2B3C.4D5E` est refusé : ajoutez-le par une alternative si vos exports l'utilisent.

## 3. E-mail : un contrôle de forme, pas plus

```text
^[^\s@]+@[^\s@]+\.[^\s@]+$
```

« Quelque chose, une arobase, quelque chose, un point, quelque chose », sans espace. `a@b.fr` passe, `a@b` et `a b@c.fr` non. Ne cherchez pas la regex parfaite : la syntaxe complète des adresses (RFC 5322) est bien trop large pour une regex lisible, et une adresse bien formée peut ne pas exister. La seule vraie vérification est un e-mail de confirmation.

## 4. Extraire des lignes d'un journal

Sur des lignes comme `2026-12-21 10:15:02 ERROR [smtp] 550 5.7.1 rejected from 203.0.113.7` :

```text
^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ERROR .*? from (\S+)$
```

Avec le drapeau `m` (`^` et `$` par ligne), chaque ligne d'erreur donne trois **groupes** : la date, l'heure et l'adresse IP d'origine. Les lignes `INFO` sont ignorées. C'est la base d'un tableau « qui a été rejeté, et quand ».

## 5. Reformater des dates

Recherche :

```text
(?<a>\d{4})-(?<m>\d{2})-(?<j>\d{2})
```

Remplacement : `$<j>/$<m>/$<a>`. `2026-12-21` devient `21/12/2026`. Les **groupes nommés** (`?<nom>`) rendent le remplacement lisible ; en PowerShell, la même idée s'écrit `'2026-12-21' -replace '(?<a>\d{4})-(?<m>\d{2})-(?<j>\d{2})', '${j}/${m}/${a}'`.

## 6. Gourmand ou paresseux

Sur le texte `<b>un</b> et <b>deux</b>` :

- `<b>.*</b>` capture **tout**, de la première balise à la dernière : `.*` est _gourmand_ et va le plus loin possible ;
- `<b>.*?</b>` s'arrête à la première fermeture : `<b>un</b>`. Le `?` rend la répétition _paresseuse_.

C'est la cause la plus fréquente d'une regex « qui attrape trop ».

## 7. Fichiers d'une extension donnée

```text
[^;]+\.(?:pdf|docx)\b
```

Dans `file.txt;report.pdf;a.docx`, on obtient `report.pdf` et `a.docx`. Le `\.` évite de prendre `reportXpdf`, `\b` évite de prendre `.pdfx`.

## 8. L'expression qui bloque tout

```text
^(a+)+$
```

Appliquée à 26 « a » suivis d'un « ! », cette regex a demandé **près de 5 secondes** dans Node.js, et chaque caractère de plus double le temps. Les répétitions imbriquées (`(a+)+`, `(.*)*`) obligent le moteur à essayer toutes les façons de découper le texte avant d'échouer : c'est le _retour arrière catastrophique_, exploité dans les attaques par déni de service sur les expressions régulières (ReDoS). Sur un formulaire web ou un serveur, évitez les répétitions imbriquées et limitez la longueur des saisies. Le testeur du site exécute les expressions dans un processus séparé (Web Worker), qu'il interrompt au bout d'une seconde et demie.

## JavaScript, PowerShell, grep : les différences qui piègent

- **PowerShell** (`-match`, `-replace`, `Select-String`) utilise le moteur .NET et **ignore la casse par défaut** ; `-cmatch` la respecte. Les groupes trouvés sont dans `$Matches`.
- **grep** : `grep -E` (expressions étendues) ne connaît pas `\d` de façon fiable ; écrivez `[0-9]`. `grep -P` (PCRE, sous GNU grep) accepte la syntaxe de cet article.
- **PHP** (`preg_match`) entoure la regex de délimiteurs : `'/^\d+$/'`.
- **JavaScript** : les drapeaux s'écrivent après la regex (`/…/gm`) ou en second argument de `new RegExp`.

## Sources

- [MDN : expressions régulières en JavaScript](https://developer.mozilla.org/fr/docs/Web/JavaScript/Guide/Regular_expressions)
- [Microsoft : about_Regular_Expressions (PowerShell)](https://learn.microsoft.com/fr-fr/powershell/module/microsoft.powershell.core/about/about_regular_expressions)
- [OWASP : déni de service par expression régulière (ReDoS), en anglais](https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS)
