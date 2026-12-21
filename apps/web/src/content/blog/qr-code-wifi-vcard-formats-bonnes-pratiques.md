---
title: 'QR code Wi-Fi, contact ou lien : formats et bonnes pratiques'
seoTitle: 'QR code Wi-Fi, vCard, lien : formats et conseils'
description: 'Ce que contient vraiment un QR code (Wi-Fi, vCard, lien), les niveaux de correction d’erreur, la marge, le contraste, et les précautions contre le hameçonnage.'
summary: 'Un QR code n’est qu’un texte mis en image. Le format exact pour partager un Wi-Fi ou une carte de contact, les réglages qui décident s’il sera lu ou non (correction d’erreur, marge, contraste), et les risques des QR codes « dynamiques » et du hameçonnage.'
date: 2026-12-21
category: poste-de-travail
tags: ['QR code', 'Wi-Fi', 'vCard', 'Impression', 'Sécurité', 'Hameçonnage']
---

Un QR code sur la porte de la salle de réunion pour se connecter au Wi-Fi invités, un autre sur une carte de visite : c'est pratique, à condition qu'il se lise du premier coup et qu'il ne cesse pas de fonctionner dans six mois. Le [générateur de QR code](/outils/generateur-qr-code/) du site construit tous les formats ci-dessous dans votre navigateur ; le mot de passe Wi-Fi n'est ni envoyé ni enregistré.

## En bref

- Un QR code contient **un texte**. Selon sa forme, le téléphone propose d'ouvrir un lien, de rejoindre un Wi-Fi ou d'ajouter un contact.
- Quatre niveaux de **correction d'erreur** : L (7 %), M (15 %), Q (25 %), H (30 %). Plus le niveau est haut, plus le code résiste aux taches et au logo, mais plus il est dense.
- Laissez une **marge blanche de 4 modules** autour du code, et gardez des modules **foncés sur fond clair**.
- Préférez un code **statique** (le contenu est dans l'image) à un code « dynamique » qui passe par un service de redirection.

## Les formats à connaître

**Lien** : l'adresse complète, avec `https://`. Sans le préfixe, certains lecteurs affichent du texte au lieu d'ouvrir la page.

**Wi-Fi** : un format reconnu par les appareils Android et iPhone :

```text
WIFI:T:WPA;S:Invites-Bureau;P:mot de passe;;
```

- `T` : sécurité (`WPA` couvre WPA2 et WPA3, `WEP`, ou `nopass` pour un réseau ouvert) ;
- `S` : nom du réseau (SSID), `P` : mot de passe, `H:true` si le réseau est masqué ;
- les caractères `\ ; , : "` dans le nom ou le mot de passe se précèdent d'une barre oblique inverse (`P:a\;b` pour le mot de passe `a;b`).

Un oubli d'échappement donne un code qui se lit, mais avec un mot de passe faux : c'est l'erreur la plus courante des codes faits à la main.

**Contact** : une vCard (le format des carnets d'adresses), par exemple :

```text
BEGIN:VCARD
VERSION:3.0
N:Martin;Camille;;;
FN:Camille Martin
TEL:+33 1 23 45 67 89
EMAIL:camille@exemple.fr
END:VCARD
```

Chaque champ ajouté agrandit le code : pour une carte de visite imprimée en petit, gardez l'essentiel (nom, téléphone, e-mail, site).

## Correction d'erreur et taille

Le QR code (norme ISO/CEI 18004) intègre une correction d'erreur Reed-Solomon : une partie des modules peut être abîmée ou masquée sans empêcher la lecture.

| Niveau | Part récupérable | Usage                                 |
| ------ | ---------------- | ------------------------------------- |
| L      | environ 7 %      | écran, document propre, contenu long  |
| M      | environ 15 %     | usage général                         |
| Q      | environ 25 %     | affichage exposé (vitrine, extérieur) |
| H      | environ 30 %     | code avec logo au centre              |

Un logo **masque** des modules : il ne fonctionne que parce que la correction d'erreur les reconstitue. D'où le niveau H, et un logo qui ne dépasse pas une petite partie de la surface.

La taille du code dépend du contenu et du niveau : de la version 1 (21 × 21 modules) à la version 40 (177 × 177). Un lien court reste lisible même imprimé petit ; une vCard complète en niveau H demande nettement plus de place. Repère empirique : prévoyez une largeur d'environ un dixième de la distance de lecture (3 cm pour une lecture à 30 cm), et testez toujours l'impression avec plusieurs téléphones.

## Ce qui empêche la lecture

- **Marge insuffisante** : la norme demande une zone vide de 4 modules autour du code. Un cadre ou un texte collé au code gêne la détection.
- **Contraste faible** : gris clair sur blanc, ou couleurs proches.
- **Couleurs inversées** (modules clairs sur fond foncé) : beaucoup de lecteurs les lisent aujourd'hui, mais pas tous.
- **Image agrandie avec flou** : exportez en SVG pour l'impression, ou en PNG à la taille finale.

## QR code statique ou dynamique

Un code **statique** contient directement le lien ou le texte : il fonctionnera tant que la page existe. Un code **dynamique**, proposé par de nombreux services en ligne, contient une adresse de redirection chez ce service : pratique pour changer la destination ou compter les scans, mais le code cesse de fonctionner si l'abonnement s'arrête ou si le service disparaît. Sur des supports imprimés en nombre, c'est un risque à peser.

## Sécurité : le hameçonnage par QR code

Un QR code cache sa destination. Des escrocs collent leurs propres codes sur des horodateurs, des bornes ou des affiches, ou les glissent dans des e-mails pour contourner les filtres qui analysent les liens : on parle de _quishing_. À dire aux utilisateurs :

- vérifier l'adresse affichée par le téléphone **avant** d'ouvrir la page ;
- se méfier d'un code collé par-dessus un autre, ou reçu par e-mail pour « réactiver un compte » ;
- ne jamais saisir d'identifiants professionnels après un scan.

Côté entreprise : publiez des codes qui mènent à votre propre domaine, et non à un raccourcisseur d'adresses.

## Sources

- [DENSO WAVE, inventeur du QR code : correction d’erreur (en anglais)](https://www.qrcode.com/en/about/error_correction.html)
- [ZXing : formats de contenu des codes-barres (Wi-Fi, vCard…)](https://github.com/zxing/zxing/wiki/Barcode-Contents)
