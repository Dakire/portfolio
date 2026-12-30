# CLAUDE.md

Contexte pour Claude Code. Le même contenu, formulé pour d'autres agents, est dans [AGENTS.md](AGENTS.md) : gardez les deux fichiers synchronisés.

## Projet

Monorepo de **grichard.eu** (portfolio, blog, outils en ligne, espace client et boutique). Le site en ligne est `apps/web` (Astro) + `apps/api` (PHP) ; l'ancien site reste dans `legacy/` comme référence.

## Contrainte non négociable : production = fichiers statiques + PHP 8.5

Hébergement OVH « hosting-perso », **accès FTP/SFTP uniquement** (pas de SSH, pas de Node, pas de daemon, pas de Docker). L'offre inclut **5 bases MySQL 8.4** ; une seule sert, pour l'espace client (ADR 0019).
Node et pnpm n'existent qu'au **build** (local et GitHub Actions). Ce qui est déployé : HTML/CSS/JS/PDF statiques, `.htaccess`, PHP avec son `vendor/` construit en CI. Base de données du portail : MySQL en production (choisie par le marqueur `private/portal/base-mysql`, à ne pas supprimer), SQLite en développement et par défaut dans les tests ; toute migration s'écrit pour les deux moteurs (`Setup\PortalMigration`).
Ne jamais introduire de dépendance d'exécution Node, ni d'appel à un service nécessitant un serveur applicatif.

## Commandes (racine)

| Besoin                             | Commande                                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------------- |
| Installer                          | `pnpm install` (installe aussi les hooks)                                                         |
| Formater / vérifier                | `pnpm format` / `pnpm format:check`                                                               |
| **Tout vérifier avant un push**    | `pnpm verify` (site, PHP, contrat ; sans `legacy/` ; `--no-e2e` pour aller plus vite)             |
| Ancien site (legacy) : build       | `pnpm legacy:build`                                                                               |
| Ancien site : lint+tests+e2e       | `pnpm legacy:check` (absent de `pnpm verify` : à lancer si `legacy/` change)                      |
| Contrat des URL, ancien site       | `pnpm test:contract` (après `pnpm legacy:build`)                                                  |
| Contrat sur le site en ligne       | `CONTRACT_BASE_URL=https://grichard.eu pnpm test:contract`                                        |
| Audit des dépendances              | `pnpm audit:prod`                                                                                 |
| Site (Astro) : dev                 | `pnpm --filter @grichard/web dev` (page de style : `/design/`)                                    |
| Site : build / types / lint        | `pnpm --filter @grichard/web build` / `check` / `lint`                                            |
| Site : e2e + axe                   | `pnpm --filter @grichard/web test:e2e`                                                            |
| Design system : tests              | `pnpm --filter @grichard/ui test`                                                                 |
| Licences (vérif. produits) : tests | `pnpm --filter @grichard/licence test` (PHP : `composer test` dans `apps/portal`)                 |
| API PHP : installer                | `cd apps/api && composer install`                                                                 |
| API PHP : tests / style / analyse  | `composer test` / `composer cs` / `composer stan` (dans `apps/api`)                               |
| Références : régénérer les index   | `pnpm --filter @grichard/web reference:build` (GAM : `reference:gam` ; liens : `reference:links`) |
| Contrat des URL, build du site     | `CONTRACT_DIST=apps/web/dist pnpm test:contract` (après `pnpm --filter @grichard/web build`)      |
| Sitemap en ligne (GET, chaque URL) | `pnpm --filter @grichard/web sitemap:check` (référence : `/root-access.xml`, voir docs/seo.md)    |

