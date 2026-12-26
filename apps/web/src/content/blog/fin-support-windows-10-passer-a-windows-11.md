---
title: 'Fin de Windows 10 : que faire, et jusqu’à quand Windows 11 est supporté'
seoTitle: 'Windows 10 n’est plus supporté : Windows 11 ou ESU ?'
description: 'Support terminé le 14 octobre 2025. Vos options : passer à Windows 11, l’ESU jusqu’en octobre 2027, ou un autre PC. Avec les dates de fin de Windows 11.'
date: 2026-10-03
updated: 2026-12-25
category: poste-de-travail
tags: ['Windows 11', 'Windows 10']
---

Le support de **Windows 10 (version 22H2) s'est terminé le 14 octobre 2025** : Microsoft ne publie plus de correctifs de sécurité gratuits pour cette version. Un poste qui reste dessus continue de fonctionner, mais il n'est plus corrigé, ce qui pose un problème de sécurité, de conformité (assurance, cyber-assurance, audits) et de compatibilité logicielle à moyen terme.

## L'essentiel : que faire maintenant

| Votre situation                                             | Ce qu'il faut faire                                                  |
| ----------------------------------------------------------- | -------------------------------------------------------------------- |
| Le PC est compatible                                        | Passer à Windows 11, en visant la version 26H2 ou 25H2               |
| Le PC est compatible, mais TPM ou Secure Boot est désactivé | Activer le réglage dans le BIOS, puis mettre à niveau                |
| Le PC d'un particulier n'est pas compatible                 | S'inscrire à l'ESU : correctifs de sécurité jusqu'au 12 octobre 2027 |
| Le PC d'une entreprise n'est pas compatible                 | Le remplacer, ou acheter l'ESU le temps de le faire (3 ans au plus)  |

L'ESU (mises à jour de sécurité étendues) fait gagner du temps, mais ne remplace pas la migration.

## 1. Jusqu'à quand Windows 11 est-il supporté ?

**Microsoft ne donne pas de date de fin pour Windows 11 dans son ensemble : chaque version annuelle a la sienne.** La règle est de 24 mois de mises à jour pour les éditions Famille et Pro, et de 36 mois pour Entreprise et Éducation.

| Version                                 | Build | Fin de support Famille et Pro | Fin de support Entreprise et Éducation |
| --------------------------------------- | ----- | ----------------------------- | -------------------------------------- |
| **26H2**                                | 26300 | 10 octobre 2028               | 9 octobre 2029                         |
| **26H1** (nouveaux appareils seulement) | 28000 | 14 mars 2028                  | 13 mars 2029                           |
| **25H2**                                | 26200 | 12 octobre 2027               | 10 octobre 2028                        |
| **24H2**                                | 26100 | terminé le 13 octobre 2026    | 12 octobre 2027                        |
| **23H2**                                | 22631 | terminé le 11 novembre 2025   | terminé le 10 novembre 2026            |

Pour connaître la version d'un poste : `Windows + R`, puis `winver`. Un poste compatible reçoit les versions suivantes par Windows Update : tant qu'il est tenu à jour, son support continue. La version 26H1 est réservée à du matériel sorti début 2026 : elle n'est pas proposée en mise à niveau aux postes en 24H2 ou 25H2.

Rester sur une version ancienne expose donc au même problème que Windows 10. Dans un parc, mettez en place des anneaux de mise à jour : un petit groupe d'abord, puis le reste.

La suite explique comment mener la transition dans une petite structure.

## 2. Les prérequis de Windows 11

Windows 11 impose un matériel plus récent que Windows 10 :

- Processeur 64 bits, 1 GHz ou plus, 2 cœurs ou plus, **dans la liste des processeurs compatibles** (en pratique, Intel à partir de la 8e génération et AMD Ryzen à partir de la série 2000, avec des exceptions).
- **TPM 2.0** (module de plateforme sécurisée).
- Démarrage **UEFI** avec **Secure Boot** disponible.
- 4 Go de RAM et 64 Go de stockage au minimum.

