// Textes du testeur de mot de passe (FR/EN).
import type { AdviceCode, Segment } from '@grichard/tools-core/password-strength';

type Kinds = Record<Segment['kind'], string>;
type Advice = Record<AdviceCode, { title: string; detail: string }>;

export const PASSWORD_STRENGTH = {
  fr: {
    ui: {
      meta: {
        title: 'Tester la force d’un mot de passe dans votre navigateur',
        description:
          'Votre mot de passe est-il solide ? Mots courants, suites clavier, dates et substitutions repérés dans votre navigateur, avec le temps de cassage estimé.',
        appDescription:
          'Testeur gratuit de mots de passe : estimation locale de la force, motifs prévisibles repérés, conseils et, en option, recherche dans les fuites connues.',
      },
      name: 'Testeur de mot de passe',
      card: 'Savoir si un mot de passe résiste, et ce qui le rend facile à deviner.',
      keywords:
        'mot de passe password force robustesse solide tester verifier securite fuite pwned entropie casser pirater temps bruteforce',
      h1: 'Tester la force d’un mot de passe',
      intro:
        'Tapez un mot de passe : l’outil repère ce qu’un attaquant essaierait en premier et estime le temps nécessaire pour le trouver. L’analyse se fait dans votre navigateur : le mot de passe n’est ni envoyé ni enregistré.',
      form: {
        password: 'Mot de passe à tester',
        hint: 'Dans le doute, testez un mot de passe construit de la même façon que le vôtre.',
        related: 'Mots liés à vous (facultatif)',
        relatedHint: 'Nom, société, site, animal… : un attaquant qui vous vise les essaiera.',
        relatedPlaceholder: 'dupont, monsite',
        show: 'Afficher',
        hide: 'Masquer',
        examples: 'Essayer avec',
      },
      result: {
        title: 'Résultat',
        strength: 'Robustesse',
        strengths: {
          veryWeak: 'Très faible',
          weak: 'Faible',
          fair: 'Moyenne',
          good: 'Bonne',
          strong: 'Excellente',
        },
        summary: (length: number, bits: number) =>
          `${length} caractère${length > 1 ? 's' : ''}, environ ${bits} bit${bits > 1 ? 's' : ''} d’entropie`,
        timesTitle: 'Temps moyen pour le trouver',
        times: {
          throttled: 'Page de connexion qui limite les essais',
          slowHash: 'Base volée, mots de passe bien protégés',
          fastHash: 'Base volée, mots de passe mal protégés',
        },
        timesNote:
          'Ordres de grandeur : 100 essais par heure, 10 000 par seconde (bcrypt, Argon2), 10 milliards par seconde (MD5, NTLM).',
        adviceTitle: 'Ce qu’il faut en retenir',
        partsTitle: 'Comment il se découpe',
        position: (start: number, end: number) =>
          end - start === 1 ? `Caractère ${end}` : `Caractères ${start + 1} à ${end}`,
        bits: (n: number) => (n > 1 ? 'bits' : 'bit'),
        kinds: {
          common: 'mot de passe très courant',
          word: 'mot ordinaire',
          name: 'prénom',
          context: 'mot lié à vous',
          sequence: 'suite logique',
          keyboard: 'touches voisines',
          repeat: 'répétition',
          date: 'date',
          year: 'année',
          passphrase: 'mot d’une phrase de passe',
          random: 'sans motif reconnu',
        } satisfies Kinds,
        disguised: 'déguisé',
        limit:
          'Les listes de mots utilisées ici sont courtes : un mot rare ou une citation connue peut être surestimé.',
        generator: 'Créer un mot de passe solide',
      },
      leak: {
        title: 'A-t-il déjà fuité ?',
        option: 'Autoriser la recherche dans les fuites connues (Have I Been Pwned)',
        explain:
          'Désactivée par défaut, car elle interroge un service externe. Le mot de passe ne part pas : seuls les 5 premiers caractères de son empreinte SHA-1 sont envoyés à api.pwnedpasswords.com, qui voit aussi votre adresse IP. La comparaison se fait dans votre navigateur.',
        check: 'Chercher dans les fuites',
        checking: 'Recherche…',
        found: (n: number) => ({
          title: `Présent dans les fuites connues (${n.toLocaleString('fr-FR')} fois)`,
          detail:
            'Ne l’utilisez plus, quelle que soit sa robustesse, et changez-le partout où il sert : les attaquants ont déjà cette liste.',
        }),
        absent: {
          title: 'Absent des fuites connues de ce service',
          detail: 'C’est bon signe, pas une garantie : toutes les fuites ne sont pas publiques.',
        },
        error: {
          title: 'La recherche n’a pas abouti',
          detail:
            'Le service n’a pas répondu ou a été bloqué (réseau, extension). On ne peut rien en conclure ; réessayez plus tard.',
        },
      },
      status: { ok: 'Bien', warn: 'À améliorer', error: 'À changer', info: 'À savoir' },
      advice: {
        empty: { title: '', detail: '' },
        good: {
          title: 'Difficile à trouver par essais successifs',
          detail: 'Gardez-le pour un seul service, dans un gestionnaire de mots de passe.',
        },
        common: {
          title: 'Il fait partie des premiers essayés',
          detail: 'Les attaques commencent par la liste des mots de passe les plus courants.',
        },
        tooShort: {
          title: 'Moins de 8 caractères',
          detail: 'C’est sous le minimum recommandé, même avec une double authentification.',
        },
        short: {
          title: 'Moins de 15 caractères',
          detail:
            'Le NIST demande 15 caractères quand le mot de passe est la seule protection, 8 avec une double authentification.',
        },
        context: {
          title: 'Il contient un mot lié à vous',
          detail: 'Nom, société ou site : c’est ce qu’essaie une attaque ciblée.',
        },
        words: {
          title: 'Il contient un mot ou un prénom courant',
          detail:
            'Un mot du dictionnaire se devine d’un bloc, pas lettre par lettre. Préférez plusieurs mots tirés au hasard.',
        },
        patterns: {
          title: 'Il contient une suite, des touches voisines ou une répétition',
          detail: '« 1234 », « azerty » ou « aaa » n’ajoutent presque rien.',
        },
        dates: {
          title: 'Il contient une année ou une date',
          detail: 'Années récentes et dates de naissance sont testées en priorité.',
        },
        shape: {
          title: 'Sa forme est prévisible',
          detail:
            'Une majuscule au début, des chiffres puis un symbole à la fin : c’est la forme la plus fréquente, donc la première essayée.',
        },
        substitutions: {
          title: 'Les remplacements ne trompent personne',
          detail: '« @ » pour « a », « 0 » pour « o » ou un mot à l’envers sont essayés d’office.',
        },
      } satisfies Advice,
      seo: {
        whatTitle: 'Ce que l’outil repère',
        what: [
          [
            'Mots et prénoms',
            'Mots de passe très courants, mots français et anglais, prénoms, y compris écrits avec des substitutions (« P@ssw0rd ») ou à l’envers.',
          ],
          [
            'Motifs',
            'Suites (« 1234 », « abcd »), touches voisines en AZERTY et en QWERTY, répétitions, années et dates.',
          ],
          [
            'Forme générale',
            'La forme « Majuscule, minuscules, chiffres, symbole », celle que produisent les règles de complexité.',
          ],
          [
            'Phrases de passe',
            'Trois mots ou plus séparés par un tiret ou une espace : la force est comptée par mot, comme s’ils étaient tirés d’une liste de 7 776 mots.',
          ],
        ],
        howTitle: 'Comment la force est estimée',
        how: 'L’outil cherche le découpage du mot de passe le moins coûteux à deviner : un mot courant compte pour quelques bits, un caractère sans motif pour 5 à 7 bits. Le total, en bits, donne le nombre d’essais nécessaires, chaque bit le doublant. C’est une estimation volontairement prudente, pas une garantie.',
        faq: [
          [
            'Puis-je taper mon vrai mot de passe ici ?',
            'Le calcul se fait dans votre navigateur : le mot de passe n’est ni envoyé, ni enregistré, ni placé dans l’adresse de la page. Par principe, ne tapez malgré tout un mot de passe en service que là où il sert : un mot de passe construit de la même façon donnera le même résultat.',
          ],
          [
            'Pourquoi « Printemps2026! » est-il jugé faible ?',
            'Il respecte les règles habituelles (majuscule, chiffres, symbole), mais il se résume à une saison, une année et un point d’exclamation. Les outils de cassage essaient ces combinaisons très tôt.',
          ],
          [
            'Un mot de passe jugé excellent est-il sûr ?',
            'Il résiste aux essais, mais pas à une fuite, à un site d’hameçonnage ni à une réutilisation sur plusieurs services. Utilisez un mot de passe différent par service et activez la double authentification.',
          ],
          [
            'L’outil vérifie-t-il si mon mot de passe a fuité ?',
            'Seulement si vous le demandez : cochez l’option sous le résultat, puis lancez la recherche. L’outil envoie alors à Have I Been Pwned les 5 premiers caractères de l’empreinte SHA-1, reçoit toutes les empreintes qui commencent ainsi et compare dans votre navigateur. Le service ne peut pas savoir quel mot de passe vous testez.',
          ],
        ],
        privacy:
          'Le mot de passe et les mots liés à vous restent dans la page : ils ne sont ni envoyés, ni enregistrés, et disparaissent dès que vous la quittez. Si vous activez la recherche dans les fuites, 5 caractères de l’empreinte SHA-1 du mot de passe et votre adresse IP parviennent à Have I Been Pwned (api.pwnedpasswords.com).',
      },
      related: 'Voir aussi',
      relatedLinks: [
        'mot-de-passe-compromis-verifier-fuite',
        'mot-de-passe-solide-longueur-entropie-nist',
        'securiser-microsoft-365-google-workspace-reglages-de-base',
      ],
    },
  },
  en: {
    ui: {
      meta: {
        title: 'Password strength tester that runs in your browser',
        description:
          'Is your password strong? Common words, keyboard runs, dates and substitutions spotted in your browser, with an estimated time to crack it.',
        appDescription:
          'Free password strength tester: local estimate, predictable patterns spotted, advice and an optional search of known leaks.',
      },
      name: 'Password strength tester',
      card: 'Find out whether a password holds up, and what makes it easy to guess.',
      keywords:
        'password strength test check strong secure entropy crack time brute force hacked leak pwned',
      h1: 'Test a password’s strength',
      intro:
        'Type a password: the tool spots what an attacker would try first and estimates how long finding it would take. The analysis runs in your browser: the password is neither sent nor stored.',
      form: {
        password: 'Password to test',
        hint: 'If in doubt, test a password built the same way as yours.',
        related: 'Words linked to you (optional)',
        relatedHint: 'Name, company, website, pet…: an attacker targeting you will try them.',
        relatedPlaceholder: 'smith, mysite',
        show: 'Show',
        hide: 'Hide',
        examples: 'Try with',
      },
      result: {
        title: 'Result',
        strength: 'Strength',
        strengths: {
          veryWeak: 'Very weak',
          weak: 'Weak',
          fair: 'Fair',
          good: 'Good',
          strong: 'Excellent',
        },
        summary: (length: number, bits: number) =>
          `${length} character${length === 1 ? '' : 's'}, about ${bits} bit${bits === 1 ? '' : 's'} of entropy`,
        timesTitle: 'Average time to find it',
        times: {
          throttled: 'Login page that limits attempts',
          slowHash: 'Stolen database, well-protected passwords',
          fastHash: 'Stolen database, poorly protected passwords',
        },
        timesNote:
          'Orders of magnitude: 100 guesses per hour, 10,000 per second (bcrypt, Argon2), 10 billion per second (MD5, NTLM).',
        adviceTitle: 'What to take away',
        partsTitle: 'How it breaks down',
        position: (start: number, end: number) =>
          end - start === 1 ? `Character ${end}` : `Characters ${start + 1} to ${end}`,
        bits: (n: number) => (n === 1 ? 'bit' : 'bits'),
        kinds: {
          common: 'very common password',
          word: 'ordinary word',
          name: 'first name',
          context: 'word linked to you',
          sequence: 'sequence',
          keyboard: 'neighbouring keys',
          repeat: 'repetition',
          date: 'date',
          year: 'year',
          passphrase: 'word of a passphrase',
          random: 'no known pattern',
        } satisfies Kinds,
        disguised: 'disguised',
        limit:
          'The word lists used here are short: a rare word or a well-known quote may be overrated.',
        generator: 'Create a strong password',
      },
      leak: {
        title: 'Has it already leaked?',
        option: 'Allow a search of known leaks (Have I Been Pwned)',
        explain:
          'Off by default, because it queries an external service. The password does not leave: only the first 5 characters of its SHA-1 hash are sent to api.pwnedpasswords.com, which also sees your IP address. The comparison happens in your browser.',
        check: 'Search known leaks',
        checking: 'Searching…',
        found: (n: number) => ({
          title: `Found in known leaks (${n.toLocaleString('en-GB')} time${n === 1 ? '' : 's'})`,
          detail:
            'Stop using it, however strong it looks, and change it everywhere it is used: attackers already have this list.',
        }),
        absent: {
          title: 'Not found in the leaks this service knows',
          detail: 'A good sign, not a guarantee: not every leak is public.',
        },
        error: {
          title: 'The search did not complete',
          detail:
            'The service did not answer or was blocked (network, extension). Nothing can be concluded; try again later.',
        },
      },
      status: { ok: 'Good', warn: 'To improve', error: 'To change', info: 'Good to know' },
      advice: {
        empty: { title: '', detail: '' },
        good: {
          title: 'Hard to find by trial and error',
          detail: 'Keep it for a single service, in a password manager.',
        },
        common: {
          title: 'It is among the first ones tried',
          detail: 'Attacks start with the list of the most common passwords.',
        },
        tooShort: {
          title: 'Fewer than 8 characters',
          detail: 'That is below the recommended minimum, even with two-factor authentication.',
        },
        short: {
          title: 'Fewer than 15 characters',
          detail:
            'NIST asks for 15 characters when the password is the only protection, 8 with two-factor authentication.',
        },
        context: {
          title: 'It contains a word linked to you',
          detail: 'Name, company or website: that is what a targeted attack tries.',
        },
        words: {
          title: 'It contains a common word or first name',
          detail:
            'A dictionary word is guessed as a block, not letter by letter. Prefer several words drawn at random.',
        },
        patterns: {
          title: 'It contains a sequence, neighbouring keys or a repetition',
          detail: '“1234”, “qwerty” or “aaa” add almost nothing.',
        },
        dates: {
          title: 'It contains a year or a date',
          detail: 'Recent years and birth dates are tested first.',
        },
        shape: {
          title: 'Its shape is predictable',
          detail:
            'A capital first, digits then a symbol at the end: the most frequent shape, so the first one tried.',
        },
        substitutions: {
          title: 'Substitutions fool nobody',
          detail: '“@” for “a”, “0” for “o” or a reversed word are tried as a matter of course.',
        },
      } satisfies Advice,
      seo: {
        whatTitle: 'What the tool spots',
        what: [
          [
            'Words and first names',
            'Very common passwords, French and English words, first names, including those written with substitutions (“P@ssw0rd”) or backwards.',
          ],
          [
            'Patterns',
            'Sequences (“1234”, “abcd”), neighbouring keys on AZERTY and QWERTY keyboards, repetitions, years and dates.',
          ],
          [
            'Overall shape',
            'The “Capital, lowercase, digits, symbol” shape, the one complexity rules produce.',
          ],
          [
            'Passphrases',
            'Three or more words separated by a hyphen or a space: strength is counted per word, as if drawn from a list of 7,776 words.',
          ],
        ],
        howTitle: 'How strength is estimated',
        how: 'The tool looks for the way of splitting the password that is cheapest to guess: a common word is worth a few bits, a character without a pattern 5 to 7 bits. The total, in bits, gives the number of guesses needed, each bit doubling it. It is a deliberately cautious estimate, not a guarantee.',
        faq: [
          [
            'Can I type my real password here?',
            'The calculation runs in your browser: the password is not sent, stored or put in the page address. As a matter of principle, still type a password in use only where it is used: one built the same way will give the same result.',
          ],
          [
            'Why is “Summer2026!” rated weak?',
            'It follows the usual rules (capital, digits, symbol), but comes down to a season, a year and an exclamation mark. Cracking tools try these combinations very early.',
          ],
          [
            'Is a password rated excellent safe?',
            'It withstands guessing, but not a leak, a phishing site or reuse across services. Use a different password for each service and turn on two-factor authentication.',
          ],
          [
            'Does the tool check whether my password has leaked?',
            'Only if you ask: tick the option below the result, then start the search. The tool then sends Have I Been Pwned the first 5 characters of the SHA-1 hash, receives every hash starting that way and compares in your browser. The service cannot tell which password you are testing.',
          ],
        ],
        privacy:
          'The password and the words linked to you stay in the page: they are neither sent nor stored, and disappear as soon as you leave it. If you turn on the leak search, 5 characters of the password’s SHA-1 hash and your IP address reach Have I Been Pwned (api.pwnedpasswords.com).',
      },
      related: 'See also',
      relatedLinks: [
        'check-password-leaked-data-breach',
        'strong-password-length-entropy-nist',
        'secure-microsoft-365-google-workspace-baseline-settings',
      ],
    },
  },
};