Le `.htaccess` (CSP, en-têtes, cache, redirections) est généré dans `dist/` par `apps/web/scripts/lib/htaccess.mjs` : ne pas l'écrire à la main. `/root-access.xml` (liste d'URL, référence déclarée dans `robots.txt` ; `/sitemap.xml` et `/sitemap-0.xml` en restent des copies identiques) est produit par `postbuild.mjs` : voir [docs/seo.md](docs/seo.md). Identité visuelle : [ADR 0020](docs/adr/0020-baie-de-brassage.md) (« la baie de brassage » : clair par défaut (sombre en choix explicite), Archivo et IBM Plex Mono, accent violet, une couleur par domaine ; remplace les ADR 0010 à 0016 pour l'apparence ; **aucun code des thèmes de référence copié**), [ADR 0012](docs/adr/0012-edition-releve.md) (structure des pages, portfolio d'abord). Boutique : [ADR 0017](docs/adr/0017-boutique-merchant-of-record.md), [docs/boutique.md](docs/boutique.md) (vitrine `src/shop/` masquée tant que `SHOP_OPEN` est faux), [docs/licences.md](docs/licences.md) (jetons Ed25519, `packages/licence`). Portail Symfony (`apps/portal`, espace client : comptes, double authentification, licences, demandes de support, notifications Paddle ; voir [docs/portail.md](docs/portail.md)) : `composer install`, `composer test|cs|stan` dans `apps/portal`. Déploiement : [docs/deploiement.md](docs/deploiement.md) (production automatique après CI verte sur `main` ; à la main : retour arrière, portail).

## Architecture cible

Terminal : page `/terminal/` (`src/terminal`, registre de commandes fermé, aucun eval). Recherche globale : Pagefind (ADR 0016). Site portfolio (ADR 0009, [docs/refonte-portfolio.md](docs/refonte-portfolio.md)) : menu de cinq entrées Profil (sous-menu À propos, Parcours, Compétences) · Réalisations · Blog · Outils (sous-menu court : catégories, `MENU_TOOLS` de `tools/hub.ts`, tous les outils, terminal) · Cheatsheets (+ bouton Contact et lien Espace client vers /espace/) ; ne pas y remettre la liste entière des outils ; la page `/ressources/` reste en ligne mais hors du menu. Aucune mention de la ville (Laval) sur le site : ne pas la réintroduire. Contenu du profil dans `apps/web/src/data/profile.ts` (FR et EN, parité vérifiée), liens compétences/réalisations vers articles, outils et cheatsheets dans `data/related.ts`, textes de structure dans `data/site-text.ts`. Une page par réalisation (`/projets/<slug>/`) ; blocs `context`, `role`, `steps`, `result` facultatifs et masqués s'ils sont vides (ne rien inventer). Toute URL renommée : entrée dans `REDIRECTS` (`scripts/lib/htaccess.mjs`) et dans `redirects` de `tests/contract/contract.json`. Le contrat de l'ancien site (`pnpm test:contract` sans `CONTRACT_DIST`) tourne aussi en CI : le lancer avant de pousser.

