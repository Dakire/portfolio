# ADR 0020 : « la baie de brassage »

**Statut** : accepté (24 décembre 2026). Remplace l'[ADR 0016](0016-console-d-ingenieur.md) pour l'apparence. Restent valables : la recherche Pagefind (ADR 0016), la composition des pages ([ADR 0012](0012-edition-releve.md)) sauf l'accueil, et l'architecture de l'information ([ADR 0009](0009-architecture-information-portfolio.md)).

## Contexte

Guillaume a demandé de reprendre la direction artistique du site et de l'espace client, avec le droit de tout remettre en question. La « console d'ingénieur » était propre mais interchangeable : petits libellés en mono, points médians entre les mentions, numéros et tickets décoratifs, cartes identiques, filets épais à gauche des encadrés, aperçu de terminal factice. Les pages superposaient plusieurs bords gauches et l'accueil répétait le contenu des autres pages.

## Décisions

- **Un objet du métier porte l'identité** : la baie de brassage. Sur l'accueil (`PatchPanel.astro`), cinq domaines de compétence sont reliés par des câbles aux réalisations qui les illustrent. Chaque câble vient des données du profil (`skill`, et `alsoSkill` quand la description couvre réellement un second domaine) : rien n'est inventé. C'est le seul élément spectaculaire, tout le reste est calme.
- **Une couleur par domaine** (`--d-network`, `--d-messaging`, `--d-support`, `--d-dev`, `--d-security`), la même partout : projets, rubriques du blog, catégories d'outils, compétences, images de partage. Elle est portée par une petite prise (`.plug`, attribut `data-d`), toujours suivie du nom écrit : jamais la couleur seule. Correspondances dans `lib/domains.ts`.
- **Accent violet conservé** pour les actions, les liens et la page courante ; bleu acier pour le focus. Neutres froids : fond clair `#f5f6fa`, sombre `#11131c`. Contrastes testés, domaines et baie compris (`packages/ui/tests/contrast.test.ts`).
- **Une seule famille de lecture : Archivo** (variable, OFL, auto-hébergée), titres élargis par l'axe de largeur (`--wide`). IBM Plex Mono seulement pour ce qui se tape ou se recopie : code, commandes, terminal, références `GR-Rxx`.
- **Un seul bord gauche** : fil d'Ariane, titre, texte, lignes et tableaux partent du même filet invisible. Plus de colonne de références, plus de retrait latéral dans les lignes.
- **Rien de décoratif qui ressemble à une information** : tickets d'articles, références `BT-xx` des outils, numéros de parties ajoutés aux articles, sur-titres et flèches en texte sont retirés. Les numéros ne restent que là où il y a un ordre (étapes, pages légales). `GR-Rxx` est affiché dans la fiche de chaque réalisation.
- **Encadrés** : filet fin sur les quatre côtés, plus de bande épaisse à gauche. Coins de 4 à 10 px.
- **Accueil** : nom et métier dans la `h1`, une phrase, deux actions, la baie, puis articles, outils, profil, parcours et contact. **Blog** : lignes compactes par mois. **Outils** : navigation par catégorie juste sous la recherche.
- **Espace client** : mêmes jetons, même en-tête et même pied de page ; une page qui ne demande qu'une chose (connexion, inscription, mot de passe) tient dans une carte centrée ; l'accueil est une liste de lignes, sans nom de rôle technique.
- **Images de partage** : même modèle pour toutes les pages (`scripts/postbuild.mjs`), prise du domaine allumée ; `/og-image.png` refaite (elle datait d'un thème antérieur).

## Conservé de l'ADR 0016

Thème clair par défaut, sombre en choix explicite, réglages dans le pied de page ; curseur du site ; aucune ombre sauf palette et modales ; mouvement neutralisé par `prefers-reduced-motion` ; pas de dégradés, halos ni flou.

## Conséquences

- Polices : `@fontsource-variable/geist` est remplacé par `@fontsource-variable/archivo` ; une seule police préchargée au lieu de deux.
- `font-size-adjust: from-font` sur `body` limite le décalage pendant le chargement de la police.
- L'espace client garde sa copie générée des styles : tout changement de `packages/ui` n'y arrive qu'à la livraison suivante du portail (workflow `Déploiement`, cible portail).
- Un domaine ajouté demande : une couleur dans les deux thèmes et sur la baie, une règle `[data-d]`, `DOMAIN_NAME`, la table de `postbuild.mjs`, et le test de contraste.
