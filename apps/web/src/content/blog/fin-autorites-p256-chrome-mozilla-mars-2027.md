---
title: 'Fin de P-256 : Chrome bloquera les chaînes de certificats P-256 le 15 mars 2027'
seoTitle: 'Fin de P-256 : Chrome bloque ces certificats en 2027'
description: 'Dès le 15 mars 2027, Chrome refusera les certificats émis par une autorité à clé P-256 ; Firefox s’en éloigne aussi. Qui est touché, comment vérifier.'
summary: "Le 3 décembre 2026, Google a annoncé que Chrome cessera de faire confiance aux autorités de certification à clé ECDSA P-256 le 15 mars 2027. Environ un quart des certificats en cours dépendent d'une telle autorité. Mozilla s'éloigne aussi de P-256, sans date. Ce qui change, ce qui ne change pas, et comment vérifier vos sites."
date: 2026-12-07
severity: warning
category: securite
tags: ['TLS', 'Certificats', 'Chrome', 'Firefox', 'Post-quantique']
---

_Article rédigé le 7 décembre 2026, à partir des annonces de Google, du Chrome Root Program, de Mozilla, de Let's Encrypt, de Google Trust Services et des agences américaines. Sources en fin d'article._

En une semaine, la courbe elliptique **P-256** (aussi appelée secp256r1 ou prime256v1), l'une des plus utilisées du Web, est passée du statut de choix par défaut à celui d'algorithme à abandonner. Chrome a fixé une date : **le 15 mars 2027**. Mais attention au raccourci « fin des certificats P-256 » : ce que Chrome va bloquer, ce sont les **autorités de certification** à clé P-256, pas (encore) la clé de votre site.

Pour savoir en une minute si un site est concerné : le [vérificateur P-256](/outils/verificateur-p256/) lit la chaîne de certificats qu'il envoie et signale toute autorité P-256.

## Ce qui s'est passé

- **2 décembre 2026** : la NSA appelle les propriétaires de systèmes de sécurité nationale à accélérer « immédiatement » leur passage à la cryptographie post-quantique. Elle évoque des découvertes, assistées par l'IA et communiquées en privé au gouvernement américain, qui concernent « certains systèmes cryptographiques actuellement utilisés ». Le même jour, une déclaration commune de l'ONCD, de la NSA et de la CISA affirme que ces avancées ne représentent pas « une menace immédiate et généralisée ». **Aucun algorithme n'est nommé publiquement.**
- **3 décembre 2026** : Google annonce que Chrome cessera de faire confiance aux autorités à clé P-256. Mozilla publie le même jour son plan de transition. Let's Encrypt et Google Trust Services détaillent leurs choix.

Aucune annonce ne fait état d'une attaque pratique publique contre P-256. Chrome ne mentionne pas l'avis de la NSA ; Mozilla, si, et parle d'une avancée importante en cryptanalyse classique d'au moins un système à clé publique très déployé, sans en connaître la nature exacte.

## La règle de Chrome

D'après le message du Chrome Root Program :

- à partir du **15 mars 2027 à 00:00 UTC**, dans **Chrome 164 et suivants** ;
- Chrome bloquera les certificats TLS qui mènent à une racine de son magasin (le Chrome Root Store) **si un certificat d'autorité de la chaîne a une clé ECDSA P-256** : racine, intermédiaire ou certificat croisé ;
- quelle que soit la date d'émission ou d'expiration du certificat : **pas de période de grâce** ;
- l'utilisateur verra une **page d'alerte plein écran**, comme pour un certificat invalide.

Les chiffres donnés par Google au 2 décembre : environ **330 autorités intermédiaires et 3 racines**, exploitées par 8 organisations, soit à peu près **25 % des certificats TLS en cours de validité** reconnus par Chrome. Plus de 99 % de ces certificats expiraient de toute façon avant l'échéance : le vrai sujet, ce sont **les renouvellements**. Google le dit explicitement : un certificat de 90 jours émis par une autorité P-256 à partir du **15 décembre 2026** sera encore valable le 15 mars et cessera de fonctionner dans Chrome avant son expiration.

