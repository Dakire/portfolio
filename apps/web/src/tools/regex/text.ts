// Textes du « Testeur et générateur de regex » (FR/EN).
import type { Token, TokenKind } from '@grichard/tools-core/regex/explain';
import type { InferStrategy } from '@grichard/tools-core/regex/generate';

const range = (t: Token, fr: boolean) => {
  const { min = 0, max = null, lazy } = t;
  const base =
    max === null
      ? min === 0
        ? fr
          ? '0 fois ou plus'
          : '0 or more times'
        : min === 1
          ? fr
            ? '1 fois ou plus'
            : '1 or more times'
          : fr
            ? `${min} fois ou plus`
            : `${min} or more times`
      : min === max
        ? fr
          ? `exactement ${min} fois`
          : `exactly ${min} times`
        : min === 0 && max === 1
          ? fr
            ? 'facultatif (0 ou 1 fois)'
            : 'optional (0 or 1 time)'
          : fr
            ? `de ${min} à ${max} fois`
            : `${min} to ${max} times`;
  const greed = lazy
    ? fr
      ? ', le moins possible (paresseux)'
      : ', as few as possible (lazy)'
    : '';
  return `${fr ? 'Répété' : 'Repeated'} ${base}${greed}`;
};

type Explainer = (t: Token) => string;

const EXPLAIN_FR: Record<TokenKind, Explainer> = {
  start: () => 'Début du texte (ou de la ligne avec le drapeau m)',
  end: () => 'Fin du texte (ou de la ligne avec le drapeau m)',
  boundary: () => 'Limite de mot',
  'not-boundary': () => 'Pas une limite de mot',
  any: () => 'N’importe quel caractère sauf un saut de ligne (y compris lui avec le drapeau s)',
  digit: () => 'Un chiffre (0 à 9)',
  'not-digit': () => 'Un caractère qui n’est pas un chiffre',
  word: () => 'Une lettre non accentuée, un chiffre ou « _ »',
  'not-word': () => 'Un caractère qui n’est ni lettre non accentuée, ni chiffre, ni « _ »',
  space: () => 'Un espace, une tabulation ou un saut de ligne',
  'not-space': () => 'Un caractère qui n’est pas un blanc',
  control: (t) =>
    ({
      n: 'Saut de ligne',
      r: 'Retour chariot',
      t: 'Tabulation',
      f: 'Saut de page',
      v: 'Tabulation verticale',
      0: 'Caractère nul',
    })[t.value ?? ''] ?? 'Caractère de contrôle',
  unicode: (t) =>
    `${t.negated ? 'Un caractère sans' : 'Un caractère avec'} la propriété Unicode « ${t.value} » (drapeau u ou v requis)`,
  escaped: (t) => `Le caractère « ${t.value} » tel quel`,
  backref: (t) => `Le même texte que celui capturé par le groupe ${t.value}`,
  set: (t) => `Un caractère parmi : ${t.value}`,
  'not-set': (t) => `Un caractère qui n’est pas parmi : ${t.value}`,
  group: (t) => `Groupe capturant n° ${t.group}`,
  'named-group': (t) => `Groupe capturant n° ${t.group}, nommé « ${t.value} »`,
  'non-capturing': () => 'Groupe non capturant (regroupe sans mémoriser)',
  lookahead: () => 'Suivi de… (sans consommer le texte)',
  'not-lookahead': () => 'Non suivi de…',
  lookbehind: () => 'Précédé de… (sans consommer le texte)',
  'not-lookbehind': () => 'Non précédé de…',
  'group-end': () => 'Fin du groupe',
  or: () => 'Ou (alternative)',
  quantifier: (t) => range(t, true),
  literal: (t) => `Le texte « ${t.value} »`,
};

