---
title: 'Comparer deux fichiers : trouver la différence, même invisible'
seoTitle: 'Comparer deux fichiers : trouver la différence'
description: 'Comparer deux textes ou fichiers avec git, PowerShell ou en ligne, et repérer les différences invisibles : fins de ligne, espaces insécables, BOM.'
summary: 'Deux fichiers paraissent identiques, mais l’un marche et l’autre non. La différence est parfois un caractère que l’écran ne montre pas. Les commandes utiles, et les quatre coupables habituels.'
date: 2026-12-23
category: poste-de-travail
tags: ['Diff', 'Git', 'PowerShell', 'Encodage', 'UTF-8', 'Configuration']
---

« Le même fichier fonctionne sur l'autre serveur. » Avant de chercher plus loin, comparez-les vraiment. À l'œil, un `80` devenu `443` se voit. Une espace insécable, non.

Le [comparateur de textes](/outils/comparateur-textes/) du site montre les lignes et les mots modifiés, et affiche les caractères invisibles. Les fichiers restent dans votre navigateur, ce qui compte pour une configuration.

## En bref

- Pour savoir **si** deux fichiers diffèrent : une empreinte (`Get-FileHash`).
- Pour savoir **où** : `git diff --no-index`, même en dehors d'un dépôt Git.
- Si toutes les lignes sont signalées, pensez aux **fins de ligne** (CRLF et LF).
- Un copier-coller depuis une page web, Word ou un e-mail peut apporter des **caractères invisibles**.

## Les commandes

### Identiques ou non ?

```powershell
Get-FileHash ancien.conf, nouveau.conf
```

Deux empreintes égales : les fichiers sont identiques à l'octet près, inutile de continuer.

### Où sont les différences ?

```text
git diff --no-index ancien.conf nouveau.conf
git diff --no-index --word-diff ancien.conf nouveau.conf
```

La deuxième forme montre les mots modifiés au lieu de répéter toute la ligne. L'option `--ignore-space-change` masque les différences d'espacement.

En PowerShell seul :

```powershell
Compare-Object (Get-Content ancien.conf) (Get-Content nouveau.conf)
```

Attention, `Compare-Object` compare des **ensembles** de lignes : il ignore la casse par défaut (ajoutez `-CaseSensitive`) et ne montre pas clairement une ligne déplacée. Pour un fichier où l'ordre compte, préférez `git diff`.

## Les quatre différences invisibles

| Coupable                | Symptôme                                               | Vérifier                               |
| ----------------------- | ------------------------------------------------------ | -------------------------------------- |
| Fins de ligne CRLF / LF | toutes les lignes diffèrent, script refusé sous Linux  | `git diff --ignore-space-at-eol`       |
| Espace insécable U+00A0 | commande ou mot de passe refusé après un copier-coller | comparateur qui affiche les invisibles |
| BOM en début de fichier | première ligne ou première clé non reconnue            | encodage affiché par l'éditeur         |
| Espace en fin de ligne  | valeur de configuration refusée                        | affichage des espaces dans l'éditeur   |

### Fins de ligne

Windows termine une ligne par deux caractères (CRLF), Linux par un seul (LF). Un script shell enregistré sous Windows échoue avec `/bin/bash^M: bad interpreter` : ce `^M` est le caractère en trop. VS Code affiche CRLF ou LF en bas à droite, et un clic permet de changer. Dans un dépôt, un fichier `.gitattributes` fixe la règle pour tout le monde :

```text
* text=auto
*.sh text eol=lf
```

### Espace insécable

Elle ressemble à une espace, mais un programme ne la traite pas toujours comme telle. En français elle est partout, puisqu'elle précède les deux-points et le point d'interrogation. Ne copiez donc pas une commande depuis un document mis en page, ou collez-la d'abord dans un éditeur de texte brut.

Pour la trouver dans un fichier :

```powershell
Select-String -Path nouveau.conf -Pattern '\u00A0'
```

## Avant de comparer

1. **Travaillez sur des copies**, jamais sur le fichier de production ouvert dans un éditeur.
2. **Normalisez ce qui peut l'être.** Pour du JSON, [formatez les deux documents](/outils/formateur-json/) avec le même retrait et les clés triées : il ne restera que les vraies différences.
3. **Masquez les secrets** avant de partager un résultat : une comparaison de configurations contient souvent un mot de passe.

Pour la suite, le plus sûr reste de placer ces fichiers dans Git : la question « qu'est-ce qui a changé ? » a alors toujours une réponse, avec une date et un auteur.

## Sources

- [Git : git diff](https://git-scm.com/docs/git-diff)
- [Git : gitattributes](https://git-scm.com/docs/gitattributes)
- [Microsoft : Compare-Object](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/compare-object)
