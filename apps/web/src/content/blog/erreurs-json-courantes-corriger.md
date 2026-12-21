---
title: 'JSON invalide : les erreurs courantes et comment les corriger'
seoTitle: 'JSON invalide : erreurs courantes et corrections'
description: 'Virgule finale, guillemets simples, commentaires, BOM, grands nombres arrondis : les erreurs JSON les plus fréquentes, leurs messages et leur correction.'
summary: 'Un fichier de configuration refusé, une API qui répond « Unexpected token » : neuf fois sur dix, c’est l’une des mêmes erreurs. Ce que la norme JSON interdit, comment lire le message d’erreur, et le piège des grands nombres qui ne déclenche aucune erreur.'
date: 2026-12-21
category: web
tags: ['JSON', 'API', 'Configuration', 'Syntaxe', 'JavaScript', 'RFC 8259']
---

Une application refuse de démarrer, un appel d'API renvoie une erreur 400, un script PowerShell échoue sur `ConvertFrom-Json` : derrière, il y a souvent un JSON mal formé, modifié à la main. La syntaxe JSON est volontairement stricte, et les erreurs se ressemblent toutes. Le [formateur et validateur JSON](/outils/formateur-json/) du site indique la ligne et la colonne de chaque erreur, dans votre navigateur.

## En bref

- JSON (RFC 8259) n'accepte **ni virgule finale, ni guillemets simples, ni commentaires, ni clé sans guillemets**.
- Le message d'erreur donne une **position** : l'erreur est à cet endroit ou juste avant.
- Un nombre entier au-delà de **9 007 199 254 740 991** est **arrondi sans erreur** en JavaScript : un identifiant peut changer en silence.

## Ce que la norme interdit

| Écrit                      | Problème                                              | Correction                     |
| -------------------------- | ----------------------------------------------------- | ------------------------------ |
| `{"a": 1,}`                | virgule après le dernier élément                      | `{"a": 1}`                     |
| `{'a': 1}`                 | guillemets simples                                    | `{"a": 1}`                     |
| `{a: 1}`                   | clé sans guillemets                                   | `{"a": 1}`                     |
| `{"a": 1 // note}`         | commentaire                                           | supprimer le commentaire       |
| `{"a": NaN}`               | `NaN`, `Infinity`, `undefined` n'existent pas en JSON | `null` ou une chaîne           |
| `"C:\dossier"`             | barre oblique inverse non échappée                    | `"C:\\dossier"`                |
| tabulation dans une chaîne | caractère de contrôle brut                            | `\t`                           |
| `{"a":1}{"b":2}`           | deux documents à la suite                             | un tableau `[{"a":1},{"b":2}]` |

Beaucoup de ces écritures sont valides en JavaScript, ce qui explique la confusion. Certains formats proches les acceptent (JSON5, JSONC des fichiers de réglages de VS Code), mais un analyseur JSON standard les refuse.

## Lire le message d'erreur

Les messages de `JSON.parse` (Chrome, Edge, Node.js) donnent la position du caractère fautif :

- `Expected double-quoted property name in JSON at position 7 (line 1 column 8)` : après une virgule, l'analyseur attendait une clé. Cherchez une **virgule finale** juste avant.
- `Expected property name or '}'` dès la colonne 2 : **guillemets simples** ou **clé sans guillemets**.
- `Expected ',' or '}' after property value` : il manque une virgule entre deux éléments, ou un **commentaire** traîne.
- `Bad control character in string literal` : tabulation ou saut de ligne brut dans une chaîne.
- `Unexpected non-whitespace character after JSON` : quelque chose suit la fin du document (deux objets collés, texte parasite).
- `Unexpected token` sur le tout premier caractère alors que le fichier semble correct : souvent un **BOM** (marque d'ordre des octets) ajouté par un éditeur Windows. Réenregistrez le fichier en « UTF-8 » et non « UTF-8 avec BOM ».

La position désigne l'endroit où l'analyseur a renoncé. L'erreur réelle se trouve parfois une ligne plus haut : une virgule manquante en fin de ligne n'est détectée qu'au début de la suivante.

## Le piège silencieux : les grands nombres

```text
{"id": 12345678901234567890}
```

Ce document est parfaitement valide. Mais lu par JavaScript, l'identifiant devient `12345678901234567000` : au-delà de 2⁵³ − 1 (9 007 199 254 740 991), un nombre ne peut plus être représenté exactement, et il est arrondi sans aucun message. La RFC 8259 le signale : l'interopérabilité n'est garantie que dans cette plage.

Conséquences concrètes : des identifiants de messages, de commandes ou de comptes (souvent sur 64 bits) qui ne correspondent plus à rien. Les API qui manipulent de tels identifiants les renvoient en général **aussi sous forme de chaîne** (`"id_str"`). Côté outil, le formateur du site recopie les nombres tels quels au lieu de les convertir.

## Les clés en double

```json
{ "timeout": 30, "timeout": 300 }
```

La norme dit seulement que les clés **devraient** être uniques. La plupart des analyseurs gardent la dernière valeur, sans prévenir : dans un fichier de configuration modifié à plusieurs mains, c'est une source classique de « le réglage ne marche pas ».

## Méthode de correction

1. Collez le document dans un validateur et allez à la ligne indiquée.
2. Regardez le caractère pointé **et la fin de la ligne précédente**.
3. Corrigez une erreur à la fois, puis revalidez : une erreur en masque souvent une autre.
4. Une fois valide, indentez le document (2 ou 4 espaces) pour le relire, et triez les clés si vous devez comparer deux versions avec un outil de différences.

Côté PowerShell, `Get-Content fichier.json -Raw | ConvertFrom-Json` lit le document ; l'option `-Raw` évite que le fichier soit découpé en lignes avant l'analyse.

## Sources

- [RFC 8259 : le format JSON](https://www.rfc-editor.org/rfc/rfc8259)
- [MDN : Number.MAX_SAFE_INTEGER](https://developer.mozilla.org/fr/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER)
