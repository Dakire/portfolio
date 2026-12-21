---
title: 'Décoder un jeton JWT : ce qu’il contient et ce qu’il ne prouve pas'
seoTitle: 'Décoder un jeton JWT : lire, vérifier, éviter les pièges'
description: 'Structure d’un JWT (en-tête, charge utile, signature), champs exp, iat, aud, et pourquoi décoder un jeton ne suffit jamais à lui faire confiance.'
summary: 'Un JWT se lit sans clé : c’est du Base64url, pas du chiffrement. Comment le décoder, lire ses dates d’expiration, et les vérifications qu’une application doit faire avant de croire ce qu’il contient.'
date: 2026-12-21
category: securite
tags: ['JWT', 'OAuth', 'Base64', 'Authentification', 'Sécurité', 'API']
---

Une API répond « 401 Unauthorized », un utilisateur reste bloqué à la connexion d'une application d'entreprise, un script n'arrive plus à appeler Microsoft Graph : bien souvent, la réponse est écrite dans le **jeton JWT** envoyé avec la requête. Encore faut-il savoir le lire. Le [décodeur JWT de l'encodeur/décodeur](/outils/encodeur-decodeur/) du site le fait dans votre navigateur, sans rien envoyer.

## En bref

- Un JWT (RFC 7519) est fait de **trois parties encodées en Base64url**, séparées par des points : en-tête, charge utile, signature.
- Les deux premières se lisent **sans aucune clé** : un JWT signé n'est **pas chiffré**.
- Décoder un jeton dit ce qu'il **prétend** ; seule la **vérification de la signature** (et des dates, de l'émetteur, du public visé) dit s'il faut le croire.

## Anatomie d'un jeton

Voici un jeton d'exemple, signé avec une clé de démonstration :

```text
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0MiIsIm5hbWUiOiJDYW1pbGxlIE1hcnRpbiIsInJvbGUiOiJzdXBwb3J0IiwiaWF0IjoxNzk4MTU2ODAwLCJleHAiOjE3OTgxNjA0MDB9.s4JinHrrJ2gqoCN-3h1_51pUuyhwssNb8uPyRMifE8Q
```

**1. L'en-tête** (avant le premier point) se décode en :

```json
{ "alg": "HS256", "typ": "JWT" }
```

`alg` indique l'algorithme de signature : ici HMAC-SHA256, avec une clé secrète partagée. On rencontre aussi `RS256` (RSA) et `ES256` (ECDSA), où l'émetteur signe avec sa clé privée et chacun vérifie avec sa clé publique.

**2. La charge utile** (entre les deux points) :

```json
{
  "sub": "42",
  "name": "Camille Martin",
  "role": "support",
  "iat": 1798156800,
  "exp": 1798160400
}
```

**3. La signature** (après le second point) : des octets binaires, encodés eux aussi en Base64url. Ils ne se « décodent » pas en texte.

Le Base64url (RFC 4648, section 5) est un Base64 où `+` et `/` deviennent `-` et `_`, sans `=` final : le jeton peut ainsi circuler dans une URL ou un en-tête HTTP.

## Les champs à lire en premier

La RFC 7519 définit des champs standard (les _registered claims_) :

| Champ | Sens              | Ce qu'on vérifie en dépannage                          |
| ----- | ----------------- | ------------------------------------------------------ |
| `exp` | date d'expiration | le jeton est-il périmé ?                               |
| `nbf` | pas valable avant | l'horloge du serveur est-elle en avance ou en retard ? |
| `iat` | date d'émission   | depuis quand le jeton circule-t-il ?                   |
| `iss` | émetteur          | vient-il du bon fournisseur d'identité (bon tenant) ?  |
| `aud` | public visé       | est-il destiné à cette API, ou à une autre ?           |
| `sub` | sujet             | quel utilisateur ou quelle application ?               |

Les dates sont des **secondes** écoulées depuis le 1er janvier 1970 UTC (et non des millisecondes, comme en JavaScript). Dans l'exemple, `iat` = 1798156800 correspond au 25 décembre 2026 à 00:00 UTC, et `exp` arrive une heure plus tard. Un écart de quelques minutes entre `nbf`, `exp` et l'heure du serveur suffit à provoquer des refus : vérifiez la synchronisation NTP avant de soupçonner l'application.

Les jetons Microsoft Entra ID ajoutent des champs utiles comme `tid` (identifiant du tenant), `scp` (permissions déléguées) ou `roles` (permissions d'application) : un 403 sur Microsoft Graph s'explique souvent par une permission absente de ces listes.

## Décoder n'est pas vérifier

N'importe qui peut fabriquer un jeton qui affiche `"role": "admin"` : il suffit d'encoder le JSON voulu. Ce qui le rend digne de confiance, c'est la signature, et elle ne vaut que si l'application la vérifie correctement. La RFC 8725 (bonnes pratiques JWT) insiste sur quelques points :

- **Imposer la liste des algorithmes acceptés** côté serveur, au lieu de croire le champ `alg` du jeton. Sinon, un jeton annonçant `"alg": "none"` (aucune signature) ou passant de `RS256` à `HS256` peut être accepté par une bibliothèque mal configurée.
- **Contrôler `iss` et `aud`**, pas seulement la signature : un jeton valide émis pour une autre application ne doit pas ouvrir la vôtre.
- **Contrôler `exp` et `nbf`**, avec une tolérance de quelques secondes au plus.

## Ne rien mettre de secret dedans

Puisque la charge utile est lisible par quiconque intercepte ou reçoit le jeton, elle ne doit contenir ni mot de passe, ni donnée sensible. Si le contenu doit rester confidentiel, il faut un JWT **chiffré** (JWE, RFC 7516), reconnaissable à ses **cinq** parties au lieu de trois.

Et un jeton valide est un laissez-passer : ne collez pas un jeton de production dans un outil en ligne qui l'envoie à un serveur. Le décodeur de ce site travaille entièrement dans le navigateur ; ailleurs, vérifiez-le avant de vous en servir.

## Méthode de dépannage

1. Récupérez le jeton (en-tête `Authorization: Bearer …` dans les outils de développement du navigateur, ou journaux de l'application).
2. Décodez-le et lisez `exp`, `nbf`, `iss`, `aud`.
3. Comparez avec ce qu'attend l'API (bon tenant, bonne audience, bonnes permissions).
4. Si tout est cohérent mais que la signature est refusée : clé de signature renouvelée côté fournisseur, cache de clés publiques (JWKS) périmé, ou algorithme non autorisé.

## Sources

- [RFC 7519 : JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519)
- [RFC 8725 : bonnes pratiques JWT](https://www.rfc-editor.org/rfc/rfc8725)
- [RFC 4648 : encodages Base16, Base32 et Base64](https://www.rfc-editor.org/rfc/rfc4648)
- [Microsoft : référence des jetons d'accès Microsoft Entra](https://learn.microsoft.com/fr-fr/entra/identity-platform/access-token-claims-reference)