Les deux points qui bloquent le plus souvent : un **processeur trop ancien**, et un **TPM ou Secure Boot désactivé** dans le BIOS (dans ce cas, c'est simplement un réglage).

## 3. Inventorier le parc

On ne planifie pas sans connaître l'existant. Pour chaque poste, relever : modèle, âge, processeur, RAM, stockage, version et édition de Windows, et utilisateur. Les solutions de gestion de parc ou d'administration des postes (Intune, un outil d'inventaire) le font automatiquement. À défaut, un script PowerShell suffit pour un petit parc :

```powershell
Get-Tpm | Select-Object TpmPresent, TpmReady
Confirm-SecureBootUEFI
Get-CimInstance Win32_Processor | Select-Object Name
Get-CimInstance Win32_ComputerSystem | Select-Object Model, TotalPhysicalMemory
```

L'application **Bilan de santé du PC** de Microsoft donne aussi un verdict de compatibilité poste par poste.

## 4. Classer les postes en trois catégories

1. **Compatibles et à jour** : mise à niveau en place possible.
2. **Compatibles après réglage** : TPM ou Secure Boot à activer dans le BIOS, mise à jour du firmware.
3. **Non compatibles** : remplacement à budgéter, par ordre de priorité (postes les plus exposés, les plus anciens, les plus critiques).

## 5. Si un poste ne peut pas migrer tout de suite

Microsoft propose des **mises à jour de sécurité étendues (ESU)** pour Windows 10 version 22H2. Elles ne contiennent que des correctifs de sécurité critiques et importants, sans nouveautés ni support général.

- **Entreprises et organismes de formation** : jusqu'à **3 ans** de couverture, soit jusqu'en octobre 2028. Le tarif annoncé est de **61 $ par appareil la première année, puis il double chaque année** (122 $, puis 244 $). L'ESU est incluse sans surcoût pour les postes Windows 10 hébergés sur Windows 365 ou Azure Virtual Desktop.
- **Particuliers** : Microsoft a **prolongé la couverture jusqu'au 12 octobre 2027** (elle devait s'arrêter le 13 octobre 2026). Il faut s'inscrire en se connectant avec un **compte Microsoft** (compte administrateur, pas un compte enfant), sur un poste en Windows 10 22H2 Famille, Pro, Éducation Pro ou Workstations, à jour. Les options annoncées : synchroniser ses paramètres avec la sauvegarde Windows (sans frais), échanger 1 000 points Microsoft Rewards, ou payer 30 $ une fois (une licence couvre jusqu'à 10 appareils). Les personnes déjà inscrites sont couvertes automatiquement jusqu'à la nouvelle date. Pour l'Espace économique européen (France comprise), Microsoft indique seulement que les modalités et le calendrier d'inscription peuvent varier : une inscription gratuite avec compte Microsoft y avait été annoncée, à vérifier sur la page de Microsoft au moment de vous inscrire.

Les montants et conditions peuvent évoluer : vérifiez la **page officielle de Microsoft** avant de décider. L'ESU est une solution d'attente, pas une stratégie : elle coûte, et son prix double chaque année pour les entreprises.

Pour un poste qui doit absolument rester sur Windows 10 (logiciel métier ou matériel spécifique), l'isoler : pas d'accès Internet direct si possible, segmentation réseau, droits utilisateurs limités, sauvegardes régulières.

## 6. Tester les applications

Avant le déploiement général, valider sur un **groupe pilote** représentatif (un poste par service ou type d'usage) :

- Les logiciels métiers, les pilotes (imprimantes, scanners, périphériques spécifiques).
- Les connexions aux serveurs, VPN, partages réseau.
- Les extensions de messagerie et les macros Office.

La grande majorité des applications qui fonctionnent sous Windows 10 fonctionnent sous Windows 11. Les problèmes viennent surtout de vieux pilotes et d'applications très anciennes.

## 7. Déployer

- **Mise à niveau en place** pour les postes compatibles : les données et applications sont conservées. Faites des **sauvegardes** avant.
- **Réinstallation propre** pour les nouveaux postes ou ceux à remettre à plat. Un outil de déploiement moderne (Autopilot avec Intune, par exemple) permet de préparer un poste sans intervention manuelle. Microsoft Deployment Toolkit (MDT), longtemps utilisé, a été officiellement retiré par Microsoft en janvier 2026 (plus de mises à jour, de correctifs de sécurité ni de support) : si vous l'utilisez encore, prévoyez d'en sortir.
- Procéder **par vagues** : pilote, puis un service à la fois, avec un créneau de support dédié.
- Prévoir la **communication** : ce qui change dans l'interface (menu Démarrer, barre des tâches, paramètres), et à qui s'adresser.

## Plan type pour une PME

1. Inventaire complet du parc.
2. Classement : compatibles, à régler, à remplacer.
3. Budget de renouvellement et calendrier.
4. Pilote sur un petit groupe.
5. Déploiement par vagues.
6. Mise en place d'un suivi du cycle de vie des versions de Windows.

Le plus tôt est le mieux : une migration planifiée coûte presque toujours moins cher qu'une migration en urgence.

## Sources

- [Microsoft : cycle de vie de Windows 10 Famille et Pro](https://learn.microsoft.com/en-us/lifecycle/products/windows-10-home-and-pro) (fin de support le 14 octobre 2025)
- [Microsoft : cycle de vie de Windows 11 Famille et Pro](https://learn.microsoft.com/en-us/lifecycle/products/windows-11-home-and-pro)
- [Microsoft : cycle de vie de Windows 11 Entreprise et Éducation](https://learn.microsoft.com/en-us/lifecycle/products/windows-11-enterprise-and-education)
- [Microsoft : versions et builds de Windows 11](https://learn.microsoft.com/en-us/windows/release-health/windows11-release-information)
- [Microsoft : programme ESU pour les entreprises](https://learn.microsoft.com/en-us/windows/whats-new/extended-security-updates)
- [Microsoft : configuration requise de Windows 11](https://www.microsoft.com/fr-fr/windows/windows-11-specifications)
- [Petri : fin de support de Microsoft Deployment Toolkit](https://petri.com/microsoft-deployment-toolkit-end-of-support/)
- [Microsoft : programme ESU pour les particuliers (Windows 10)](https://www.microsoft.com/windows/extended-security-updates) (couverture jusqu'au 12 octobre 2027, compte Microsoft requis)
- [Microsoft : fin de support de Windows 10](https://www.microsoft.com/en-us/windows/end-of-support)
- [Redmond Magazine : tarifs des mises à jour de sécurité étendues (ESU) pour Windows 10](https://redmondmag.com/articles/2024/04/04/microsoft-reveals-pricing-for-windows-10-extended-security-updates.aspx)
