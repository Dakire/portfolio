---
title: 'Infomaniak et IONOS : deux hébergeurs attaqués la même semaine, que faire'
seoTitle: 'Infomaniak et IONOS attaqués : que faire'
description: "Sauvegardes de bases de données téléchargées chez Infomaniak, accès non autorisé au cloud d'IONOS : les faits confirmés et les réflexes pour les clients."
summary: "Début décembre 2026, deux hébergeurs européens ont annoncé un incident de sécurité. Infomaniak a détecté le 4 décembre le téléchargement non autorisé de sauvegardes de bases de données de sites clients. IONOS a confirmé le 2 décembre un accès non autorisé à son Public Cloud, y compris à des identifiants et à des données de configuration. Ce qui est confirmé, ce qui ne l'est pas, et ce que doivent faire les clients."
date: 2026-12-06
updated: 2026-12-25
category: actualites
tags: ['Infomaniak', 'IONOS', 'Hébergement', 'Fuite de données', 'RGPD']
---

_Article rédigé le 6 décembre 2026, à partir de la page d'état d'Infomaniak, de la presse spécialisée et des déclarations d'IONOS rapportées par la presse allemande. Sources en fin d'article._

## Mise à jour du 25 décembre 2026

- **Infomaniak** a déclaré l'incident clos le 9 décembre. Il a concerné « quelques centaines de comptes clients », et les sites n'ont été interrompus à aucun moment. L'hébergeur recommande aux clients touchés de remplacer les clés et identifiants stockés dans les bases, d'inviter les utilisateurs de leur site à changer de mot de passe et de vérifier leurs obligations d'annonce (RGPD ou LPD suisse).
- **IONOS** a publié un communiqué le 3 décembre. L'accès non autorisé, détecté dans la seconde moitié de novembre, a porté sur **des identifiants et des données de configuration** d'une partie de la plateforme, et chez certains clients sur leurs propres systèmes ; ces clients ont été prévenus directement. IONOS cherche encore à établir si des données de clients ont été lues ou copiées, et ne voit pas de signe de chiffrement, de suppression ou de sabotage. Il a déposé plainte. Sa page d'état demande de renouveler les clés pré-partagées des passerelles VPN avant de rétablir les tunnels.

La suite de l'article décrit ce que l'on savait le 6 décembre.

## 1. Infomaniak : des sauvegardes de bases de données téléchargées

### Ce qui est confirmé (par Infomaniak)

Infomaniak, hébergeur suisse, a publié le 5 décembre sur sa page d'état un message intitulé « Incident de sécurité sur des sauvegardes de bases de données » :

- **Le 4 décembre 2026**, ses systèmes de sécurité ont détecté « un téléchargement non autorisé portant sur une partie des copies de sauvegarde des bases de données de sites web de clients ».
- **L'ampleur** : « moins de 0,2 % de l'ensemble de nos clients sont potentiellement concernés ». Le nombre de clients, de sites ou de bases n'est pas donné.
- **Les mesures** : accès bloqué, clés de sécurité concernées remplacées, protection des sauvegardes renforcée ; « la faille à l'origine de ce téléchargement a été identifiée et corrigée ». Des spécialistes externes participent à l'analyse.
- **L'information des clients** : les clients concernés ont reçu un e-mail le 4 décembre au soir, qui liste les bases en cause. Selon Infomaniak, **un client qui n'a pas reçu ce message n'est pas concerné**.
- **Les services** n'ont pas été interrompus.

### Ce qu'on ne sait pas

- **Qui** a téléchargé les copies, et **depuis quand** l'accès était possible.
- **La nature de la faille**.
- **Ce que contenaient les bases** : cela dépend de chaque site. Pour un site WordPress ou une boutique en ligne, une base contient typiquement les comptes des utilisateurs (adresses e-mail, empreintes de mots de passe), les commandes, les messages reçus par formulaire, et parfois des clés d'API ou des mots de passe SMTP enregistrés par des extensions.

### Que faire si vous avez reçu l'e-mail

Les données volées ne sont pas celles d'Infomaniak, ce sont **celles de vos visiteurs et de vos clients**. Au sens du RGPD, c'est en général **vous** le responsable de traitement.

