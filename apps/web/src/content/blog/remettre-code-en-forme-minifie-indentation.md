---
title: 'Remettre du code en forme : le lire, et y voir des bugs'
seoTitle: 'Remettre du code en forme et y voir des bugs'
description: 'Indenter du code minifié ou mal présenté : JavaScript, SQL, PowerShell, PHP, Python. Ce que la mise en forme change, et les bugs qu’elle fait apparaître.'
summary: 'Une mise en forme automatique réécrit le code comme la machine le lit. Un script illisible redevient clair, et certains bugs deviennent visibles. Exemples, limites et réglages pour un dépôt Git.'
date: 2026-12-23
category: web
tags: ['JavaScript', 'SQL', 'PowerShell', 'Python', 'Prettier', 'Git']
---

Un script récupéré sur un serveur, une requête SQL copiée depuis un journal, un fichier JavaScript sur une seule ligne : avant de comprendre ce code, il faut pouvoir le lire.

Le [beautifier de code](/outils/beautifier-code/) du site reconnaît le langage et refait les retraits et les retours à la ligne. Le code reste dans votre navigateur, ce qui compte pour un script d'entreprise.

## En bref

- Un outil de mise en forme **analyse** le code puis le réécrit : il change la présentation, pas ce que fait le programme.
- Le résultat montre comment la machine comprend le code. S'il vous surprend, **vous avez peut-être trouvé un bug**.
- Un code **minifié** redevient lisible, mais ses noms d'origine sont perdus.
- Dans un dépôt Git, faites la mise en forme dans un **commit à part**.

## Avant et après

Une requête prise dans un journal :

```text
select c.nom,count(*) from clients c left join commandes o on o.client_id=c.id where o.date>='2026-01-01' group by c.nom
```

La même, remise en forme :

```sql
SELECT
  c.nom,
  count(*)
FROM
  clients c
  LEFT JOIN commandes o ON o.client_id = c.id
WHERE
  o.date >= '2026-01-01'
GROUP BY
  c.nom
```

Une fois les blocs séparés, un problème se voit : le `LEFT JOIN` doit garder les clients sans commande, mais le `WHERE` porte sur la date de commande et les élimine. Pour les garder, la condition doit passer dans le `ON`.

## Trois bugs que la mise en forme révèle

### Le `if` sans accolades

```text
const stock = lire();
if (stock > 0)
  envoyer();
  facturer();
```

Le retrait laisse croire que les deux appels dépendent de la condition. Voici le résultat :

```js
const stock = lire();
if (stock > 0) envoyer();
facturer();
```

`facturer()` s'exécute toujours. Le code n'a pas changé, c'est son retrait qui mentait.

### Le `return` suivi d'un retour à la ligne

```text
function etat() {
  return
    { ok: true }
}
```

En JavaScript, un retour à la ligne juste après `return` termine l'instruction. L'outil l'écrit noir sur blanc :

```js
function etat() {
  return;
  {
    ok: true;
  }
}
```

La fonction renvoie `undefined`. L'accolade doit suivre `return` sur la même ligne.

### Le point-virgule oublié

```text
const a = 1
const b = a
[1, 2].forEach(log)
```

JavaScript lit les deux dernières lignes comme une seule instruction :

```js
const a = 1;
const b = a[(1, 2)].forEach(log);
```

Un point-virgule après `const b = a` règle le problème.

## Ce qu'elle ne fait pas

- **Elle ne corrige pas une erreur de syntaxe.** S'il manque une accolade, l'outil s'arrête et indique une ligne. La vraie cause est souvent plus haut : une accolade oubliée au début n'est détectée qu'à la fin.
- **Elle ne rend pas les noms perdus.** Un code minifié contient `t(e, n)` là où l'auteur avait écrit autre chose. Seule la « source map » du projet, si elle est publiée, redonne l'original.
- **Elle ne juge pas le code.** Un script bien indenté peut rester dangereux : lisez-le avant de l'exécuter.

## Des règles différentes selon le langage

| Langage          | Retrait habituel  | À savoir                                                           |
| ---------------- | ----------------- | ------------------------------------------------------------------ |
| Python           | 4 espaces         | le retrait fait partie du langage : le changer change le programme |
| YAML             | 2 espaces         | les tabulations sont interdites                                    |
| PHP              | 4 espaces         | règle du PER Coding Style                                          |
| PowerShell       | 4 espaces         | les accolades délimitent les blocs, le retrait est libre           |
| JavaScript, JSON | 2 espaces (usage) | le retrait est libre                                               |

En Python, un retrait perdu dans un copier-coller ne peut donc pas toujours être retrouvé : l'outil ne sait pas si une ligne appartenait à la boucle ou venait après. Repartez du fichier d'origine.

## Dans un projet : automatiser

Un outil en ligne convient pour un extrait. Pour un projet, installez l'outil du langage, il traitera tous les fichiers :

```text
npx prettier --write .
ruff format .
```

En PowerShell, avec le module PSScriptAnalyzer :

```powershell
Invoke-Formatter -ScriptDefinition (Get-Content -Raw .\script.ps1)
```

Dans VS Code, `Maj+Alt+F` met en forme le fichier ouvert, et le réglage `editor.formatOnSave` le fait à chaque enregistrement.

Reste l'historique Git. Reformater un projet touche presque toutes les lignes, et `git blame` désigne alors ce commit partout. La marche à suivre :

1. **Un commit qui ne contient que la mise en forme**, sans aucune correction. La relecture des vrais changements reste possible.
2. Notez son empreinte complète dans un fichier `.git-blame-ignore-revs`.
3. Dites à Git de l'ignorer :

```text
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

Commencez par le script que vous n'osez pas toucher : remettez-le en forme, [comparez avec l'original](/outils/comparateur-textes/), et lisez d'abord les endroits où le retrait a changé.

## Sources

- [Prettier : principes](https://prettier.io/docs/rationale)
- [Python : PEP 8](https://peps.python.org/pep-0008/)
- [PHP-FIG : PER Coding Style](https://www.php-fig.org/per/coding-style/)
- [YAML 1.2.2 : spécification](https://yaml.org/spec/1.2.2/)
- [Git : git blame](https://git-scm.com/docs/git-blame)
