---
title: 'Disque de 1 To affiché à 931 Go : Go, Gio et temps de téléchargement'
seoTitle: 'Pourquoi 1 To affiche 931 Go : Go et Gio expliqués'
description: 'Pourquoi un disque de 1 To apparaît à 931 Go, la différence entre Go et Gio, Mo/s et Mbit/s, et comment estimer un temps de téléchargement.'
summary: 'Un disque neuf « perd » 7 % de sa capacité et une fibre à 1 Gbit/s ne télécharge pas 1 Go par seconde : rien n’est faux, ce sont deux façons de compter. Les règles, les calculs et les ordres de grandeur à retenir.'
date: 2026-12-21
category: poste-de-travail
tags: ['Stockage', 'Unités', 'Go', 'Gio', 'Débit', 'Réseau']
---

Un utilisateur branche un disque externe de 1 To tout neuf, et l'Explorateur Windows annonce **931 Go**. Il appelle le support : « on m'a vendu un disque incomplet ». Personne ne lui a menti, ni le fabricant ni Windows : ils ne comptent pas avec la même unité. Les calculs ci-dessous se refont avec le [convertisseur d'unités et de temps de téléchargement](/outils/convertisseur-unites/) du site.

## En bref

- Le fabricant compte en **puissances de 10** : 1 To = 1 000 000 000 000 octets.
- Windows compte en **puissances de 2**, mais affiche « Go » : 1 « Go » de Windows = 1 073 741 824 octets.
- 10¹² ÷ 2³⁰ ≈ **931,3** : c'est exactement le nombre affiché. Il ne manque aucun octet.

## Deux familles d'unités

Le Système international fixe le sens des préfixes : kilo = 10³, méga = 10⁶, giga = 10⁹, téra = 10¹². Pour éviter la confusion avec les puissances de 2 qu'utilise l'informatique, la CEI a créé en 1998 des préfixes binaires, aujourd'hui repris dans la norme ISO/CEI 80000-13 :

| Décimal (SI) | Valeur       | Binaire (CEI) | Valeur                     |
| ------------ | ------------ | ------------- | -------------------------- |
| 1 ko         | 1 000 octets | 1 Kio         | 1 024 octets               |
| 1 Mo         | 10⁶ octets   | 1 Mio         | 2²⁰ = 1 048 576 octets     |
| 1 Go         | 10⁹ octets   | 1 Gio         | 2³⁰ = 1 073 741 824 octets |
| 1 To         | 10¹² octets  | 1 Tio         | 2⁴⁰ ≈ 1,0995 × 10¹² octets |

L'écart grandit avec le préfixe : 2,4 % pour le kilo, 4,9 % pour le méga, 7,4 % pour le giga, 10 % pour le téra. Un disque de 1 To fait donc 0,909 Tio, soit 931 Gio.

## Qui compte comment

- **Fabricants de disques, SSD et clés USB** : décimal, et ils le précisent en petit sur l'emballage (« 1 Go = 1 milliard d'octets »).
- **Windows** : binaire, mais avec les symboles décimaux (Ko, Mo, Go). D'où le malentendu.
- **macOS** : décimal depuis Mac OS X 10.6 ; le même disque y apparaît à 1 To.
- **Linux** : selon l'outil. `df -h` compte en puissances de 2 (et affiche « G »), `df -H` en puissances de 10 ; `ls -lh --si` passe aussi en décimal.
- **Mémoire vive** : toujours en binaire. Une barrette vendue « 16 Go » contient 16 Gio.

Sur un disque, l'espace réellement utilisable est encore un peu plus faible : le système de fichiers réserve de la place pour ses propres structures, et un ordinateur neuf peut avoir une partition de récupération. Mais l'essentiel des 7 % « perdus » s'explique par l'unité.

## Bits et octets : le piège du débit

Les débits réseau s'expriment en **bits** par seconde, et toujours en décimal : 1 Mbit/s = 1 000 000 bits par seconde. Un octet vaut 8 bits. Pour passer d'un débit annoncé à une vitesse de téléchargement :

- 100 Mbit/s ÷ 8 = **12,5 Mo/s** ;
- 1 Gbit/s ÷ 8 = **125 Mo/s**.

Une fibre « à 1 Gbit/s » ne télécharge donc jamais 1 Go par seconde : au mieux 125 Mo/s, et moins en pratique.

## Estimer un temps de téléchargement

La formule théorique : temps (s) = taille (octets) × 8 ÷ débit (bit/s).

Exemple : une image ISO de 10 Go sur une ligne à 100 Mbit/s.

1. 10 Go = 10 × 10⁹ octets = 8 × 10¹⁰ bits.
2. 8 × 10¹⁰ ÷ 10⁸ = **800 secondes**, soit 13 min 20 s.

C'est un minimum. Les en-têtes Ethernet, IP et TCP occupent environ 5 % de chaque trame (1 460 octets utiles sur 1 538 transmis, avec une MTU de 1 500), ce qui donne plutôt **14 minutes**. S'y ajoutent le Wi-Fi, la charge du serveur et le partage de la ligne : prévoyez une marge.

À l'inverse, pour savoir quel débit il faut pour transférer 50 Go en une nuit de 8 heures : 50 × 10⁹ × 8 ÷ 28 800 s ≈ 13,9 Mbit/s, soit au moins 15 Mbit/s en comptant les en-têtes.

## Ce qu'il faut répondre à l'utilisateur

« Votre disque contient bien 1 000 milliards d'octets. Windows les compte par paquets de 1 073 741 824 au lieu d'un milliard, ce qui donne 931 : c'est la même quantité, exprimée autrement. »

Pour les devis et les cahiers des charges, écrivez l'unité sans ambiguïté : **Gio** ou **To**, et **Mbit/s** pour un débit. Un « 500 Mo/s » sur une fiche technique et un « 500 Mb/s » sur une offre réseau diffèrent d'un facteur 8.

## Sources

- [NIST : préfixes binaires (Kio, Mio, Gio), en anglais](https://physics.nist.gov/cuu/Units/binary.html)
- [BIPM : préfixes du Système international](https://www.bipm.org/fr/measurement-units/si-prefixes)