const EXPLAIN_EN: Record<TokenKind, Explainer> = {
  start: () => 'Start of the text (or of the line with the m flag)',
  end: () => 'End of the text (or of the line with the m flag)',
  boundary: () => 'Word boundary',
  'not-boundary': () => 'Not a word boundary',
  any: () => 'Any character except a line break (including it with the s flag)',
  digit: () => 'A digit (0 to 9)',
  'not-digit': () => 'A character that is not a digit',
  word: () => 'An unaccented letter, a digit or “_”',
  'not-word': () => 'A character that is not an unaccented letter, digit or “_”',
  space: () => 'A space, tab or line break',
  'not-space': () => 'A character that is not whitespace',
  control: (t) =>
    ({
      n: 'Line feed',
      r: 'Carriage return',
      t: 'Tab',
      f: 'Form feed',
      v: 'Vertical tab',
      0: 'Null character',
    })[t.value ?? ''] ?? 'Control character',
  unicode: (t) =>
    `A character ${t.negated ? 'without' : 'with'} the Unicode property “${t.value}” (u or v flag required)`,
  escaped: (t) => `The character “${t.value}” as is`,
  backref: (t) => `The same text as captured by group ${t.value}`,
  set: (t) => `One character among: ${t.value}`,
  'not-set': (t) => `One character not among: ${t.value}`,
  group: (t) => `Capturing group #${t.group}`,
  'named-group': (t) => `Capturing group #${t.group}, named “${t.value}”`,
  'non-capturing': () => 'Non-capturing group (groups without remembering)',
  lookahead: () => 'Followed by… (without consuming text)',
  'not-lookahead': () => 'Not followed by…',
  lookbehind: () => 'Preceded by… (without consuming text)',
  'not-lookbehind': () => 'Not preceded by…',
  'group-end': () => 'End of group',
  or: () => 'Or (alternative)',
  quantifier: (t) => range(t, false),
  literal: (t) => `The text “${t.value}”`,
};

