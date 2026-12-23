# ADR 0018 : beautifier de code, un moteur par langage chargé à l'usage

**Statut** : accepté (2026-12-23)

**Contexte.** Guillaume veut un seul outil de mise en forme, qui s'adapte au langage. Rien ne doit partir vers un serveur, et la production n'a ni Node ni calcul côté serveur.

**Décision.**

- **Prettier** (`prettier/standalone`) pour HTML, CSS, SCSS, Less, JavaScript, TypeScript, PHP (avec son greffon), YAML et Markdown ; **sql-formatter** pour le SQL ; **Ruff** pour le Python ; **pwsh-formatter** pour le PowerShell.
- **JSON** : moteur du formateur JSON, qui n'arrondit jamais un nombre. **XML** : moteur écrit dans `tools-core/src/xml.ts`, qui ne touche pas aux éléments contenant du texte.
- Chaque moteur est importé à la demande dans le worker de l'outil. Les workers du site sont donc construits en modules (`worker.format: 'es'`).

**Pourquoi ces deux dépendances.**

| Critère           | Prettier                                                                           | sql-formatter                                               |
| ----------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Poids (compressé) | 27 Ko, plus 42 à 142 Ko selon le langage (HTML, avec CSS et JavaScript : 237 Ko)   | 30 Ko (six variantes ; 74 Ko pour toutes)                   |
| Maintenance       | actif, déjà utilisé pour formater ce dépôt                                         | actif (version de décembre 2026)                            |
| Sécurité          | MIT, ni `eval` ni `new Function` : la CSP ne change pas ; `pnpm audit` sans alerte | MIT, même constat ; deux dépendances, `nearley`, `argparse` |
| Compatibilité OVH | fichiers statiques                                                                 | fichiers statiques                                          |

**Écartés.** Le greffon TypeScript de Prettier (900 Ko : l'analyseur `babel-ts` lit la même syntaxe), le greffon XML de Prettier (trois paquets de plus pour un besoin simple), `prettier-plugin-powershell` (voir plus bas).

**Complément : PHP, Python et PowerShell** (23 décembre 2026). Chaque moteur a mis en forme de vrais fichiers, puis l'analyseur du langage a comparé l'arbre syntaxique avant et après.

| Langage    | Moteur                             | Poids compressé | Fichiers au sens inchangé |
| ---------- | ---------------------------------- | --------------- | ------------------------- |
| Python     | `@wasm-fmt/ruff_fmt` (WebAssembly) | 1 Mo            | 400 sur 400               |
| PowerShell | `pwsh-formatter` (WebAssembly)     | 80 Ko           | 400 sur 400               |
| PHP        | `@prettier/plugin-php`             | 75 Ko           | 499 sur 500               |

- **PHP** : l'écart restant est un bug du greffon, qui perd le `&` de `fn&()`. L'outil refuse ce cas (`formatPhp`). Version visée : PHP 8.0, pour ne pas produire une écriture réservée à PHP 8.4.
- **PowerShell** : `prettier-plugin-powershell`, plus répandu, changeait 119 scripts sur 400 et a été écarté. `pwsh-formatter` est récent et peu utilisé : sa version est figée (0.2.0) et chaque mise à jour doit repasser la comparaison. Le module n'importe que des conversions de valeurs, aucun accès au réseau.
- WebAssembly était déjà permis par la CSP (`'wasm-unsafe-eval'`, pour Pagefind) : elle ne change pas. Le `.htaccess` déclare et compresse `application/wasm`.

**Limites connues.** Un million de caractères au maximum (environ 200 000 caractères par seconde). Les blocs `BEGIN … END` des procédures stockées SQL sont mal indentés par sql-formatter : c'est dit dans la page.