1. **Listez les bases citées** dans l'e-mail et, pour chacune, ce qu'elle contient : comptes, commandes, formulaires, données de santé ou bancaires éventuelles. C'est cela qui détermine la gravité.
2. **Notifiez la CNIL si nécessaire** : une violation de données personnelles doit lui être notifiée dans les **72 heures** après en avoir pris connaissance, sauf si elle ne présente pas de risque pour les personnes. Une notification incomplète peut être complétée ensuite. En cas de doute, notifiez. Si le risque est élevé (mots de passe faibles, données sensibles), **informez aussi les personnes concernées**.
3. **Changez les secrets stockés dans la base** : clés d'API, mots de passe SMTP, jetons de services tiers enregistrés par des extensions. Ils sont en clair dans la plupart des cas.
4. **Faites changer les mots de passe des comptes administrateurs** du site, et activez la double authentification si l'outil le permet. Pour les comptes des visiteurs, les mots de passe sont normalement stockés sous forme d'empreinte ; une réinitialisation forcée se justifie si l'algorithme est ancien (MD5, SHA-1 sans sel).
5. **Changez le mot de passe de l'utilisateur de la base de données** : ce n'est pas forcément nécessaire (il ne figure pas dans la sauvegarde d'une base), mais cela ne coûte rien.
6. **Prévenez vos clients du risque d'hameçonnage** : avec leurs adresses e-mail et l'historique de commandes, un escroc peut écrire des messages très crédibles au nom de votre boutique.
7. **Gardez une trace** : e-mail d'Infomaniak, décisions prises et dates. La CNIL demande de documenter toute violation, même non notifiée.

Si vous n'avez pas reçu l'e-mail, vérifiez votre dossier de courrier indésirable et l'adresse de contact de votre compte avant de conclure que vous n'êtes pas concerné.

## 2. IONOS : accès non autorisé au Public Cloud

### Ce qui est confirmé (par IONOS)

- **Le 2 décembre 2026**, IONOS a confirmé au site allemand Golem que ses systèmes de sécurité avaient identifié **un accès non autorisé à son Public Cloud**.
- IONOS dit avoir **restreint certains services par précaution**, informé les clients concernés et travailler avec les autorités compétentes. L'enquête technique est en cours.
- IONOS ne s'est **pas exprimé sur la méthode**. Un éventuel **vol de données clients** est toujours à l'étude.
- **Les perturbations** ont commencé fin novembre : passerelles VPN et NAT, répartiteurs de charge, plan de contrôle Kubernetes, panneau d'administration du cloud. Au 3 décembre, la région de **Paris (FR/PAR)** était encore indiquée en fonctionnement dégradé (Kubernetes managé et création de ressources), le calcul, le stockage et le réseau étant indiqués comme opérationnels.

### Ce que la presse rapporte, sans confirmation

Selon des médias allemands (Wirtschaft TV, Golem, Heise), des identifiants d'administrateur auraient été volés fin octobre et l'intrusion découverte fin novembre ; les attaquants auraient atteint la gestion des identités et récupéré des **clés pré-partagées de VPN**. IONOS ne l'a pas confirmé. Aucun vol de données clients n'est confirmé à ce jour.

### Que faire si vous utilisez le Public Cloud d'IONOS

1. **Lisez les messages d'IONOS** dans votre espace client et suivez sa page d'état.
2. **Changez les clés pré-partagées** de vos passerelles VPN. Le vol de ces clés n'est pas confirmé, mais IONOS demande lui-même de les renouveler, et une clé de VPN volée ouvre l'accès au réseau privé.
3. **Renouvelez les identifiants d'accès** à l'API et au panneau du cloud (jetons, clés, comptes de service), et vérifiez qu'ils sont protégés par une double authentification.
4. **Vérifiez les journaux** : connexions inhabituelles au panneau, machines ou règles de pare-feu créées sans raison, accès Kubernetes inattendus.
5. **Ne vous fiez pas au seul chiffrement de l'hébergeur** pour les données sensibles : chiffrer les disques et les sauvegardes avec des clés que vous gardez limite ce qu'un accès à l'infrastructure permet de lire.

## Ce que ces deux incidents rappellent

- **Une sauvegarde est une copie complète des données** : elle mérite la même protection que la production, et souvent plus, car elle est moins surveillée. Si votre offre le permet, chiffrez les sauvegardes que vous exportez vous-même.
- **Ne stockez dans la base que ce qui doit y être** : un mot de passe SMTP ou une clé d'API enregistrés en clair par une extension partent avec la base.
- **Sachez qui contacter et quoi faire** avant l'incident : qui décide de notifier la CNIL, qui prévient les clients, où est la liste des secrets à changer.
- **La dépendance à un hébergeur unique** est un risque comme un autre. Les mêmes réflexes valent pour une panne : voir [la panne Microsoft 365 du 12 novembre](/blog/panne-microsoft-365-outlook-12-novembre-2026/).

Pour vérifier qu'un e-mail « de votre hébergeur » vient bien de lui, l'[analyseur d'en-têtes](/outils/en-tetes-email/) montre d'où il a réellement été envoyé.

## À retenir

- Infomaniak : sauvegardes de bases de données de moins de 0,2 % des clients potentiellement téléchargées ; seuls les clients ayant reçu l'e-mail du 4 décembre sont concernés. Ce sont leurs données personnelles : la question de la notification à la CNIL (72 heures) se pose pour eux.
- IONOS : accès non autorisé à des identifiants et à des données de configuration confirmé, méthode et vol de données non confirmés ; changer clés VPN et identifiants.

## Sources

- [Infomaniak, page d'état, 5 décembre 2026 : incident de sécurité sur des sauvegardes de bases de données](https://infomaniakstatus.com/fr/l1jPWM4PEW)
- [IONOS, communiqué du 3 décembre 2026 (en allemand)](https://www.ionos.de/newsroom/news/angriff-durch-cyberkriminelle-bei-ionos-schutzmassnahmen-fuer-kunden-eingeleitet/)
- [IONOS Cloud, page d'état (en anglais)](https://status.ionos.cloud/)
- [Fuites Infos, 5 décembre 2026 : fuite de données dans les sauvegardes des sites hébergés](https://fuitesinfos.fr/article/2026-12-04-infomaniak)
- [DPO Partage, 5 décembre 2026 : bases de données potentiellement téléchargées, vérifications des clients](https://www.dpo-partage.fr/infomaniak-sauvegardes-bases-de-donnees-telechargees-clients-hebergement-web/)
- [Cyberattaque.org, 3 décembre 2026 : IONOS victime d'une cyberattaque, ses infrastructures françaises perturbées](https://www.cyberattaque.org/ionos-victime-dune-cyberattaque-ses-infrastructures-francaises-perturbees/)
- [LeMagIT, Cyberhebdo du 4 décembre 2026](https://www.lemagit.fr/actualites/366655735/Cyberhebdo-du-4-decembre-2026-de-mal-en-pis)
- [CNIL : notifier une violation de données personnelles](https://www.cnil.fr/fr/notifier-une-violation-de-donnees-personnelles)