const fr = {
  ui: {
    meta: {
      title: 'Testeur et générateur de regex en ligne, expliqué pas à pas',
      description:
        'Testez une expression régulière sur votre texte, voyez les correspondances et groupes, l’explication pas à pas, ou générez une regex à partir d’exemples.',
      appDescription:
        'Outil gratuit pour tester, expliquer et générer des expressions régulières (moteur JavaScript), directement dans le navigateur.',
    },
    h1: 'Testeur et générateur de regex',
    intro:
      'Testez une expression régulière sur votre texte, comprenez-la élément par élément, ou faites-la générer à partir d’un modèle courant ou de vos exemples. Tout reste dans votre navigateur.',
    name: 'Testeur et générateur de regex',
    card: 'Tester une expression régulière (correspondances, groupes, remplacement), l’expliquer pas à pas, ou la générer à partir de modèles et d’exemples.',
    keywords:
      'regex testeur expression régulière tester regex en ligne générateur regex expliquer regex regexp javascript php validation email téléphone',
    tabsLabel: 'Mode',
    tabs: { test: 'Tester', generate: 'Générer' },
    test: {
      pattern: 'Expression régulière',
      patternHint: 'Sans les barres obliques : \\d+ et non /\\d+/.',
      flags: 'Drapeaux',
      flagNames: {
        g: 'g : toutes les correspondances',
        i: 'i : ignorer la casse',
        m: 'm : ^ et $ par ligne',
        s: 's : le point inclut les sauts de ligne',
        u: 'u : Unicode',
        y: 'y : collé (à la position courante)',
      } as Record<string, string>,
      text: 'Texte à tester',
      replace: 'Remplacer par (facultatif)',
      replaceHint:
        '$1, $2… pour les groupes, $<nom> pour un groupe nommé, $& pour la correspondance entière.',
      replaced: 'Résultat du remplacement',
      results: 'Correspondances',
      preview: 'Aperçu (correspondances surlignées)',
      count: (n: number, truncated: boolean) =>
        n === 0
          ? 'Aucune correspondance.'
          : `${n}${truncated ? ' premières' : ''} correspondance${n > 1 ? 's' : ''}.`,
      number: 'N°',
      position: 'Position',
      value: 'Valeur',
      groups: 'Groupes',
      empty: '(vide)',
      unset: '(non capturé)',
      invalid: 'Expression invalide',
      running: 'Calcul…',
      timeout:
        'Calcul interrompu après une seconde et demie : l’expression s’emballe sur ce texte (retour arrière catastrophique, souvent des quantificateurs imbriqués comme (a+)+). Simplifiez-la.',
      tooLong: 'Texte limité à 100 000 caractères : seule cette partie est testée.',
      explain: 'Explication pas à pas',
      explainHint:
        'Lecture simplifiée : les classes imbriquées et certaines syntaxes avancées sont décrites telles quelles.',
      export: 'Copier pour un programme',
      jsLabel: 'JavaScript',
      phpLabel: 'PHP (preg_match)',
      engine:
        'Moteur : celui de votre navigateur (JavaScript). PHP (PCRE), Python ou .NET acceptent l’essentiel de cette syntaxe, avec des différences (groupes nommés en Python, drapeaux).',
      clear: 'Effacer',
      sampleButton: 'Charger un exemple',
      sample: {
        pattern: '(?<jour>\\d{2})/(?<mois>\\d{2})/(?<annee>\\d{4})',
        flags: 'g',
        text: 'Commande du 07/12/2026, livrée le 15/12/2026.\nFacture du 2026-12-20 (format ISO, non reconnu).',
        replacement: '$<annee>-$<mois>-$<jour>',
      },
    },
    generate: {
      sourceLabel: 'Partir de',
      sources: { preset: 'Un modèle courant', examples: 'Mes exemples' },
      preset: 'Modèle',
      presets: {
        email: 'Adresse e-mail',
        url: 'Adresse web (http, https)',
        domain: 'Nom de domaine',
        ipv4: 'Adresse IPv4',
        cidr: 'Réseau IPv4 en notation CIDR',
        mac: 'Adresse MAC',
        'date-iso': 'Date AAAA-MM-JJ',
        'date-fr': 'Date JJ/MM/AAAA',
        time: 'Heure HH:MM ou HH:MM:SS',
        'phone-fr': 'Téléphone français',
        'postcode-fr': 'Code postal français',
        siret: 'SIRET (format seulement)',
        'iban-fr': 'IBAN français (format seulement)',
        uuid: 'UUID / GUID',
        'hex-color': 'Couleur hexadécimale',
        slug: 'Slug d’URL',
        semver: 'Numéro de version (SemVer)',
        'windows-path': 'Chemin Windows',
        password: 'Mot de passe : 12 caractères, minuscule, majuscule, chiffre, symbole',
      } as Record<string, string>,
      modeLabel: 'Usage',
      modes: { validate: 'Valider une valeur entière (^…$)', search: 'Chercher dans un texte' },
      validateOnly: 'Ce modèle vérifie une valeur entière : il garde ses ancres.',
      formatOnly:
        'Ce modèle vérifie le format, pas la validité (clé de contrôle d’un IBAN ou d’un SIRET, existence d’une date comme le 31/02).',
      accepts: 'Accepte',
      rejects: 'Refuse',
      examples: 'Exemples à accepter (un par ligne)',
      examplesHint:
        'Donnez plusieurs exemples variés : la regex sera la plus précise qui les accepte tous.',
      counterExamples: 'Exemples à refuser (facultatif, un par ligne)',
      exact: 'Longueurs exactes observées',
      anchors: 'Valeur entière (ancres ^ et $)',
      strategies: {
        aligned: 'Même structure dans tous les exemples : une règle par position.',
        alnum: 'Structures différentes : lettres et chiffres sont confondus.',
        charset:
          'Exemples trop différents : une seule classe de caractères avec la plage de longueurs. Ajoutez des exemples plus homogènes pour une regex plus précise.',
      } satisfies Record<InferStrategy, string>,
      result: 'Expression générée',
      none: 'Saisissez au moins un exemple.',
      ok: 'accepté',
      ko: 'refusé',
      expectedOk: 'à accepter',
      expectedKo: 'à refuser',
      check: 'Vérification sur vos exemples',
      mismatch: (n: number) =>
        `${n} exemple(s) à refuser sont acceptés : ajoutez des exemples ou affinez la regex dans l’onglet Tester.`,
      send: 'Ouvrir dans le testeur',
    },
    copy: 'Copier',
    copied: 'Copié',
    privacy: 'Tout se passe dans votre navigateur : ni l’expression ni le texte ne sont envoyés.',
    seo: {
      whatTitle: 'Ce que fait l’outil',
      what: [
        [
          'Tester',
          'Correspondances surlignées dans le texte, position, groupes numérotés et nommés, remplacement avec $1 ou $<nom>, et tous les drapeaux de JavaScript (g, i, m, s, u, y).',
        ],
        [
          'Comprendre',
          'L’expression est découpée élément par élément et chaque élément est expliqué en français : ancres, classes, groupes, quantificateurs, assertions.',
        ],
        [
          'Générer',
          'Une vingtaine de modèles vérifiés (e-mail, IPv4, CIDR, MAC, dates, téléphone et code postal français, IBAN, SIRET, UUID…) ou une regex construite à partir de vos exemples, contrôlée sur des exemples à refuser.',
        ],
        [
          'Sans blocage',
          'L’expression s’exécute à part (Web Worker) : une regex qui s’emballe est arrêtée au bout d’une seconde et demie, sans figer la page.',
        ],
      ],
      howTitle: 'Comment l’utiliser',
      how: 'Saisissez l’expression sans les barres obliques, cochez les drapeaux, collez le texte : les correspondances s’affichent au fil de la frappe. Pour en créer une, ouvrez l’onglet Générer, choisissez un modèle ou donnez des exemples, puis « Ouvrir dans le testeur » pour l’essayer sur vos données. Copiez enfin la version JavaScript ou PHP.',
      faq: [
        [
          'Quelle syntaxe de regex est utilisée ?',
          'Celle de JavaScript, exécutée par votre navigateur. Elle est très proche de PCRE (PHP) ; Python demande (?P<nom>…) pour les groupes nommés, et .NET ou Java ont leurs propres drapeaux.',
        ],
        [
          'Pourquoi ma regex ne trouve-t-elle qu’une correspondance ?',
          'Sans le drapeau g, une expression s’arrête à la première correspondance. Cochez « g » pour les voir toutes.',
        ],
        [
          'Pourquoi ^ et $ ne marchent-ils pas ligne par ligne ?',
          'Par défaut, ils désignent le début et la fin du texte entier. Le drapeau m les fait porter sur chaque ligne.',
        ],
        [
          'Une regex peut-elle valider une adresse e-mail parfaitement ?',
          'Non : la norme est trop permissive pour une regex raisonnable. Le modèle proposé accepte les adresses courantes et refuse les erreurs typiques ; la seule vraie vérification reste l’envoi d’un message de confirmation.',
        ],
        [
          'Qu’est-ce qu’un retour arrière catastrophique ?',
          'Avec des quantificateurs imbriqués comme (a+)+ ou (\\w+\\s?)*, le moteur peut essayer un nombre exponentiel de combinaisons sur un texte qui ne correspond pas. L’outil coupe le calcul ; en production, c’est une faille de déni de service (ReDoS).',
        ],
        [
          'Mes données sont-elles envoyées quelque part ?',
          'Non : expression, texte et exemples restent dans votre navigateur.',
        ],
      ],
    },
    related: 'Voir aussi',
    relatedLinks: ['regex-exemples-utiles-admin-it'],
  },
};

