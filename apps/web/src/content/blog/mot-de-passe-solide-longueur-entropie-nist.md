---
title: 'Mot de passe solide : longueur, entropie et règles qui ont changé'
seoTitle: 'Mot de passe solide : longueur, entropie, règles NIST'
description: 'Combien de caractères pour un mot de passe solide, comment calculer son entropie, et pourquoi le NIST abandonne les règles de complexité et le changement forcé.'
summary: 'La longueur compte plus que les symboles, le changement tous les 90 jours est abandonné et l’authentification à deux facteurs change la donne. Les règles actuelles, des calculs vérifiables et une politique simple à appliquer en entreprise.'
date: 2026-12-21
category: securite
tags: ['Mot de passe', 'Entropie', 'NIST', 'MFA', 'Sécurité', 'Politique']
---

« Huit caractères, une majuscule, un chiffre, un symbole, à changer tous les trois mois » : cette politique a longtemps été la norme, et elle produit surtout des `Printemps2026!` suivis de `Ete2026!`. Les recommandations ont changé. Voici ce qu'elles disent, avec des calculs que l'on peut refaire, et le [générateur de mot de passe](/outils/generateur-mot-de-passe/) du site pour passer à la pratique (il fonctionne dans le navigateur : rien n'est envoyé).

## En bref

- **La longueur prime** : 15 caractères au minimum pour un mot de passe utilisé seul (NIST, 2025).
- **Pas de règles de composition imposées**, **pas de changement périodique** forcé, mais un changement immédiat en cas de fuite.
- **Bloquer les mots de passe connus** (déjà fuités, trop courants).
- **Activer l'authentification à deux facteurs** partout où c'est possible : c'est elle qui arrête la plupart des attaques.

## Ce que dit le NIST (SP 800-63B-4)

La révision 4 de la publication du NIST sur l'authentification, finalisée en 2025, fixe pour les services qui vérifient des mots de passe :

- un minimum de **15 caractères** quand le mot de passe est le seul facteur, et de **8** quand il fait partie d'une authentification multifacteur ;
- l'acceptation d'au moins **64 caractères**, des espaces et de tous les caractères imprimables (pour permettre les phrases de passe) ;
- **aucune règle de composition** imposée (« au moins un chiffre et un symbole ») ;
- **aucun changement périodique** obligatoire, mais un changement exigé dès qu'une compromission est connue ;
- la comparaison avec une **liste de mots de passe interdits** : fuités, courants, liés au service ou à l'utilisateur.

La raison est simple : les règles de complexité et la rotation poussent à des schémas prévisibles, que les outils de cassage testent en premier.

En France, la CNIL (délibération n° 2022-100 du 21 juillet 2022) raisonne en **entropie** et recommande au moins **80 bits** pour un mot de passe utilisé seul, moins si d'autres mesures limitent les essais (blocage après plusieurs échecs, second facteur).

## Calculer l'entropie

Pour un mot de passe **tiré au hasard**, l'entropie vaut : longueur × log₂(taille de l'alphabet).

| Mot de passe aléatoire                                     | Alphabet | Entropie   |
| ---------------------------------------------------------- | -------- | ---------- |
| Code PIN de 4 chiffres                                     | 10       | 13,3 bits  |
| 12 caractères (minuscules, majuscules, chiffres, symboles) | 94       | 78,7 bits  |
| 13 caractères, même alphabet                               | 94       | 85,2 bits  |
| 16 caractères, même alphabet                               | 94       | 104,9 bits |
| 6 mots tirés d'une liste de 7 776                          | 7 776    | 77,5 bits  |
| 7 mots tirés de la même liste                              | 7 776    | 90,5 bits  |

Chaque bit double le nombre d'essais nécessaires. Ce calcul ne vaut que si le hasard choisit : un mot de passe inventé par une personne (`Camille1987!`) a une entropie réelle bien plus faible que sa longueur ne le laisse croire, parce qu'il suit des schémas connus. Le [testeur de mot de passe](/outils/force-mot-de-passe/) montre ces schémas dans votre navigateur et peut, sur demande, chercher le mot de passe dans les fuites connues. C'est pour cela qu'un générateur s'appuie sur l'aléa cryptographique du système (`crypto.getRandomValues` dans un navigateur), et non sur l'imagination.

Le code PIN à 13 bits n'est acceptable que parce que l'appareil bloque après quelques essais : l'entropie nécessaire dépend du nombre de tentatives qu'un attaquant peut faire.

## Phrase de passe ou suite aléatoire ?

- **Suite aléatoire** de 16 caractères ou plus : idéale dans un **gestionnaire de mots de passe**, qui la retient et la saisit à votre place.
- **Phrase de passe** de 6 à 7 mots tirés au hasard (et non une citation connue) : plus facile à taper et à retenir, utile pour les rares mots de passe à connaître par cœur (session Windows, gestionnaire lui-même).

Dans les deux cas : un mot de passe **différent par service**. Une fuite sur un site ne doit pas ouvrir la messagerie.

## Une politique simple pour une PME

1. Longueur minimale de 12 à 15 caractères, longueur maximale généreuse, phrases de passe acceptées.
2. Pas de règles de composition, pas d'expiration périodique ; changement forcé en cas de fuite ou de doute.
3. Liste de mots de passe interdits : Microsoft Entra ID propose la _protection par mot de passe_ (liste globale et liste personnalisée, étendue à l'Active Directory local avec un agent).
4. Authentification multifacteur pour tous, en priorité pour les comptes d'administration et la messagerie.
5. Un gestionnaire de mots de passe fourni par l'entreprise, plutôt que des fichiers Excel ou des post-it.

Les réglages de base côté Microsoft 365 et Google Workspace sont détaillés dans l'article [Sécuriser Microsoft 365 et Google Workspace : les réglages de base](/blog/securiser-microsoft-365-google-workspace-reglages-de-base/).

## Sources

- [NIST SP 800-63B-4 : authentification et gestion des authentifiants (en anglais)](https://pages.nist.gov/800-63-4/sp800-63b.html)
- [Microsoft : protection par mot de passe Microsoft Entra](https://learn.microsoft.com/fr-fr/entra/identity/authentication/concept-password-ban-bad)