Google prévient aussi que la date **pourrait être avancée**, et que d'autres algorithmes, y compris les clés des certificats de site, pourraient être restreints avec un préavis plus court. Les autorités sont invitées à cesser dès maintenant d'émettre depuis une autorité P-256 et à passer à **P-384 ou RSA d'au moins 3 072 bits** (conformes à la suite CNSA 1.0).

## Ce qui n'est pas concerné (pour l'instant)

| Situation                                                    | Bloquée le 15 mars 2027 ?                |
| ------------------------------------------------------------ | ---------------------------------------- |
| Certificat du site P-256, émis par une autorité P-384 ou RSA | Non (mais Chrome conseille d'en changer) |
| Certificat du site P-384 ou RSA, émis par une autorité P-256 | **Oui**                                  |
| Chaîne qui remonte à l'une des 3 racines P-256               | **Oui**                                  |
| Autorité interne d'entreprise (hors Chrome Root Store)       | Non visée par cette règle                |
| Échange de clés TLS en P-256 (ECDHE)                         | Non visé par la règle de Chrome          |

La règle porte sur les **signatures** de la chaîne de certificats, pas sur l'échange de clés de la connexion. Google recommande néanmoins d'activer l'échange de clés hybride post-quantique **X25519MLKEM768** et de migrer les clés de serveur hors de P-256.

## Et Firefox ?

Mozilla n'a **pas fixé de date**. Son annonce du 3 décembre prévoit :

- dans l'échange de clés, Firefox garde la préférence pour l'hybride X25519MLKEM768 (déjà utilisé, selon Mozilla, par 52 % des connexions TLS lancées par Firefox) et, à défaut, placera **P-384 avant X25519 et P-256** ;
- dans la PKI du Web, Mozilla « étudie des mesures transitoires pour s'éloigner de cryptosystèmes plus faibles comme P-256 », et se coordonnera avec les autorités concernées avant de publier un plan ;
- d'autres précisions sur l'authentification post-quantique sont annoncées « dans les prochaines semaines ».

Autrement dit : Chrome a une échéance ferme, Firefox suivra probablement, mais rien n'est daté.

## Qui est touché ?

Google ne nomme pas les autorités. Les grandes lignes, d'après leurs propres annonces :

- **Let's Encrypt n'est pas touché** : ses racines et intermédiaires ECDSA utilisent des clés de 384 bits. Il recommande désormais aux clients ACME de demander par défaut des clés de site **P-384** (ECDSA) ou **RSA 3 072 bits**, et pourrait agrandir ses intermédiaires RSA (2 048 bits aujourd'hui).
- **Google Trust Services** suspend temporairement ses émissions ECDSA jusqu'au déploiement d'intermédiaires P-384, révoquera tous ses intermédiaires P-256 sous 90 jours, et émet par défaut en RSA.
- Selon l'analyse de Ryan Hurst, les **trois racines P-256** du Chrome Root Store sont Amazon Root CA 3, GlobalSign ECC Root CA – R4 et e-Szigno Root CA 2017.

En pratique, le risque se concentre sur les certificats que **vous ne gérez pas vous-même** : CDN, équilibreurs de charge et services cloud, plateformes SaaS sur votre domaine, appliances. Le 7 décembre, les chaînes servies par www.google.com et github.com passaient encore toutes deux par un intermédiaire P-256 : le problème n'est pas marginal, et il ne disparaît que lorsque l'autorité change de chaîne.

## Que faire

1. **Inventoriez** tous vos noms publics : site, sous-domaines, webmail, extranet, API, et ce qui est servi par un CDN ou un prestataire. Chacun peut avoir sa propre chaîne.
2. **Vérifiez chaque nom** avec le [vérificateur P-256](/outils/verificateur-p256/), ou en ligne de commande (OpenSSL 3) :

   ```bash
   openssl s_client -connect exemple.fr:443 -servername exemple.fr -showcerts </dev/null 2>/dev/null \
     | awk '/BEGIN CERTIFICATE/,/END CERTIFICATE/' > chaine.pem
   openssl crl2pkcs7 -nocrl -certfile chaine.pem | openssl pkcs7 -print_certs -text -noout \
     | grep -E "Subject:|Issuer:|Public-Key:|NIST CURVE"
   ```

   Une ligne `NIST CURVE: P-256` sous un certificat d'autorité (pas le premier, celui du site) signale une chaîne concernée.

3. **Si un prestataire gère le certificat** (hébergeur, CDN, cloud) : demandez-lui **par écrit** quand il change de chaîne et si les certificats déjà émis seront réémis avant le 15 mars 2027.
4. **Si vous gérez le certificat** avec un client ACME : vérifiez qu'aucune option ne force une chaîne précise (`preferred-chain`) ni un type de clé obsolète, et demandez une clé P-384 au prochain renouvellement (`certbot --key-type ecdsa --elliptic-curve secp384r1`, ou `acme.sh --keylength ec-384`).
5. **Cherchez les intermédiaires figés** : fichiers de chaîne maintenus à la main, certificats épinglés dans une application mobile, un logiciel ou un objet connecté. Un changement de chaîne peut casser ces clients-là, testez-les avant l'échéance.
6. **Relancez la vérification après chaque renouvellement** jusqu'en mars : avec des certificats de 90 jours ou moins, l'état d'un site change vite.

Pour le contexte sur le raccourcissement des certificats, qui rend l'automatisation indispensable, voir [les certificats TLS à 200, 100 puis 47 jours](/blog/certificats-tls-duree-de-vie-200-100-47-jours/).

## À retenir

- Le **15 mars 2027**, Chrome 164 bloquera toute chaîne qui contient une **autorité** à clé P-256 ; la clé de votre site, elle, n'est pas visée pour l'instant.
- Environ **un quart** des certificats en cours sont concernés ; le danger porte surtout sur les **renouvellements** à partir du 15 décembre 2026.
- **Firefox** s'éloigne aussi de P-256, sans date.
- Vérifiez chaque nom public, exigez une date de vos prestataires, et visez **P-384 ou RSA 3 072** pour vos prochains certificats.

## Sources

- [Google, 3 décembre 2026 : Keeping HTTPS connections safe in Chrome](https://blog.google/security/keeping-https-connections-safe-in-chrome/)
- [Chrome Root Program, liste publique du CCADB : blocage des chaînes avec une autorité P-256](https://groups.google.com/a/ccadb.org/g/public/c/E4M_IG6VT_o)
- [Mozilla, 3 décembre 2026 : transition post-quantique](https://blog.mozilla.org/en/mozilla/post-quantum-transition/)
- [Let's Encrypt, 3 décembre 2026 : algorithmes cryptographiques](https://letsencrypt.org/2026/12/03/crypto-algorithms)
- [Google Trust Services : autorités d'émission par défaut, décembre 2026](https://developers.google.com/public-key-infrastructure/updates/december2026-issuing-ca-defaults)
- [CISA, ONCD et NSA, 2 décembre 2026 : déclaration commune](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities)
- [NSA, 2 décembre 2026 : appel à une transition immédiate vers le post-quantique](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/)
- [Ryan Hurst : analyse des autorités P-256 concernées](https://unmitigatedrisk.com/2026/12/why-your-ca-is-about-to-have-a-busy-december/)
- [Cloud Security Alliance : note de recherche sur la fin de confiance de Chrome envers P-256](https://labs.cloudsecurityalliance.org/research/csa-research-note-chrome-p256-ca-distrust-pki-dependency-202/)
- [The Register, 4 décembre 2026](https://www.theregister.com/security/2026/12/04/google-mozilla-kicking-out-p-256-in-wake-of-mystery-cryptographic-algo-weakness/5314707)
