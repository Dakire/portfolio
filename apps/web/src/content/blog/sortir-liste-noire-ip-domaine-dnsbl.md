---
title: 'IP ou domaine sur liste noire : vérifier, corriger, demander le retrait'
seoTitle: 'IP ou domaine sur liste noire : comment en sortir'
description: 'Vos mails sont refusés à cause d’une liste noire (DNSBL) ? Lire le rejet, trouver la cause, corriger, puis demander le retrait dans le bon ordre.'
summary: 'Demander son retrait avant d’avoir trouvé la cause ne sert à rien : l’adresse revient sur la liste, et les demandes suivantes passent moins bien. La méthode, la lecture d’un résultat, et les listes dont la présence est normale.'
date: 2026-12-23
category: messagerie
tags: ['DNSBL', 'Liste noire', 'Délivrabilité', 'Spamhaus', 'SMTP']
---

Un correspondant ne reçoit plus vos messages, et le rejet cite une adresse IP et le nom d'une liste. Les listes noires (DNSBL) recensent les adresses IP et les domaines vus en train d'envoyer du spam, et beaucoup de serveurs de messagerie les consultent avant d'accepter un message.

Le [vérificateur de listes noires](/outils/verificateur-liste-noire/) du site interroge treize listes, pour une adresse IP ou un domaine.

## En bref

- Le **message de rejet** nomme la liste qui compte. Les autres sont secondaires.
- **Corrigez la cause avant de demander le retrait**, sinon l'adresse revient.
- Être sur une liste de type **PBL** est normal pour une connexion internet classique.
- Chez Spamhaus, le retrait est **gratuit** : une offre payante est une arnaque.

## 1. Lire le rejet

```text
550 5.7.1 Service unavailable; client host [203.0.113.25] blocked using bl.example.org
```

Deux informations suffisent : **l'adresse bloquée** et **la liste**. Vérifiez d'abord que l'adresse est la vôtre. Avec Microsoft 365, Google Workspace ou un hébergement mutualisé, c'est celle d'un serveur partagé par d'autres clients : c'est au fournisseur d'agir, transmettez-lui le rejet complet.

## 2. Vérifier sans se tromper

Une liste se consulte par le DNS : on inverse l'adresse et on ajoute le nom de la liste.

```text
nslookup 25.113.0.203.bl.example.org
```

- Une réponse en `127.0.0.x` : l'adresse est listée.
- « Domaine inexistant » : elle ne l'est pas.
- Une réponse en `127.255.255.x` chez Spamhaus : **ce n'est pas une inscription**, mais un refus de répondre, par exemple parce que la question passe par un résolveur public comme celui de Google ou de Cloudflare.

Ce dernier cas produit de fausses alertes dans des outils qui confondent toute réponse avec une inscription. Pour Spamhaus, utilisez [leur page de vérification](https://check.spamhaus.org/).

## 3. Trouver la cause

| Situation                           | Où chercher                                                 |
| ----------------------------------- | ----------------------------------------------------------- |
| Serveur de messagerie à vous        | file d'attente anormale, compte piraté, relais ouvert       |
| Connexion internet de l'entreprise  | poste infecté qui envoie directement sur le port 25         |
| Site web                            | formulaire de contact sans protection, extension piratée    |
| Domaine listé (et non l'adresse IP) | lien vers un site compromis, campagne vers une base achetée |
| Adresse IP reçue récemment          | envois de l'ancien locataire de l'adresse                   |

Pour une connexion d'entreprise, bloquer le port 25 en sortie pour tous les postes, sauf le serveur de messagerie, règle le problème et indique le coupable dans les journaux du pare-feu.

## 4. Demander le retrait

Une fois la cause corrigée, passez par la page officielle de la liste. Quelques règles chez Spamhaus :

- **CSS et XBL** : demande en ligne. Une inscription CSS expire d'elle-même, en général trois jours après le dernier spam détecté.
- **SBL** : la demande passe par le service « abuse » de votre fournisseur d'accès ou d'hébergement.
- **PBL** : cette liste recense les plages qui ne doivent pas envoyer de courrier en direct. Ne demandez un retrait que si vous exploitez un serveur de messagerie à cette adresse. Sinon, envoyez par le relais SMTP de votre fournisseur.

Certaines petites listes n'offrent aucun retrait manuel ou en vendent un « express ». Avant de payer, demandez-vous si un seul de vos correspondants l'utilise : le rejet de l'étape 1 donne la réponse.

## 5. Éviter le retour

1. Publiez un [SPF, un DKIM et un DMARC](/blog/spf-dkim-dmarc-expliques/) corrects.
2. Donnez à votre serveur un nom inverse (PTR) cohérent avec son nom.
3. Activez la double authentification sur les comptes de messagerie : un compte piraté est une cause classique.
4. Surveillez votre adresse quelques semaines après le retrait.

Aucune liste ne ressort et vos messages arrivent quand même en spam ? Le problème est ailleurs : suivez la [méthode de diagnostic complète](/blog/delivrabilite-diagnostiquer-mails-spam-rejetes/).

## Sources

- [RFC 5782 : fonctionnement des listes DNS](https://www.rfc-editor.org/rfc/rfc5782)
- [Spamhaus : utilisation des listes et codes de retour](https://check.spamhaus.org/faqs/dnsbl-usage/)
- [Spamhaus : liste CSS](https://check.spamhaus.org/faqs/combined-spam-sources-css/)
- [Spamhaus : Policy Blocklist (PBL)](https://www.spamhaus.org/blocklists/policy-blocklist/)
