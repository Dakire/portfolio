// Textes du comparateur de textes (FR/EN). Les deux langues ont exactement les mêmes clés (vérifié par les tests unitaires).
const s = (n: number): string => (n > 1 ? 's' : '');

export const TEXT_DIFF = {
  fr: {
    ui: {
      meta: {
        title: 'Comparer deux textes en ligne : voir les différences | Guillaume Richard',
        description:
          'Comparez deux textes ou fichiers et voyez chaque différence, mot à mot, même invisible (espace insécable, fin de ligne). Rien n’est envoyé. Gratuit.',
        appDescription:
          'Outil gratuit pour comparer deux textes ou fichiers ligne par ligne et mot à mot, dans le navigateur, sans envoi de données.',
      },
      name: 'Comparateur de textes',
      card: 'Deux versions d’un texte ou d’un fichier de configuration : chaque différence, mot à mot.',
      keywords:
        'comparer texte textes fichier fichiers difference differences diff comparateur configuration version patch code invisible espace insecable',
      h1: 'Comparateur de textes',
      intro:
        'Collez deux versions d’un texte, d’un contrat ou d’un fichier de configuration : les différences s’affichent aussitôt.',
      form: {
        a: 'Texte d’origine',
        b: 'Texte modifié',
        placeholderA: 'Collez la première version, ou déposez un fichier.',
        placeholderB: 'Collez la seconde version, ou déposez un fichier.',
        open: 'Ouvrir un fichier',
        openFor: { a: '(texte d’origine)', b: '(texte modifié)' },
        swap: 'Inverser',
        clear: 'Tout effacer',
        sample: 'Insérer un exemple',
        ignoreCase: 'Ignorer majuscules et minuscules',
        ignoreSpaces: 'Ignorer les espaces en trop',
        sampleA:
          '# Serveur web\nnom: exemple.fr\nport: 80\nchiffrement: non\nclients_max: 200\njournal: /var/log/web.log\ncontact: admin@exemple.fr\n',
        sampleB:
          '# Serveur web\nnom: exemple.fr\nport: 443\nchiffrement: oui\nredirection: https\nclients_max: 200\njournal: /var/log/web.log\ncontact: admin@exemple.fr\u00a0\n',
      },
      errors: {
        size: 'Ce fichier dépasse 5 Mo : trop lourd pour une comparaison dans le navigateur.',
        binary:
          'Ce fichier n’est pas du texte (image, PDF, document Office…). Copiez plutôt son contenu.',
        read: 'Ce fichier n’a pas pu être lu.',
        timeout:
          'La comparaison prend trop de temps : les textes sont trop longs ou trop différents. Essayez avec une partie seulement.',
      },
      results: {
        title: 'Différences',
        empty: 'Le résultat s’affiche ici dès que les deux textes sont remplis.',
        running: 'Comparaison…',
        identical: 'Les deux textes sont identiques.',
        equivalent: 'Aucune différence, avec les options choisies.',
        onlyDetails: 'Aucune différence dans les lignes, mais un détail change :',
        changed: (n: number) => `${n} ligne${s(n)} modifiée${s(n)}`,
        added: (n: number) => `${n} ajoutée${s(n)}`,
        removed: (n: number) => `${n} supprimée${s(n)}`,
        invisible: (n: number) =>
          n > 1
            ? `${n} lignes semblent identiques à l’œil\u00a0: seuls des caractères invisibles changent. Ils sont affichés entre crochets ou par un point.`
            : 'Une ligne semble identique à l’œil\u00a0: seuls des caractères invisibles changent. Ils sont affichés entre crochets ou par un point.',
        approximate:
          'Textes longs et très différents : certaines lignes déplacées peuvent apparaître comme supprimées puis ajoutées.',
        finalNewline: {
          a: 'Seul le texte d’origine finit par un saut de ligne.',
          b: 'Seul le texte modifié finit par un saut de ligne.',
        },
        eol: (a: string, b: string) => `Fins de ligne différentes : ${a}, puis ${b}.`,
        eols: {
          lf: 'Unix (LF)',
          crlf: 'Windows (CRLF)',
          cr: 'ancien Mac (CR)',
          mixed: 'mélangées',
          none: 'aucune',
        },
        encoding: (a: string, b: string) => `Encodages différents : ${a}, puis ${b}.`,
        encodings: {
          'utf-8': 'UTF-8',
          'utf-8-bom': 'UTF-8 avec BOM',
          'utf-16le': 'UTF-16 LE',
          'utf-16be': 'UTF-16 BE',
          'windows-1252': 'Windows-1252',
        },
        view: 'Affichage',
        split: 'Côte à côte',
        unified: 'L’un sous l’autre',
        previous: 'Différence précédente',
        next: 'Différence suivante',
        position: (i: number, total: number) => `${i} sur ${total}`,
        gap: (n: number) => `Afficher ${n} lignes identiques`,
        more: (n: number) => `Afficher la suite (${n} lignes)`,
        lineA: 'Ligne (origine)',
        lineB: 'Ligne (modifié)',
        sign: 'Changement',
        content: 'Contenu',
        minus: 'supprimé',
        plus: 'ajouté',
        copy: 'Copier le correctif (.diff)',
        copied: 'Correctif copié',
        download: 'Télécharger le correctif',
        patchNote:
          'Le correctif est au format « diff unifié », accepté par git apply et patch. Il utilise des fins de ligne Unix.',
        fileA: 'origine.txt',
        fileB: 'modifie.txt',
      },
      privacy: 'Vos textes restent dans votre navigateur : rien n’est envoyé ni enregistré.',
      seo: {
        whatTitle: 'Ce que montre le comparateur',
        what: [
          [
            'Les mots qui changent',
            'Une ligne modifiée est rapprochée de sa version d’origine, et seuls les mots différents sont marqués.',
          ],
          [
            'Ce que l’œil ne voit pas',
            'Espace insécable, tabulation, caractère de largeur nulle, accent codé autrement : ils sont affichés.',
          ],
          [
            'Les détails d’un fichier',
            'Encodage, fins de ligne Windows ou Unix et saut de ligne final, si vous ouvrez les fichiers.',
          ],
          [
            'Un correctif réutilisable',
            'Le résultat se télécharge au format diff unifié, que git et patch savent appliquer.',
          ],
        ],
        howTitle: 'Comment les textes sont comparés',
        how: 'L’outil cherche la plus longue suite de lignes communes aux deux textes, avec la méthode utilisée par défaut dans Git (algorithme de Myers). Ce qui reste est supprimé ou ajouté. Les lignes qui se ressemblent sont ensuite rapprochées et comparées mot à mot. Le calcul se fait dans votre navigateur, à part de l’affichage, pour que la page reste fluide avec de gros fichiers.',
        faq: [
          [
            'Mes textes sont-ils envoyés quelque part ?',
            'Non. La comparaison se fait dans votre navigateur, et rien n’est gardé : fermer la page efface tout. Vous pouvez comparer un contrat ou un fichier de configuration sans le transmettre à un tiers.',
          ],
          [
            'Pourquoi deux lignes qui semblent identiques sont-elles signalées ?',
            'Elles contiennent un caractère invisible différent : souvent une espace insécable copiée depuis un site ou Word, une espace en fin de ligne ou une tabulation. C’est une cause fréquente d’erreur dans un script ou un fichier de configuration.',
          ],
          [
            'Puis-je comparer des fichiers Word, Excel ou PDF ?',
            'Pas directement : ce ne sont pas des fichiers texte. Copiez leur contenu et collez-le dans les deux zones. La mise en forme ne sera pas comparée.',
          ],
          [
            'Quelle taille de fichier est acceptée ?',
            'Jusqu’à 5 Mo par fichier. Avec deux textes longs et presque entièrement différents, le résultat peut être approché ; l’outil le signale.',
          ],
          [
            'À quoi sert le correctif .diff ?',
            'Il décrit les changements dans un format standard. Un collègue peut l’appliquer avec git apply ou patch, ou le relire avant de modifier un serveur.',
          ],
        ],
      },
      related: 'Voir aussi',
      relatedLinks: [
        'comparer-deux-fichiers-differences-caracteres-invisibles',
        'erreurs-json-courantes-corriger',
        'regex-exemples-utiles-admin-it',
      ],
    },
  },
  en: {
    ui: {
      meta: {
        title: 'Compare two texts online and see the differences | Guillaume Richard',
        description:
          'Compare two texts or files and see every difference, word by word, even invisible ones (non-breaking space, line ending). Nothing is sent. Free.',
        appDescription:
          'Free tool to compare two texts or files line by line and word by word, in the browser, with no data sent.',
      },
      name: 'Text compare',
      card: 'Two versions of a text or configuration file: every difference, word by word.',
      keywords:
        'compare text texts file files difference differences diff checker configuration version patch code invisible non-breaking space',
      h1: 'Text compare',
      intro:
        'Paste two versions of a text, a contract or a configuration file: the differences show up right away.',
      form: {
        a: 'Original text',
        b: 'Modified text',
        placeholderA: 'Paste the first version, or drop a file.',
        placeholderB: 'Paste the second version, or drop a file.',
        open: 'Open a file',
        openFor: { a: '(original text)', b: '(modified text)' },
        swap: 'Swap',
        clear: 'Clear all',
        sample: 'Insert an example',
        ignoreCase: 'Ignore upper and lower case',
        ignoreSpaces: 'Ignore extra spaces',
        sampleA:
          '# Web server\nname: example.com\nport: 80\nencryption: no\nmax_clients: 200\nlog: /var/log/web.log\ncontact: admin@example.com\n',
        sampleB:
          '# Web server\nname: example.com\nport: 443\nencryption: yes\nredirect: https\nmax_clients: 200\nlog: /var/log/web.log\ncontact: admin@example.com\u00a0\n',
      },
      errors: {
        size: 'This file is over 5 MB: too large to compare in the browser.',
        binary: 'This file is not text (image, PDF, Office document…). Copy its content instead.',
        read: 'This file could not be read.',
        timeout:
          'The comparison is taking too long: the texts are too long or too different. Try with only a part of them.',
      },
      results: {
        title: 'Differences',
        empty: 'The result appears here as soon as both texts are filled in.',
        running: 'Comparing…',
        identical: 'Both texts are identical.',
        equivalent: 'No difference, with the chosen options.',
        onlyDetails: 'No difference in the lines, but one detail changes:',
        changed: (n: number) => `${n} line${s(n)} changed`,
        added: (n: number) => `${n} added`,
        removed: (n: number) => `${n} removed`,
        invisible: (n: number) =>
          n > 1
            ? `${n} lines look identical: only invisible characters change. They are shown in brackets or as a dot.`
            : 'One line looks identical: only invisible characters change. They are shown in brackets or as a dot.',
        approximate:
          'Long and very different texts: some moved lines may appear as removed then added.',
        finalNewline: {
          a: 'Only the original text ends with a line break.',
          b: 'Only the modified text ends with a line break.',
        },
        eol: (a: string, b: string) => `Different line endings: ${a}, then ${b}.`,
        eols: {
          lf: 'Unix (LF)',
          crlf: 'Windows (CRLF)',
          cr: 'old Mac (CR)',
          mixed: 'mixed',
          none: 'none',
        },
        encoding: (a: string, b: string) => `Different encodings: ${a}, then ${b}.`,
        encodings: {
          'utf-8': 'UTF-8',
          'utf-8-bom': 'UTF-8 with BOM',
          'utf-16le': 'UTF-16 LE',
          'utf-16be': 'UTF-16 BE',
          'windows-1252': 'Windows-1252',
        },
        view: 'View',
        split: 'Side by side',
        unified: 'One below the other',
        previous: 'Previous difference',
        next: 'Next difference',
        position: (i: number, total: number) => `${i} of ${total}`,
        gap: (n: number) => `Show ${n} identical lines`,
        more: (n: number) => `Show more (${n} lines)`,
        lineA: 'Line (original)',
        lineB: 'Line (modified)',
        sign: 'Change',
        content: 'Content',
        minus: 'removed',
        plus: 'added',
        copy: 'Copy the patch (.diff)',
        copied: 'Patch copied',
        download: 'Download the patch',
        patchNote:
          'The patch uses the “unified diff” format, accepted by git apply and patch. It has Unix line endings.',
        fileA: 'original.txt',
        fileB: 'modified.txt',
      },
      privacy: 'Your texts stay in your browser: nothing is sent or stored.',
      seo: {
        whatTitle: 'What the comparison shows',
        what: [
          [
            'The words that change',
            'A changed line is matched with its original version, and only the different words are marked.',
          ],
          [
            'What the eye cannot see',
            'Non-breaking space, tab, zero-width character, accent encoded another way: they are displayed.',
          ],
          [
            'File details',
            'Encoding, Windows or Unix line endings and final line break, when you open the files.',
          ],
          [
            'A reusable patch',
            'The result can be downloaded as a unified diff, which git and patch can apply.',
          ],
        ],
        howTitle: 'How the texts are compared',
        how: 'The tool looks for the longest sequence of lines common to both texts, with the method Git uses by default (Myers’ algorithm). What remains was removed or added. Lines that look alike are then matched and compared word by word. The work runs in your browser, apart from the display, so the page stays responsive with large files.',
        faq: [
          [
            'Are my texts sent anywhere?',
            'No. The comparison runs in your browser and nothing is kept: closing the page erases everything. You can compare a contract or a configuration file without handing it to a third party.',
          ],
          [
            'Why are two lines that look identical reported?',
            'They contain a different invisible character: often a non-breaking space copied from a website or Word, a space at the end of the line or a tab. It is a common cause of errors in a script or configuration file.',
          ],
          [
            'Can I compare Word, Excel or PDF files?',
            'Not directly: they are not text files. Copy their content and paste it into the two areas. Formatting will not be compared.',
          ],
          [
            'What file size is accepted?',
            'Up to 5 MB per file. With two long and almost entirely different texts, the result may be approximate; the tool says so.',
          ],
          [
            'What is the .diff patch for?',
            'It describes the changes in a standard format. A colleague can apply it with git apply or patch, or review it before changing a server.',
          ],
        ],
      },
      related: 'See also',
      relatedLinks: [
        'compare-two-files-differences-invisible-characters',
        'common-json-errors-how-to-fix',
        'regex-useful-examples-it-admins',
      ],
    },
  },
};
