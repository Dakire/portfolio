# ADR 0009 : architecture d'information orientée portfolio

**Statut** : accepté (2026-10-14). **Mise à jour 2026-10-15** : à la demande du propriétaire, Blog, Outils et Cheatsheets sont « défusionnés » : ils deviennent des entrées du menu principal (sept entrées à plat, plus Contact) ; la sous-navigation « Ressources » disparaît, le menu déroulant passe sur « Outils » (outils par catégorie), la page `/ressources/` reste en ligne (URL du contrat) sans entrée de menu. La page Cheatsheets n'a plus de recherche globale : chaque cheatsheet garde la sienne. Détail, audit et plan : [docs/refonte-portfolio.md](../refonte-portfolio.md). **Mise à jour 2026-12-23** : menu jugé trop chargé par le propriétaire (huit entrées, 21 outils dans le sous-menu) ; il passe à cinq entrées : Profil (sous-menu À propos, Parcours, Compétences), Réalisations, Blog, Outils, Cheatsheets. Le sous-menu Outils ne montre plus que les catégories, six accès directs, le lien vers tous les outils et le terminal, qui quitte la barre (il est aussi dans le pied de page). Les sous-menus s'ouvrent au survol ou par un bouton, plus au passage du focus. Aucune URL ne change.

**Contexte.** L'accueil regroupait projets, compétences, expériences, outils et blog (près de 10 000 px sur mobile), avec du contenu en double sur les pages de section. Les projets n'avaient pas de page propre. La navigation était une liste plate de sept liens.

**Décision.**

- Menu principal court : À propos, Parcours, Compétences, Réalisations, Ressources, plus un bouton Contact toujours visible. Blog, Outils et Cheatsheets sont regroupés sous « Ressources » avec une sous-navigation de section (pas de menu déroulant).
- Une page = un rôle ; l'accueil résume et oriente. Une page par réalisation (`/projets/<slug>/`), des blocs facultatifs masqués tant qu'ils sont vides (aucun contenu inventé).
- Fil d'Ariane et `BreadcrumbList` sur toutes les pages sauf l'accueil ; pied de page en quatre colonnes.
- Seules les URL de la section « Référence » changent (`/reference/` devient `/cheatsheets/`, 301). Les redirections sont générées par `htaccess.mjs` et testées.
- L'identité visuelle reste celle de `packages/ui/src/tokens.css` : aucun nouveau token de couleur ni de police.

**Conséquences.** Nouvelles URL : `/parcours/`, `/ressources/`, réalisations (FR et EN). Le contrat d'URL est mis à jour à chaque publication. Une table de redirections est ajoutée au générateur du `.htaccess`.