const en: typeof fr = {
  ui: {
    meta: {
      title: 'Online Regex Tester and Generator, Explained Step by Step',
      description:
        'Test a regular expression against your text, see matches and groups, a step-by-step explanation, or generate a regex from presets or your own examples.',
      appDescription:
        'Free tool to test, explain and generate regular expressions (JavaScript engine), right in your browser.',
    },
    h1: 'Regex tester and generator',
    intro:
      'Test a regular expression against your text, understand it piece by piece, or generate one from a common preset or your own examples. Everything stays in your browser.',
    name: 'Regex tester and generator',
    card: 'Test a regular expression (matches, groups, replacement), explain it step by step, or generate it from presets and examples.',
    keywords:
      'regex tester regular expression test regex online regex generator explain regex regexp javascript php email phone validation',
    tabsLabel: 'Mode',
    tabs: { test: 'Test', generate: 'Generate' },
    test: {
      pattern: 'Regular expression',
      patternHint: 'Without slashes: \\d+, not /\\d+/.',
      flags: 'Flags',
      flagNames: {
        g: 'g: all matches',
        i: 'i: ignore case',
        m: 'm: ^ and $ per line',
        s: 's: dot matches line breaks',
        u: 'u: Unicode',
        y: 'y: sticky (at current position)',
      },
      text: 'Text to test',
      replace: 'Replace with (optional)',
      replaceHint: '$1, $2… for groups, $<name> for a named group, $& for the whole match.',
      replaced: 'Replacement result',
      results: 'Matches',
      preview: 'Preview (matches highlighted)',
      count: (n: number, truncated: boolean) =>
        n === 0 ? 'No match.' : `${truncated ? 'First ' : ''}${n} match${n > 1 ? 'es' : ''}.`,
      number: '#',
      position: 'Position',
      value: 'Value',
      groups: 'Groups',
      empty: '(empty)',
      unset: '(not captured)',
      invalid: 'Invalid expression',
      running: 'Computing…',
      timeout:
        'Computation stopped after one and a half seconds: the expression runs away on this text (catastrophic backtracking, often nested quantifiers such as (a+)+). Simplify it.',
      tooLong: 'Text limited to 100,000 characters: only that part is tested.',
      explain: 'Step-by-step explanation',
      explainHint: 'Simplified reading: nested classes and some advanced syntax are shown as is.',
      export: 'Copy for a program',
      jsLabel: 'JavaScript',
      phpLabel: 'PHP (preg_match)',
      engine:
        'Engine: your browser’s (JavaScript). PHP (PCRE), Python or .NET accept most of this syntax, with differences (named groups in Python, flags).',
      clear: 'Clear',
      sampleButton: 'Load an example',
      sample: {
        pattern: '(?<day>\\d{2})/(?<month>\\d{2})/(?<year>\\d{4})',
        flags: 'g',
        text: 'Ordered on 07/12/2026, delivered on 15/12/2026.\nInvoice dated 2026-12-20 (ISO format, not matched).',
        replacement: '$<year>-$<month>-$<day>',
      },
    },
    generate: {
      sourceLabel: 'Start from',
      sources: { preset: 'A common preset', examples: 'My examples' },
      preset: 'Preset',
      presets: {
        email: 'Email address',
        url: 'Web address (http, https)',
        domain: 'Domain name',
        ipv4: 'IPv4 address',
        cidr: 'IPv4 network in CIDR notation',
        mac: 'MAC address',
        'date-iso': 'Date YYYY-MM-DD',
        'date-fr': 'Date DD/MM/YYYY',
        time: 'Time HH:MM or HH:MM:SS',
        'phone-fr': 'French phone number',
        'postcode-fr': 'French postcode',
        siret: 'French SIRET (format only)',
        'iban-fr': 'French IBAN (format only)',
        uuid: 'UUID / GUID',
        'hex-color': 'Hex colour',
        slug: 'URL slug',
        semver: 'Version number (SemVer)',
        'windows-path': 'Windows path',
        password: 'Password: 12 characters, lowercase, uppercase, digit, symbol',
      },
      modeLabel: 'Use',
      modes: { validate: 'Validate a whole value (^…$)', search: 'Search within a text' },
      validateOnly: 'This preset checks a whole value: it keeps its anchors.',
      formatOnly:
        'This preset checks the format, not validity (IBAN or SIRET check digits, whether a date like 31/02 exists).',
      accepts: 'Accepts',
      rejects: 'Rejects',
      examples: 'Examples to accept (one per line)',
      examplesHint:
        'Give several varied examples: the regex will be the most precise one that accepts them all.',
      counterExamples: 'Examples to reject (optional, one per line)',
      exact: 'Exact observed lengths',
      anchors: 'Whole value (^ and $ anchors)',
      strategies: {
        aligned: 'Same structure in every example: one rule per position.',
        alnum: 'Different structures: letters and digits are merged.',
        charset:
          'Examples too different: a single character class with the length range. Add more consistent examples for a more precise regex.',
      },
      result: 'Generated expression',
      none: 'Enter at least one example.',
      ok: 'accepted',
      ko: 'rejected',
      expectedOk: 'to accept',
      expectedKo: 'to reject',
      check: 'Check against your examples',
      mismatch: (n: number) =>
        `${n} example(s) to reject are accepted: add examples or refine the regex in the Test tab.`,
      send: 'Open in the tester',
    },
    copy: 'Copy',
    copied: 'Copied',
    privacy: 'Everything happens in your browser: neither the expression nor the text is sent.',
    seo: {
      whatTitle: 'What the tool does',
      what: [
        [
          'Test',
          'Matches highlighted in the text, position, numbered and named groups, replacement with $1 or $<name>, and every JavaScript flag (g, i, m, s, u, y).',
        ],
        [
          'Understand',
          'The expression is split piece by piece and each piece is explained: anchors, classes, groups, quantifiers, assertions.',
        ],
        [
          'Generate',
          'About twenty tested presets (email, IPv4, CIDR, MAC, dates, French phone and postcode, IBAN, SIRET, UUID…) or a regex built from your examples, checked against examples to reject.',
        ],
        [
          'No freezing',
          'The expression runs separately (Web Worker): a runaway regex is stopped after one and a half seconds, without freezing the page.',
        ],
      ],
      howTitle: 'How to use it',
      how: 'Type the expression without slashes, tick the flags, paste the text: matches appear as you type. To create one, open the Generate tab, pick a preset or give examples, then “Open in the tester” to try it on your data. Finally copy the JavaScript or PHP version.',
      faq: [
        [
          'Which regex syntax is used?',
          'JavaScript’s, run by your browser. It is very close to PCRE (PHP); Python requires (?P<name>…) for named groups, and .NET or Java have their own flags.',
        ],
        [
          'Why does my regex find only one match?',
          'Without the g flag, an expression stops at the first match. Tick “g” to see them all.',
        ],
        [
          'Why don’t ^ and $ work line by line?',
          'By default they mean the start and end of the whole text. The m flag makes them apply to each line.',
        ],
        [
          'Can a regex validate an email address perfectly?',
          'No: the standard is too permissive for a reasonable regex. The preset accepts common addresses and rejects typical mistakes; the only real check is sending a confirmation message.',
        ],
        [
          'What is catastrophic backtracking?',
          'With nested quantifiers such as (a+)+ or (\\w+\\s?)*, the engine may try an exponential number of combinations on a text that does not match. The tool stops the computation; in production, it is a denial-of-service flaw (ReDoS).',
        ],
        ['Is my data sent anywhere?', 'No: expression, text and examples stay in your browser.'],
      ],
    },
    related: 'See also',
    relatedLinks: ['regex-useful-examples-it-admins'],
  },
};

export const REGEX_TOOL = { fr, en };

export const explainToken = (token: Token, lang: 'fr' | 'en'): string =>
  (lang === 'fr' ? EXPLAIN_FR : EXPLAIN_EN)[token.kind](token);
