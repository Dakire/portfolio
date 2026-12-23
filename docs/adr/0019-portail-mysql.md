# ADR 0019 : l'espace client passe de SQLite à MySQL

**Statut** : accepté (2026-12-23). Remplace le choix de SQLite de l'[ADR 0004](0004-portail-symfony-sqlite.md).

**Contexte.** SQLite avait été retenu quand l'hébergement n'offrait aucune base. L'offre actuelle en inclut cinq (MySQL 8.4). L'espace client va porter des paiements et des licences : un fichier unique sur un hébergement mutualisé, au stockage peut-être partagé en réseau, supporte mal les écritures simultanées et ne se sauvegarde que par FTP.

**Décision.**

- MySQL 8.4 devient la base de l'espace client, avant l'ouverture de la boutique. Le site et `apps/api` n'ont toujours pas besoin de base.
- La bascule se fait par un bouton de `/admin/maintenance` : migrations, copie dans une transaction, relecture et comparaison ligne à ligne, puis marqueur `private/portal/base-mysql`. SQLite est verrouillée en écriture pendant l'opération et son fichier n'est jamais modifié.
- Tant que le marqueur n'existe pas, rien ne change. Une fois posé, un bloc `mysql` incomplet arrête l'espace client au lieu de revenir en silence à d'anciennes données.
- Comparaison des textes binaire (`utf8mb4_bin`), comme SQLite : avec le classement usuel de MySQL, « josé@ » et « jose@ » désigneraient le même compte.
- Les migrations gardent les deux écritures ; la CI lance la suite sur les deux moteurs. SQLite reste la base de développement et de test par défaut.

**Conséquences.** L'espace client dépend d'un second serveur : s'il ne répond pas, il est indisponible, mais pas le site. Revenir à SQLite reste possible en retirant le marqueur, au prix de ce qui a été enregistré depuis.
