# PROGRESS

Journal des changements, du plus récent au plus ancien, précédé de ce qui reste à faire. Les versions antérieures de ce fichier sont dans l'historique git.

## Reste à faire

### Guillaume, pour ouvrir la boutique

- Créer la micro-entreprise début janvier 2027 (gratuit, formalites.entreprise.gouv.fr) ; ouvrir Abby ou Tiime (formule gratuite).
- Générer la clé de signature des licences et l'ajouter à `private/portal.php` (`licence_key`, commande dans [docs/licences.md](docs/licences.md)) ; la garder dans le gestionnaire de mots de passe. Sans elle, `/espace/api/licence/cle-publique` répond 503.
- Compte Paddle sandbox : produits et prix, destination de notification `https://grichard.eu/espace/webhooks/paddle` et son secret (`paddle_webhook_secret`).
- Relire les fiches produit (fonctions marquées « à préciser »), les CGV, le remboursement et la licence ; ajouter le SIRET dès l'immatriculation.
- Intégrer `packages/licence` dans les produits (hors de ce dépôt) et passer le bot Slack de Stripe à Paddle.

### Dans le dépôt, une fois Paddle configuré

Feuille de route : [docs/boutique.md](docs/boutique.md).

- Prix Paddle dans `apps/portal/config/paddle_prices.php`.
- Boutons d'achat (Paddle.js en surimpression, `customData.user_id`) sur les fiches et dans l'espace client ; domaines de Paddle dans la CSP (`htaccess.mjs`, `.htaccess` du portail).
- Achat de bout en bout en sandbox (licence, renouvellement, remboursement).
- Ouverture : `SHOP_OPEN = true`, préfixes retirés d'`EXCLUDED`, lien « Boutique » au menu, contrat d'URL et sitemap ; aperçu privé `/espace/boutique` retiré ou réservé à l'administrateur.

### Questions ouvertes

- Boutique : apps Shopify (App Store ou sur mesure), rappel de renouvellement des abonnements annuels par Paddle (annoncé par les CGV, à vérifier).
- Portfolio : disponibilité réelle (aucun indicateur affiché sans réponse), captures des réalisations qui n'en ont pas, dépôt `MSG-EML-To-PDF-With-Attachments` à passer en public ou non.

## 25 décembre 2026 : livraisons rapides, mises à jour et gros fichiers

