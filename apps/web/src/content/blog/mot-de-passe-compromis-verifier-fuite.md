---
title: 'Mot de passe dans une fuite : vérifier sans le divulguer, puis réagir'
seoTitle: 'Mot de passe compromis : vérifier et réagir'
description: 'Savoir si un mot de passe figure dans une fuite de données sans l’envoyer à personne : fonctionnement de Have I Been Pwned, et quoi changer en premier.'
summary: 'Un mot de passe long et compliqué ne protège plus rien s’il figure déjà dans une fuite. On peut le vérifier sans jamais le transmettre, grâce à un calcul simple. Et si la réponse est oui, l’ordre des actions compte.'
date: 2026-12-23
category: securite
tags: ['Mot de passe', 'Fuite de données', 'Have I Been Pwned', 'MFA', 'Sécurité']
---

Quand un site se fait voler sa base d'utilisateurs, les mots de passe retrouvés finissent dans des listes. Les attaquants les essaient ensuite, automatiquement, sur d'autres services : messagerie, banque, réseaux sociaux. Cette attaque ne devine rien. Elle rejoue.

La solidité d'un mot de passe et sa présence dans une fuite sont donc **deux questions distinctes**. La première est traitée dans [mot de passe solide](/blog/mot-de-passe-solide-longueur-entropie-nist/). Voici la seconde.

## En bref

- Un mot de passe présent dans une fuite est à **abandonner partout**, même s'il est long.
- La vérification est possible en ne transmettant que **5 caractères de son empreinte**.
- « Non trouvé » ne prouve pas qu'il est sûr : seulement qu'il n'est pas dans cette base.
- Changez d'abord le mot de passe de la **messagerie** : elle permet de réinitialiser tous les autres.

## Comment vérifier sans divulguer

[Have I Been Pwned](https://haveibeenpwned.com/Passwords), le service créé par Troy Hunt, met à disposition une base de mots de passe issus de fuites. L'interroger ne demande pas de lui confier le vôtre :

1. Votre navigateur calcule l'empreinte SHA-1 du mot de passe, une suite de 40 caractères.
2. Il n'envoie que les **5 premiers**.
3. Le service répond avec toutes les fins d'empreintes qui commencent ainsi, des centaines en général.
4. Votre navigateur cherche la vôtre dans cette liste, **chez vous**.

Exemple avec `password`, dont l'empreinte est `5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8` : seul `5BAA6` part sur le réseau. Le service ne peut pas savoir lequel des mots de passe correspondants vous intéresse.

Le [testeur de mot de passe](/outils/force-mot-de-passe/) du site propose cette recherche en option. Elle est désactivée par défaut, et l'analyse de solidité se fait sans aucun envoi.

> Ne tapez jamais un mot de passe en service sur un site dont vous ne savez pas ce qu'il transmet. En cas de doute, utilisez la vérification intégrée à votre navigateur ou à votre gestionnaire de mots de passe.

## Si le mot de passe est trouvé

Dans cet ordre :

1. **La messagerie principale.** Nouveau mot de passe unique, puis double authentification.
2. **La banque et les moyens de paiement**, puis les comptes d'administration.
3. **Tous les comptes qui partageaient ce mot de passe**, y compris les variantes : ajouter `2026` ou un point d'exclamation ne trompe pas les outils d'attaque.
4. **Déconnecter les autres sessions** du compte, une option présente dans les réglages de sécurité de la plupart des services. Changer le mot de passe ne ferme pas toujours celles qui sont ouvertes.
5. **Vérifier les règles de messagerie.** Un transfert automatique inconnu est un signe d'intrusion : l'attaquant continue de lire vos messages après le changement.

Un [générateur](/outils/generateur-mot-de-passe/) et un gestionnaire de mots de passe évitent d'avoir à en retenir ou à en réutiliser.

## Vérifier une adresse plutôt qu'un mot de passe

Have I Been Pwned permet aussi de chercher une **adresse e-mail** : le service indique dans quelles fuites elle apparaît et quel type de données a été touché. Une adresse trouvée ne signifie pas que votre messagerie est piratée, mais qu'un site où vous aviez un compte a été compromis.

Méfiez-vous ensuite des messages qui citent un ancien mot de passe pour prouver un prétendu piratage. Il vient de ces listes : ne payez pas, et changez-le s'il sert encore.

## En entreprise

La norme américaine [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) demande de refuser, à la création, les mots de passe connus comme compromis ou trop courants. Elle demande aussi de ne pas imposer de changement périodique, sauf en cas de compromission avérée. Une liste d'exclusion et la double authentification protègent mieux qu'un renouvellement tous les 90 jours.

Pour une aide en France après un piratage de compte, [cybermalveillance.gouv.fr](https://www.cybermalveillance.gouv.fr/) propose un diagnostic et une mise en relation.

## Sources

- [Have I Been Pwned : documentation de l'API](https://haveibeenpwned.com/API/v3)
- [Troy Hunt : confidentialité des recherches de mots de passe](https://www.troyhunt.com/enhancing-pwned-passwords-privacy-with-padding/)
- [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html)
