---
title: 'CSV dans Excel : accents cassés, colonnes collées, zéros perdus'
seoTitle: 'CSV dans Excel : accents, colonnes et zéros perdus'
description: 'Un CSV mal ouvert dans Excel perd ses accents, ses colonnes ou ses zéros de tête. Comment l’importer correctement, et comment produire un bon fichier.'
summary: 'Un double-clic sur un CSV laisse Excel deviner le séparateur, l’encodage et le type de chaque colonne. Il se trompe souvent, et certaines pertes sont définitives après l’enregistrement. La bonne méthode tient en quelques clics.'
date: 2026-12-23
category: poste-de-travail
tags: ['CSV', 'Excel', 'Encodage', 'PowerShell', 'JSON']
---

`RenÃ©` au lieu de `René`, tout le tableau dans la colonne A, un code postal `01000` devenu `1000` : trois problèmes différents, une même cause. Un CSV est du texte brut, qui ne dit ni son encodage, ni son séparateur, ni le type de ses colonnes. Au double-clic, Excel devine.

## En bref

- N'ouvrez pas un CSV par double-clic : passez par **Données > À partir d'un fichier texte/CSV**.
- Un Excel en français attend des **points-virgules**, car la virgule y sert aux décimales.
- Un nombre de plus de **15 chiffres** est arrondi, et un **zéro de tête** disparaît : importez ces colonnes comme du **texte**.
- **N'enregistrez pas** un fichier mal ouvert : les zéros et les chiffres perdus ne reviennent pas.

## Reconnaître le problème

| Ce que vous voyez          | Cause                                              | Correction                                |
| -------------------------- | -------------------------------------------------- | ----------------------------------------- |
| `RenÃ©`, `TÃ©lÃ©phone`     | fichier UTF-8 lu avec l'ancien encodage de Windows | importer en choisissant « 65001 : UTF-8 » |
| Tout dans la colonne A     | séparateur différent de celui attendu              | choisir le séparateur à l'import          |
| `1000` au lieu de `01000`  | colonne convertie en nombre                        | importer la colonne comme du texte        |
| `1,23457E+17`              | long identifiant pris pour un nombre, puis arrondi | importer la colonne comme du texte        |
| `mars-04` au lieu de `3-4` | valeur prise pour une date                         | importer la colonne comme du texte        |

## Importer correctement

1. Ouvrez un classeur vide, puis **Données > À partir d'un fichier texte/CSV**.
2. Choisissez l'origine du fichier (**65001 : Unicode UTF-8** dans la plupart des cas) et le séparateur. L'aperçu se met à jour.
3. Cliquez sur **Transformer les données**, sélectionnez les colonnes de codes (codes postaux, téléphones, références) et donnez-leur le type **Texte**.
4. **Fermer et charger**, puis enregistrez en `.xlsx` pour garder ces réglages.

Les versions récentes d'Excel permettent aussi de couper ces conversions : **Fichier > Options > Données**, rubrique « Conversion automatique des données ». Microsoft précise que ces options ne concernent pas les données importées par Power Query, c'est-à-dire la méthode ci-dessus, où le type se choisit colonne par colonne.

## Produire un CSV qui s'ouvre bien

Pour un destinataire qui double-cliquera sur le fichier, trois précautions :

- un **point-virgule** comme séparateur s'il utilise un Excel en français, une virgule s'il est en anglais ;
- l'encodage **UTF-8 avec BOM**, trois octets en tête de fichier qui permettent à Excel de reconnaître l'UTF-8 ;
- des **guillemets** autour des cellules qui contiennent le séparateur, un guillemet ou un saut de ligne, comme le décrit la RFC 4180.

En PowerShell 7 :

```powershell
$donnees | Export-Csv clients.csv -Delimiter ';' -Encoding utf8BOM
```

Sous Windows PowerShell 5.1, l'encodage par défaut d'`Export-Csv` est l'ASCII, qui remplace les accents par des points d'interrogation :

```powershell
$donnees | Export-Csv clients.csv -Delimiter ';' -Encoding UTF8 -NoTypeInformation
```

Pour un programme plutôt qu'Excel, faites l'inverse : virgule, UTF-8 sans BOM, point décimal.

## Passer du CSV au JSON, et retour

Une API ou un script demande souvent du JSON. Le [convertisseur CSV ↔ JSON](/outils/convertisseur-csv-json/) du site détecte le séparateur, garde les zéros de tête et les longs identifiants, et signale les lignes irrégulières. Dans l'autre sens, il écrit un CSV prêt pour un Excel en français. Le fichier n'est pas envoyé, utile pour une liste de clients.

## Attention aux formules

Une cellule qui commence par `=`, `+`, `-` ou `@` peut être lue par Excel comme une formule. Si le CSV contient des données saisies par des tiers (formulaire, inscription), quelqu'un peut y glisser une formule malveillante. Importez ces colonnes comme du texte, et n'acceptez pas une demande d'activation de contenu sur un export dont vous n'attendez que des données.

## Sources

- [Microsoft : conserver les zéros de tête et les grands nombres](https://support.microsoft.com/en-us/excel/keeping-leading-zeros-and-large-numbers)
- [Microsoft : régler les conversions automatiques](https://support.microsoft.com/en-gb/excel/set-automatic-data-conversions)
- [Microsoft : Export-Csv](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/export-csv)
- [RFC 4180 : le format CSV](https://www.rfc-editor.org/rfc/rfc4180)