- Demandes de support dans l'espace client : page « Support » pour les clients, `/admin/support` pour y répondre (statuts, notes internes), e-mail à chaque message dans les deux sens ([docs/portail.md](docs/portail.md)). Pièces jointes : images, PDF et textes, 3 par message, 5 Mo chacune. Pas de réponse par e-mail.
- Livraisons plus rapides : seuls les fichiers dont le contenu a changé sont envoyés, avec reprise après une coupure ([docs/deploiement.md](docs/deploiement.md)). Espace client : 10 minutes pour la première livraison, qui crée la liste, puis 16 à 32 s. Site : 7 à 17 s d'ordinaire, 3 min 24 s quand Astro ou Preact change (660 fichiers).
- Espace client livré avec la nouvelle apparence, puis avec ses mises à jour et la nouvelle police.
- Gros fichiers (convertisseur CSV/JSON, comparateur de textes, beautifier) : au-delà de 3 000 lignes ou 250 000 caractères, seul le début du fichier ouvert est affiché, en lecture seule ; il est traité en entier. Chromium 161 figeait la page 18 s sur 40 000 lignes, contre 0,1 s désormais ; vérifié en ligne.
- Espace client contrôlé par Guillaume : connexion, SPF, DKIM et DMARC valides sur un e-mail reçu ; ancienne base SQLite supprimée.
- E-mails mis en forme aux couleurs du site (six de l'espace client, un du formulaire de contact), avec leur version texte, sans image ni suivi ; affirmations comparées au code et corrigées.
- Contenu relu en entier (54 articles, en français et en anglais, pages, outils) et vérifié à la source : seize articles corrigés ou complétés avec leur date de mise à jour (SMTP AUTH reporté à fin janvier 2027, failles OpenSSH, TeamCity et PHP exploitées, Java, Crédit Mutuel Arkéa, Infomaniak et IONOS, fin effective de la 2G, Postmaster Tools, DMARC RFC 9989…), liens morts remplacés, parcours aligné sur le site et les deux CV (TIXIA en septembre 2023, stage chez Tibco du 27 au 29 mars 2019, lycée de 2017 à 2020), capture du portfolio refaite.
- GitHub Actions : tests navigateur répartis sur trois machines, cache des paquets PHP, navigateur allégé.
- Base MySQL sauvegardée par OVH chaque jour à 4 h 45 (constaté par Guillaume).
- Dépendances à jour : Astro 7.5, Preact 11.3, Vite 8.4, IBM Plex Mono ; Doctrine DBAL 4.6, ORM 3.8 et DoctrineBundle 3.4 ; PHPUnit 13.5.5 ; actions GitHub (setup-node 7.2, setup-php 2.41, CodeQL 4.39.7) ; Playwright 1.66, Lucide 1.95 et outils de l'ancien site ; lefthook 2 ; SDK Claude 1.x (générateur d'articles, essayé avec des réponses simulées, sans appel réel).
- Build passé de Node 22 à Node 24 (maintenu jusqu'en avril 2028) : `.nvmrc`, `node-version` des workflows et `@types/node` se changent ensemble ; Dependabot ne propose plus de version majeure de `@types/node` seule.
- Onze alertes CodeQL d'octobre et novembre corrigées (tests, scripts de fabrication et ancien site ; rien dans les pages en ligne) : textes nettoyés et échappés plus strictement, fichiers générés inchangés.
- Ancien site (référence, hors ligne) : noms accessibles du logo et du choix de langue corrigés.

## 24 décembre 2026 : nouvelle direction artistique, « la baie de brassage »

Décision et règles : [ADR 0020](docs/adr/0020-baie-de-brassage.md).

- Accueil refait autour d'une baie de brassage : cinq domaines reliés par des câbles aux réalisations. Une couleur par domaine, reprise dans tout le site.
- Archivo remplace Geist ; un seul bord gauche ; numéros, tickets, sur-titres et filets épais décoratifs retirés.
- Blog en lignes compactes (12 700 → 8 500 px de haut à 1440 px) ; Outils : catégories juste sous la recherche ; téléphone : en-tête sur une ligne.
- Espace client : même apparence, pages simples en carte centrée. Livré le 25 décembre 2026.
- Partage et SEO : images de partage refaites, dont `/og-image.png` qui datait d'un ancien thème ; titre de la page Blog explicite ; fil d'Ariane structuré sur l'index du blog ; domaines d'expertise en anglais sur les pages anglaises.

## 23 décembre 2026 : menu allégé

- Cinq entrées au lieu de huit : Profil (À propos, Parcours, Compétences), Réalisations, Blog, Outils, Cheatsheets.
- Sous-menu Outils : 14 liens au lieu de 22 (six catégories, six accès directs, tous les outils, terminal). Le terminal quitte la barre et entre dans le pied de page.
- Clavier : les sous-menus s'ouvrent par un bouton ; Tab ne traverse plus toute la liste des outils.
- Espace client : gestion des utilisateurs (`/espace/admin/utilisateurs`), invitation par e-mail, désactivation et réactivation ([docs/portail.md](docs/portail.md)).
- Espace client passé à MySQL 8.4 le 24 décembre 2026 ([ADR 0019](docs/adr/0019-portail-mysql.md)) : bascule faite depuis `/espace/admin/maintenance`, données copiées et comparées ligne à ligne.

## 22 décembre 2026 : lisibilité et navigation sur toutes les pages

Mesuré sur 16 gabarits à 1440, 768 et 375 px.

- Lignes de texte ramenées à environ 80 caractères (jusqu'à 170 avant) ; texte des articles à 18 px, titres d'article moins lourds, plus de texte sous 13 px hors en-tête et schémas.
- Cheatsheet PowerShell M365 : la page ne déborde plus en largeur sur mobile.
- Fil d'Ariane sur une seule ligne sur mobile ; sommaire d'article sous l'en-tête fixe (il passait dessous), partie en cours marquée.
- « Haut de page » : flottant sur les pages longues, dans le pied de page sinon.
- Blog : accès par mois, liste plus dense sur mobile (23,4 → 16,7 écrans) ; articles voisins plus visibles ; « autres réalisations » différentes sur chaque page.
- Pied de page sur fond distinct, deux colonnes sur téléphone.
- Nouvel outil : testeur de mot de passe (`/outils/force-mot-de-passe/`), analyse locale, et recherche de fuites Have I Been Pwned en option désactivée par défaut (5 caractères de l'empreinte SHA-1, un clic par recherche) ; moteur dans `packages/tools-core/src/password-strength.ts`, listes de mots écrites à la main.
- Nouvel outil : générateur SPF et DMARC (`/outils/generateur-spf-dmarc/`) ; l'enregistrement s'écrit dans le navigateur, le contrôle (10 requêtes SPF, SPF et DMARC déjà publiés, expéditeurs oubliés) interroge les résolveurs publics sur demande ; moteur dans `packages/tools-core/src/dns/mail-records.ts`, qui réutilise les analyses du DNS Lookup.
- Nouvel outil : vérificateur de listes noires (`/outils/verificateur-liste-noire/`), adresse IP ou domaine, 13 listes interrogées par les résolveurs publics ; chaque liste doit d'abord reconnaître son entrée de test (RFC 5782), sinon elle est « sans réponse ». Spamhaus, Barracuda, SURBL et URIBL refusent ces résolveurs, exigent une inscription ou limitent l'usage : liens de vérification manuelle. Moteur dans `packages/tools-core/src/dns/blocklists.ts`.
- Nouvel outil : comparateur de textes (`/outils/comparateur-textes/`), en local et dans un worker ; lignes puis mots, caractères invisibles affichés, encodage et fins de ligne des fichiers, correctif « diff unifié » (vérifié avec `git apply`). Moteur dans `packages/tools-core/src/diff.ts`, sans dépendance.
- Nouvel outil : convertisseur CSV ↔ JSON (`/outils/convertisseur-csv-json/`), en local et dans un worker ; séparateur détecté, codes et grands nombres jamais abîmés (zéro de tête, « + », plus de 15 chiffres), colonnes `a.b` pour les objets imbriqués, export pour Excel en français, avertissements sur les pièges. Moteur dans `packages/tools-core/src/csv.ts`, sans dépendance. Le champ « texte ou fichier » est partagé avec le comparateur (`tools/ui/TextSource.tsx`).
- Fluidité : formateur JSON, comparateur et découpeur ICS calculés dans un worker. Blocage le plus long mesuré, affichage compris : JSON de 3,7 Mo, 5,6 s à la saisie et 7,5 s à chaque réglage, contre 0,6 s et 0,1 s ; 39 000 événements ICS, 1,9 s contre moins de 0,1 s ; découpage de 20 000 événements, 0,25 à 0,5 s par action contre rien de mesurable. Mécanisme commun aux cinq outils : `tools/ui/useWorkerJob.ts` et `ResultArea.tsx` (au-delà de 100 000 caractères, seul le début est affiché ; copie et téléchargement complets).
- Six articles FR/EN liés aux nouveaux outils : limite des 10 recherches SPF, sortie de liste noire, comparaison de fichiers, CSV dans Excel, mot de passe dans une fuite, et un premier diagnostic pour non-techniciens (internet, mail, Wi-Fi).
- Nouvel outil : beautifier de code (`/outils/beautifier-code/`), en local et dans un worker ; HTML, CSS, SCSS, Less, JavaScript, TypeScript, PHP, Python, PowerShell, JSON, YAML, Markdown, SQL et XML, langage détecté, erreurs situées. Prettier, Ruff, pwsh-formatter et sql-formatter, un moteur chargé par langage au premier usage ([ADR 0018](docs/adr/0018-beautifier-moteurs-par-langage.md)) ; détection et XML dans `packages/tools-core` (`code-language.ts`, `xml.ts`), sans dépendance.
- Article FR/EN lié au beautifier : lire un code minifié ou mal indenté, et trois bugs que la mise en forme fait apparaître (exemples passés dans l'outil).

## 21 décembre 2026 : page Outils, fluidité, SEO/GEO, articles et thème

### Fait (poussé sur `main`)

Détail, mesures et pistes : [docs/audit-2026-12.md](docs/audit-2026-12.md).

- Page Outils rangée par besoin : six catégories, douze besoins fréquents, recherche instantanée, mention de l'endroit où chaque outil s'exécute.
- Fluidité : comparateur ICS (option cochée : 430 → 105 ms sur 20 000 événements), encodeur temporisé sur les gros textes.
- `llms.txt` : chaque outil listé (FR et EN).
- Six articles FR/EN liés aux outils : Go et Gio, JWT, mot de passe, erreurs JSON, QR code, regex.
- Thème : ancres et focus sous l'en-tête collé (WCAG 2.4.11), grille des compétences sans case vide.
- Recherche : une requête sans correspondance ne remonte plus un article par une lettre isolée.
- Sécurité : Twig 3.32.1, Symfony 7.4.27, scheb/2fa 7.18 (failles qui bloquaient le déploiement) ; gitleaks vérifié sur tout l'historique.

## 24 novembre 2026 : optimisation, navigation sans rechargement, boutique et espace client

### Fait (poussé sur `main`)

| Sujet                   | Changement                                                                                                                                                                                                                                                                     | Commits              |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| Audit du site           | SEO, GEO et performance déjà au niveau (392 pages contrôlées) ; jetons de couleur inutilisés retirés (`--tone-*`, `--signal*`…), dont un `--tone-danger` violet en thème clair                                                                                                 | `0655dec`            |
| Curseur entre les pages | Navigation sans rechargement (`ClientRouter` d'Astro) : le curseur Windows ne réapparaît plus. Scripts du `body` en `data-astro-rerun`, écouteurs globaux coupés à `astro:before-swap`, `theme.js` repose thème et curseur à `astro:after-swap`. Pré-rendu au survol abandonné | `ed26e9f`, `904f3db` |
| Sécurité                | `twig/twig` passé en 3.31.1 (failles du bac à sable publiées le jour même ; elles bloquaient toute livraison)                                                                                                                                                                  | `9df7cf5`            |
| Outillage local         | Composer installé, `pdo_sqlite` activé : `pnpm verify` contrôle aussi l'API, le portail et `packages/licence`                                                                                                                                                                  | `ba346ce`, `1e4b605` |
| Décision boutique       | ADR 0017 (Paddle comme Merchant of Record, licences Ed25519 vérifiées hors ligne, webhooks, aucun serveur en plus) ; feuille de route [docs/boutique.md](docs/boutique.md)                                                                                                     | `8a84d4a`            |
| Espace client en ligne  | Portail livré sous `/espace/`, apparence du site (copie générée de `packages/ui`, thème et curseur suivis), aperçu privé de la boutique `/espace/boutique`                                                                                                                     | `c650ac3`, `1eb2122` |
| Lot 1 : vitrine         | `/boutique/` et `/en/shop/` : 3 produits, tarifs, CGV, remboursement 30 jours, licence ; masqués (`SHOP_OPEN = false`, noindex, hors sitemap)                                                                                                                                  | `a1d221a`            |
| Lots 2 et 3 : portail   | Inscription, adresse confirmée, mot de passe oublié, double authentification, export et suppression RGPD ; licences signées, notifications Paddle, API des produits, téléchargements, administration des licences ; confidentialité du site complétée                          | `a0bebbd`            |
| Lot 4 : produits        | `packages/licence` : vérification JS (extensions, Worker Slack) et PHP (modules PrestaShop), testée contre les jetons du portail ; guide [docs/licences.md](docs/licences.md)                                                                                                  | `1e4b605`            |
| Migrations              | Appliquées automatiquement à la première requête d'une livraison (une migration de `app_user` aurait sinon bloqué la connexion)                                                                                                                                                | `9a576a8`            |
| Menu                    | Lien « Espace client » dans l'en-tête (icône sur grand écran, libellé sur mobile)                                                                                                                                                                                              | `2508028`            |

Vérifications à chaque étape : `pnpm verify` (e2e et axe dans les deux thèmes, contrats d'URL, PHP), rendu en 1440 et 375 px, contrat vérifié en ligne après les livraisons du site.

### Livré depuis

- Portail avec les lots 2 et 3 : en ligne depuis le 23 décembre 2026 (inscription ouverte, mot de passe oublié, double authentification, licences, API des produits).
- Portail, livré le 24 décembre 2026 : rôle administrateur, verrouillage après 10 essais faux, journal d'audit ([docs/portail.md](docs/portail.md)).