`apps/web` (Astro, statique, FR/EN) · `apps/api` (PHP : `contact.php` et `tools.php`, les outils serveur rapport SEO, vérificateur de sitemap et vérificateur P-256 (`Tls/` : poignée de main TLS seule, même politique d'IP), avec la couche `Net/` protégée contre la SSRF, voir ADR 0007) · `apps/portal` (Symfony, espace client) · `apps/web/data/reference` + `public/data/reference` (aide-mémoire `/cheatsheets/` : sources YAML, JSON générés commités, recherche MiniSearch côté client tolérante, exemples GAM générés et écrits à la main, glossaire FR, voir [docs/reference.md](docs/reference.md) et ADR 0008) · `packages/ui` (tokens CSS, composants) · `packages/tools-core` (logique pure des outils, TS) · `packages/config`. Décisions : [docs/adr/](docs/adr/).

## Conventions

- **Commits** : Conventional Commits (`type(portée): sujet`, en français), vérifiés par le hook `commit-msg`. Atomiques : un commit, un changement cohérent.
- **Git : push direct sur `main`, pas de PR, pas de préproduction.** Chaque push sur `main` part en production dès que la CI est verte (workflow `Déploiement`). Commits atomiques et fréquents, un `git push origin main` après chaque étape cohérente et terminée. Chaque commit laisse le site fonctionnel ; une fonctionnalité inachevée reste masquée (pas d'entrée dans le registre, pas de lien).
- **Avant chaque push** (il n'y a pas de filet en aval) : `pnpm verify` (s'arrête au premier échec ; ne jamais se fier à un filtre de sortie, seulement au code de retour), qui couvre `pnpm format:check` ; lint, typecheck, tests et e2e de ce qui est touché (`pnpm --filter @grichard/web lint|check|test|build|test:e2e`) ; `composer test|cs|stan` et `php -l` sur les fichiers PHP modifiés ; `CONTRACT_DIST=apps/web/dist pnpm test:contract` ; à faire à la main en plus : rendu en 1440/768/375 px, au clavier, thèmes clair et sombre ; `git diff --staged` relu (aucun secret ni donnée personnelle). Une vérification échoue : on corrige avant de pousser.
- **Régression en production** : `git revert` du commit fautif et push immédiat (la CI verte relivre), puis analyse. Retour arrière d'urgence : workflow `Déploiement` à la main avec `ref` = tag `deploy-production-…` précédent. Tag `pre-refonte` : état d'avant la refonte UX/outils SEO. Le déploiement ne sauvegarde pas le site (tout est dans git, le tag redonne le même site).
- **TypeScript strict** côté JS. **PHP** : `declare(strict_types=1)`, PER-CS, PHPStan niveau max, PHPUnit.
- Prettier pour tout sauf `legacy/`. Pas de couleur écrite en dur : utiliser les tokens de `packages/ui/src/tokens.css`. Jamais de `<style>` ni de script en ligne (CSP) ; les scripts sont des fichiers externes. Pas d'attribut `style=""` écrit à la main (seule la coloration syntaxique Shiki en génère : voir ADR 0005).
- Une dépendance ajoutée doit être justifiée (poids, maintenance, sécurité, compatibilité OVH).

## Cheatsheets : maintenance

- Le JSON de chaque référence est **commité** : après un changement de source YAML, de glossaire ou d'exemple, `pnpm --filter @grichard/web reference:build` et commit des deux (un test échoue sinon).
- GAM : entrées du wiki (`gam.json`) ; exemples écrits à la main dans `data/reference/exemples/gam-extra*.yml` (clé = début de la syntaxe, `fr` et `en` pour les descriptions) ; exemples minimaux et descriptions « verbe + objet » générés par `scripts/reference/auto-examples.mjs`. Une clé qui ne correspond à aucune commande fait échouer le build.
- Glossaire français → commandes : `data/reference/glossaire*.yml` ; un mot de `en` court (moins de 5 lettres) doit être un mot entier (ex. « output » ne doit pas matcher « ou »).
- Les scripts PowerShell M365 sont des exemples non exécutés sur un tenant réel : les annoncer comme tels.

## Conventions d'interface (ADR 0012 et 0020)

- **Bord gauche unique** : la page est une `.sheet` pleine largeur, contenu dans `--container` ; fil d'Ariane, titre, texte, lignes et tableaux partent du même bord (aucun retrait latéral dans les lignes). Filets fins, aucune ombre sauf palette et modales, pas de bande épaisse à gauche d'un encadré.
- **Thème** : clair par défaut (sans choix mémorisé, quel que soit le système) ; sombre = choix explicite (`theme=dark|auto`). **Aucun bouton de thème dans l'en-tête** : réglages de lecture dans le pied de page. `<html data-theme="light">` posé statiquement. Pas de `prefers-color-scheme` dans `tokens.css`.
- **Deux encres** : `--accent` (violet : statuts, survols ; `--u` pour les soulignés, jamais du texte) et `--pen` (bleu acier : focus, annotations). Vert, ambre et rouge d'état seulement pour les états, toujours avec un mot. Pas de couleur écrite en dur : jetons de `packages/ui/src/tokens.css` (seule exception : les images de curseur de `cursor.css`).
- **Domaines** (`lib/domains.ts`) : cinq domaines, une couleur chacun (`--d-network|messaging|support|dev|security`), portée par la petite prise `.plug` et `data-d`, **toujours suivie du nom écrit** ; la même partout (réalisations, rubriques, catégories d'outils, images de partage de `postbuild.mjs`). Baie de l'accueil : `PatchPanel.astro`, câbles tirés des données (`skill`, `alsoSkill`).
- **Vocabulaire** (`components.css`) : `.rubric` (titre de section, mention ou lien à droite), `.ledger-row` (ligne de registre), `.ticket`, `.note` (annotation), `.stamp` (tampon : seul endroit où les capitales sont admises), `.band` (bande d'encre inversée, redéfinit `--ink`, `--accent`, `--line`… : ne pas y poser de couleur en dur), `.card`/`.tile` (fiche), `.field`, `.table`, `.chip`, `.alert`, `.btn`. Coins courts (4 à 10 px) ; pas d'ombre sauf palette et modales, pas de blobs.
- **Références** (`lib/ticket.ts`) : `GR-Rxx` dans la fiche de chaque réalisation (rang dans la liste). Pas de ticket ni de numéro décoratif ailleurs : un numéro indique un ordre réel. Ne rien inventer.
- **Curseur** : actif par défaut (pointeur fin, hors couleurs forcées), deux formes classiques de Windows en violet du site (flèche, et main au doigt tendu sur le cliquable, plus foncée à l'appui), sans bulle ni JavaScript de suivi ; coupé par le pied de page ou la commande `cursor off` du terminal (`localStorage` `cursor=off`). Champs de texte et éléments désactivés gardent le curseur natif.
- **Navigation sans rechargement** (`<ClientRouter fallback="swap" />` dans `Base.astro`) : le document reste le même d'une page à l'autre (le curseur du site ne cède jamais la place au curseur natif). Conséquences pour tout script : les scripts du `body` portent `data-astro-rerun` et sont relancés à chaque page ; tout écouteur posé sur `document`, `window` ou un `matchMedia` passe un `signal` coupé à `astro:before-swap` (voir `nav.js`) ; un module Astro (`<script>` de composant) ne s'exécute qu'une fois : il s'initialise sur `astro:page-load` (voir `terminal/ui.ts`) ; le routeur remplace les attributs de `<html>`, que `theme.js` repose à `astro:after-swap` ; l'ordre d'exécution des scripts recréés n'est pas garanti (`reference.js` attend `minisearch.js`). Un lien qui doit recharger la page porte `data-astro-reload`.- **Menu** : à partir de 80 rem, bandeau fixe sur une ligne (nom, liens, recherche, espace client, langue, Contact ; recherche et espace client en icônes, libellé lu par les lecteurs d’écran) avec barre de progression de lecture en CSS ; en dessous, deux lignes non fixes ; page courante soulignée d'un filet violet (`--u`) ; survol : même filet qui se trace de gauche à droite (bloc « Survol harmonisé » de `site.css`, commun aux boutons, pastilles, lignes de liste et icônes) ; sous-menus (`.has-sub`, `nav.js`) : fiche sous l'entrée, au survol ou par un bouton fléché (`aria-expanded`), jamais au simple passage du focus ; Échap, clic ailleurs ou sortie du focus les ferment ; accordéon sur petit écran.
- **Réseaux sociaux** : icônes seules, sans texte visible (`SocialLinks.astro`, `Icon.astro`) ; le nom est dans `aria-label`. Seuls les deux CV portent le code de langue (FR, EN).
- **Listes** : lignes de registre (`.ledger-row`) ; cartes (`.card`) seulement pour les résultats de cheatsheets. Liens du texte : encre, soulignés d'un trait fin violet, qui s’épaissit au survol.
- **Bandeau de cookies** : premier dans le DOM (ordre de Tab), affiché en bas par CSS (`order`, `position: sticky`). Ne jamais rembourrer `body` pour lui faire de la place.
- **SVG de page** : pas de `<title>` (il collisionne avec le titre de page, `dist.test.ts`) ni de `style=""` ; traits et remplissages par classes et tokens.
- **Espacement** : le bas de `.page-hero` fournit tout l'espace avant le contenu ; une règle d'espacement ne doit pas supposer ce que contient la section voisine. Vérifier une page nouvelle ou modifiée en 1440 et 375 px, deux thèmes.
- **Libellés** : en Archivo, sans capitales ni espacement des lettres ; mono réservé au code, au terminal et aux références. Pas de sur-titre au-dessus des titres (sauf le domaine), pas de « · » entre mentions ni de « → » en texte (icône `Icon name="arrow"`).
- **Typographie des titres et chapeaux** (`lib/typo.ts`) : `titleSegments` garde entier un composé comme « P-256 » (`.nobreak`) et `frSpaces` pose l'espace insécable avant « : ; ! ? » ; `PageHero`, l'en-tête d'article et l'accueil s'en servent ; un titre dans une liste passe par `TitleText.astro`. Le corps des articles français reçoit la même espace par le plugin `lib/rehype-fr-spaces.mjs` (code et articles anglais exclus). Un fil d'Ariane passe par `crumbs` de `PageHero`, au-dessus du titre (pages d'outils comprises).
- **Page Outils** (`tools/hub.ts`) : chaque outil du registre est dans une seule catégorie (`TOOL_GROUPS`), peut avoir des besoins fréquents en langage courant (`TOOL_TASKS`, lus aussi par le filtre `/js/tools-filter.js`) et une mention d'exécution exacte (`toolMode` : navigateur, résolveurs DNS publics via `RESOLVER_TOOLS`, serveurs mesurés via `MEASURE_TOOLS`, ou serveur du site via `SERVER_TOOLS`), reprise dans `llms.txt`. Tout nouvel outil met ces listes à jour (vérifié par `tests/unit/tool-groups.test.ts`). L'en-tête collé dès 80 rem impose `--sticky-top: 6rem`, repris par `scroll-padding-top` (ancres et focus visibles).
- **Page en allemand** : une seule, `/de/tools/ics-datei-aufteilen/` (essai, bilan prévu en mars 2027, voir docs/seo-plan.md). Déclarée dans `GERMAN` (`tools/registry.ts`), rendue par `ToolPage` avec `german` ; `contentLang` de `Base.astro` pose `<html lang="de">`, menu et pied de page restent en anglais avec leur `lang`. Une clé de texte ajoutée au découpeur ICS s'ajoute aussi en allemand.
- **Article en anglais seulement** : sans `translationOf`, il n'a ni `hreflang` français ni lien de langue ; dans `data/related.ts`, il est désigné par son slug anglais (omis des pages françaises).
- **Calculs lourds des outils** : un traitement qui peut porter sur plusieurs mégaoctets passe par `useWorkerJob` (`tools/ui/`, worker servi par `serveWorker`), et son résultat par `ResultArea`, qui n'affiche que le début au-delà de 100 000 caractères ou 3 000 lignes (copie et téléchargement complets) ; un fichier ouvert par `TextSource` est de même montré en partie, en lecture seule, et traité en entier (`longText.ts` : le nombre de lignes d'une zone de texte fige Chromium 161). Vérifié par `tests/e2e/heavy-tools.spec.ts` ; y donner de vrais fichiers sur disque (un contenu en mémoire est décodé dans la page par Playwright et fausse la mesure).
- **Beautifier de code** (`tools/beautifier`, [ADR 0018](docs/adr/0018-beautifier-moteurs-par-langage.md)) : `format.ts` charge le moteur du langage par `import()` dans le worker (d'où `worker.format: 'es'` dans `astro.config.mjs`) ; ne jamais y importer un moteur de façon statique. `pwsh-formatter` est figé en 0.2.0 : comparer l'arbre syntaxique avant toute mise à jour. Un langage ajouté se déclare dans `code-language.ts` (liste, extension, indices), `format.ts`, `habits.ts` (indentation, largeur et guillemets d'usage), les textes FR/EN et l'extension de `Tool.tsx`.
- **Tests de connexion** (`tools/latency`, `tools/speed`, [ADR 0021](docs/adr/0021-tests-de-connexion.md)) : liste fermée de serveurs (`LATENCY_TARGETS` de `tools-core/net/latency`), chaque origine étant aussi dans `MEASURE_ORIGINS` (`scripts/lib/htaccess.mjs`), sans joker ; ne jamais parler de ping ICMP ni de « ping en jeu ». Le bilan du module `@cloudflare/speedtest` reste désactivé (`logAimApiUrl: null`), comme l'annonce la page de confidentialité. Les tests e2e simulent ces serveurs.
- **Lecture et repères** : texte courant borné par `--measure` (62ch, environ 75 caractères ; ne pas écrire une autre valeur en `ch` pour un paragraphe) ; rien sous 13 px (`--text-xs`), sauf la mention de l'en-tête et les schémas SVG. Tout bloc collant se pose à `top: var(--sticky-top)` (6rem sous l'en-tête fixe). Sous 48 rem, le fil d'Ariane ne montre que les niveaux parents (la page courante reste lue par les lecteurs d'écran). « Haut de page » vit dans le pied de page et flotte (`data-float`, `nav.js`) sur les pages longues ; le sommaire d'article marque la partie lue (`aria-current`, `post.js`). Vérifié par `tests/e2e/reading.spec.ts`.
- **Formulaire de contact** hydraté à l'approche de l'écran (`client:visible`) : les tests e2e défilent jusqu'à lui.
- **Profil** : les missions des expériences sont des exemples, pas une liste exhaustive (libellé « Missions, entre autres »). Le dépôt `MSG-EML-To-PDF-With-Attachments` est privé : ne pas le lier avant que Guillaume le passe en public.
- **Avatar** : `public/img/guillaume-*.svg` (affiché comme photo d'identité) ; après toute modification, régénérer `favicon.svg`, `favicon.ico`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` et `apple-touch-icon.png`.

## Pièges d'outillage (Windows)

- PHP (winget, avec `pdo_sqlite`) et Composer (`%LOCALAPPDATA%\Programs\Composer`) sont dans le `PATH` utilisateur ; un shell ouvert avant leur installation ne les voit pas : ajouter les deux dossiers au `PATH` (voir la note de mémoire sur la chaîne PHP) pour que `pnpm verify` aille jusqu'au bout.
- Un serveur `astro dev` ou `astro preview` oublié bloque `pnpm verify` (port ou verrou de fichier `.astro`) : l'arrêter (`astro preview stop`) avant de relancer.
- Hook `commit-msg` (`scripts/check-commit-msg.mjs`) : première ligne de la forme `type(portée): sujet`, portée facultative en minuscules sans accent (`a-z`, `0-9`, `-`), sujet de 101 caractères au plus.

## Sécurité (toujours)

- Zéro secret dans le dépôt (il est public). Secrets : GitHub Secrets et `private/` hors webroot sur OVH. `.env.example` seulement.
- CSP sans `unsafe-inline` pour les scripts ; scripts en ligne autorisés uniquement par empreinte (hash).
- Entrées validées côté serveur ; requêtes SQL préparées ; mots de passe Argon2id ; cookies `HttpOnly` + `Secure` + `SameSite` ; CSRF.
- Actions GitHub épinglées par SHA, permissions minimales. Pas de `display_errors` en production.

## Accessibilité (WCAG 2.2 AA, toujours)

HTML sémantique, une seule `h1`, landmarks, lien d'évitement, focus visible, cibles ≥ 44 px, contrastes vérifiés dans les deux thèmes, `prefers-reduced-motion` respecté, formulaires avec labels et erreurs explicites. axe doit passer dans la CI.

## Ne jamais

- committer un secret, un `.env`, `contact.config.php`, une base SQLite ;
- casser ou supprimer une URL publique : tout changement d'URL exige une redirection 301 et une mise à jour du contrat (`tests/contract/contract.json`) ;
- modifier le DNS, les secrets ou les réglages GitHub (proposer les étapes manuelles à Guillaume) ;
- pousser sur `main` un état non vérifié ou cassé (push = mise en production) ;
- créer une préproduction, un sous-domaine de test ou un pipeline de staging ;
- supprimer `legacy/` sans accord de Guillaume.

## Critère de « terminé » d'une étape

Build, lint, typecheck et tests verts ; contrat des URL vert ; axe vert dans les deux thèmes ; poussé sur `main`, CI et déploiement verts, contrat vérifié en ligne ; docs et ce fichier à jour ; résumé donné à Guillaume : fait, reste, risques, vérifications de son côté.
