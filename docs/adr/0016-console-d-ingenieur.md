# ADR 0016 : « console d'ingénieur », sobre et technique

**Statut** : remplacé par l'[ADR 0020](0020-baie-de-brassage.md) pour l'apparence le 24 décembre 2026 ; la recherche globale (Pagefind) reste en vigueur. Accepté le 21 novembre 2026. Remplace les [ADR 0014](0014-carnet-d-interventions.md) et [0015](0015-fusion-inkfolio.md) pour l'apparence (la structure des pages de l'[ADR 0012](0012-edition-releve.md) et l'[ADR 0009](0009-architecture-information-portfolio.md) restent). Révisé le 24 décembre 2026 : thème clair par défaut (depuis le 22 novembre), curseur du site et références `GR-Rxx` conservés.

## Contexte

Guillaume veut une identité sobre, premium, à personnalité technique : base sombre minimaliste (inspirée d'Astro Developer Theme, sans reprise de code, licence introuvable), structure d'Astrofy (idées seulement) et touche terminal dosée. Le « carnet » (feuille, marge, tampons) est abandonné ; son curseur est conservé.

## Décisions

- **Clair par défaut**, avec ou sans JavaScript, quel que soit le système ; sombre = choix explicite (`localStorage` `theme=dark|auto`), réglages dans le pied de page, pas de bouton dans l'en-tête. `<html data-theme="light">` est posé statiquement ; `/js/theme.js` l'ajuste avant le premier rendu. (Décision initiale : sombre par défaut, inversée le 22 novembre 2026.)
- **Jetons** (`packages/ui/src/tokens.css`) : fond `#0f1115`, surfaces `#151820` / `#1b1f29`, filet `#262b36`, texte `#e8eaee`, accent violet `#a78bfa` (clair `#6d3fd6`), choisi par Guillaume : ni orange ni vert pour boutons et curseur ; secondaire rare bleu acier `#7fa6d6` (`--pen`). Clair : fond `#fafaf7`. Noms de jetons conservés (migration progressive) ; contrastes testés.
- **Polices** : Geist (variable) et IBM Plex Mono, auto-hébergées (OFL). Newsreader retirée.
- **Formes** : rayons 6 / 10 / 14 px, filets 1 px, aucune ombre sauf palette et modales. Liens soulignés d'un trait fin violet (plus d'ondulation). `.stamp` devient un badge en pilule.
- **Mouvement** : 120 / 200 / 320 ms, neutralisé par `prefers-reduced-motion`.
- **Curseur conservé** (`packages/ui/src/cursor.css`, issu de l'ADR 0014) : flèche et main classiques de Windows en violet du site, actif par défaut avec un pointeur fin, désactivable dans le pied de page ou par `cursor off` dans le terminal. Ses images sont la seule exception à la règle des jetons de couleur : une image de curseur ne peut pas lire `var()`.
- **Références conservées** (`lib/ticket.ts`) : `GR-Rxx` par réalisation, `AAAAMMJJ-RUB` par article, dérivées de données existantes.
- **À retirer aux lots suivants** : marge/perforations (fait en CSS au lot 1, balisage au lot 2), bandeau d'en-tête « carnet ».
- Interdits : dégradés omniprésents, halos, glassmorphism, néon, violet/cyan.

## Recherche globale : Pagefind

- Index statique produit au build (`pagefind --site dist`, étape finale de `pnpm --filter @grichard/web build`), chargé à la première ouverture de la palette (JS + WebAssembly de `/pagefind/`), aucun service externe. Remplace l'ancien moteur maison de `search.js` ; les cheatsheets gardent leur MiniSearch (`reference.js`) et sont exclues de l'index.
- Indexation : `data-pagefind-body` sur `<main>` (Base.astro) sauf pages non indexables, 404, légales, cheatsheets, `/search/`. Filtres : `type` (page, project, article, skill, experience, tool, category, tag), `category`, `tag` ; date en méta. `/search-index.json` (catalogue unique, `data/catalog.ts`) ne sert plus qu'aux suggestions du champ vide.
- CSP : `'wasm-unsafe-eval'` ajouté à `script-src` (WebAssembly de Pagefind, aucun `eval` JavaScript autorisé).
- Interface : palette (Ctrl/Cmd+K, `/`, ↑ ↓, Entrée, Échap), résultats groupés par type avec extrait surligné ; page partageable `/search/?q=` (noindex, hors sitemap).
