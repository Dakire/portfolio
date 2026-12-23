---
title: 'SPF : corriger l’erreur « too many DNS lookups » (limite de 10)'
seoTitle: 'SPF « too many DNS lookups » : corriger l’erreur'
description: 'Un SPF qui dépasse 10 recherches DNS renvoie permerror et ne protège plus rien. Ce qui compte, comment compter, et comment réduire sans casser vos envois.'
summary: 'Chaque service d’envoi ajouté à votre SPF coûte des recherches DNS, et la norme en autorise dix. Au-delà, l’enregistrement entier est en erreur, même pour les serveurs qui y figurent. Voici ce qui compte, et dans quel ordre alléger.'
date: 2026-12-23
category: messagerie
tags: ['SPF', 'DMARC', 'DNS', 'Délivrabilité', 'RFC 7208']
---

Messagerie, newsletter, facturation, support : chaque service demande d'ajouter un `include:` au SPF du domaine. Un jour, un rapport ou un en-tête affiche `spf=permerror`, souvent avec la mention « too many DNS lookups ». Rien n'a changé chez vous ce jour-là ? C'est possible : un fournisseur a pu ajouter une recherche dans son propre enregistrement.

Le [générateur SPF et DMARC](/outils/generateur-spf-dmarc/) du site compte ces recherches, y compris celles cachées dans les `include:`.

## En bref

- Un SPF a droit à **10 recherches DNS**, sous-enregistrements compris.
- Au-delà, le résultat est `permerror` : le SPF **ne valide plus aucun envoi**, même légitime.
- `ip4`, `ip6` et `all` ne coûtent rien. `include`, `a`, `mx`, `ptr`, `exists` et `redirect` coûtent chacun une recherche.
- Commencez par **retirer les services que vous n'utilisez plus**.

## Ce qui compte dans les dix

| Terme              | Recherches                               |
| ------------------ | ---------------------------------------- |
| `include:domaine`  | 1, plus toutes celles du SPF inclus      |
| `redirect=domaine` | 1, plus toutes celles du SPF visé        |
| `a`, `mx`          | 1 chacun                                 |
| `exists:`          | 1                                        |
| `ptr`              | 1, et la norme déconseille de l'utiliser |
| `ip4:`, `ip6:`     | 0                                        |
| `~all`, `-all`     | 0                                        |

La règle vient de la [RFC 7208, section 4.6.4](https://www.rfc-editor.org/rfc/rfc7208#section-4.6.4). Deux autres limites y figurent et surprennent plus souvent :

- un `mx` ne doit pas mener à plus de dix serveurs de messagerie ;
- la norme recommande de ne tolérer que **deux recherches sans réponse** : au-delà, c'est aussi `permerror`.

Enfin, un `include:` vers un domaine qui n'a pas, ou plus, de SPF met à lui seul tout l'enregistrement en erreur. Un ancien prestataire disparu suffit.

## Compter à la main

```text
nslookup -type=TXT exemple.fr
```

Repérez la ligne `v=spf1`, puis recommencez pour chaque domaine cité après `include:`, et pour ceux qu'ils citent à leur tour. C'est ce comptage en cascade qui rend l'exercice pénible : trois `include:` visibles peuvent en cacher six autres.

## Réduire, dans cet ordre

1. **Retirer les services abandonnés.** L'ancien outil de newsletter ou l'ancienne messagerie d'avant migration restent souvent là des années. Vérifiez dans les rapports DMARC qu'ils n'envoient plus rien.
2. **Supprimer les doublons.** `mx` est inutile si vos serveurs de réception n'envoient pas de courrier, ce qui est le cas courant avec Microsoft 365 et Google Workspace, déjà couverts par leur `include:`.
3. **Remplacer `a` et `mx` par `ip4:`** pour un serveur à vous dont l'adresse est fixe.
4. **Donner un sous-domaine aux envois en masse.** Une newsletter envoyée depuis `news.exemple.fr` a son propre SPF, donc ses propres dix recherches. C'est aussi une bonne séparation des réputations.

### Et « aplatir » le SPF ?

L'aplatissement remplace les `include:` par la liste des adresses IP du moment. Le compteur retombe à zéro, mais ces adresses changent sans préavis chez les grands fournisseurs. Sans mise à jour automatique, des envois légitimes finissent par échouer. À garder pour les cas où les quatre étapes précédentes n'ont pas suffi.

## Les autres erreurs qui donnent permerror

- **Deux enregistrements `v=spf1`** sur le même nom. Il n'en faut qu'un : fusionnez-les.
- **Une faute de frappe** dans un mécanisme (`ipv4:` au lieu de `ip4:`).
- **Une chaîne mal coupée.** Un TXT de plus de 255 caractères est découpé en plusieurs chaînes, recollées **sans espace**. S'il en manque un à la jonction, deux termes fusionnent.

## Après la correction

Attendez l'expiration du TTL, puis envoyez un message vers une boîte externe et [lisez ses en-têtes](/blog/lire-en-tetes-email-received-spf-dkim-dmarc/) : `spf=pass` doit apparaître. Si DMARC est en place, DKIM a pu maintenir vos envois pendant la panne du SPF. C'est une bonne raison de configurer les deux : voir [SPF, DKIM et DMARC](/blog/spf-dkim-dmarc-expliques/).

Profitez-en pour relire votre DMARC. La [RFC 9989](https://www.rfc-editor.org/rfc/rfc9989), publiée en mai 2026, a retiré la balise `pct`, qui appliquait la politique à un pourcentage des messages. Un ancien enregistrement reste lisible, mais ne comptez plus sur cette balise pour un déploiement progressif.

## Sources

- [RFC 7208 : SPF, limites de recherches DNS](https://www.rfc-editor.org/rfc/rfc7208#section-4.6.4)
- [RFC 9989 : DMARC](https://www.rfc-editor.org/rfc/rfc9989)
