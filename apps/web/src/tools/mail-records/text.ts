// Textes du générateur SPF et DMARC (FR/EN). Les constats communs avec le DNS Lookup viennent de ../dns/text.
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

export const MAIL_RECORDS = {
  fr: {
    ui: {
      meta: {
        title: 'Générateur SPF et DMARC avec contrôle des 10 requêtes DNS',
        description:
          'Créez les enregistrements SPF et DMARC de votre domaine : fournisseurs courants, limite des 10 requêtes DNS vérifiée, comparaison avec l’existant.',
        appDescription:
          'Générateur gratuit d’enregistrements SPF et DMARC : choix guidé, comptage des requêtes DNS de SPF, comparaison avec les enregistrements déjà publiés.',
      },
      name: 'Générateur SPF et DMARC',
      card: 'Écrire les enregistrements SPF et DMARC d’un domaine, sans oublier un expéditeur ni dépasser la limite.',
      keywords:
        'spf dmarc generateur creer enregistrement txt dns messagerie email mail spam usurpation include 10 requetes lookup permerror politique rua',
      h1: 'Générer les enregistrements SPF et DMARC',
      intro:
        'Indiquez qui envoie des e-mails pour votre domaine : l’outil écrit les deux enregistrements à publier, compte les requêtes DNS de SPF et les compare à ce qui est déjà en place.',
      form: {
        senderTitle: 'Qui envoie des e-mails ?',
        domain: 'Domaine',
        domainHint: 'Ce qui suit le @ de vos adresses. Il sert seulement au contrôle dans le DNS.',
        domainPlaceholder: 'exemple.fr',
        noMail: 'Ce domaine n’envoie jamais d’e-mail',
        senders: 'Services utilisés',
        web: 'Le serveur du site web (formulaires, boutique)',
        sendersNote:
          'Amazon SES, Mailchimp, SendGrid et d’autres services d’envoi utilisent en général leur propre adresse de retour : suivez leur procédure (souvent DKIM), sans les ajouter ici.',
        others: 'Autres serveurs ou services (facultatif)',
        othersHint:
          'Une adresse IP, une plage (203.0.113.0/24) ou le domaine donné par le service (spf.exemple.com). Un par ligne ou séparés par des virgules.',
        all: 'Pour tous les autres serveurs',
        soft: 'Suspect (~all)',
        hard: 'Refusé (-all)',
        allNote:
          'Dans le doute, gardez ~all : c’est DMARC qui décide ensuite. Avec -all, certains serveurs refusent un message, transféré par exemple, avant d’avoir regardé sa signature DKIM.',
        dmarcTitle: 'Que faire des messages frauduleux ?',
        policy: 'Politique DMARC',
        policies: {
          none: 'Observer (none)',
          quarantine: 'Mettre en spam (quarantine)',
          reject: 'Refuser (reject)',
        },
        policyNotes: {
          none: 'Le bon point de départ : rien n’est bloqué. Indiquez une adresse de rapport, sinon cette étape ne vous apprendra rien.',
          quarantine:
            'À choisir une fois les rapports lus et tous vos expéditeurs légitimes conformes.',
          reject:
            'La protection complète. Un expéditeur oublié verra ses messages refusés : passez d’abord par les deux étapes précédentes.',
        },
        noMailPolicy:
          'Puisque le domaine n’envoie rien, tout message à son nom est faux : la politique est « reject ».',
        reports: 'Adresse qui reçoit les rapports (facultatif)',
        reportsHint:
          'Un fichier XML par jour et par messagerie : préférez une boîte dédiée ou un service d’analyse. Cette adresse sera visible publiquement dans le DNS.',
        reportsPlaceholder: 'dmarc@exemple.fr',
        advanced: 'Réglages avancés',
        subdomains: 'Politique des sous-domaines',
        same: 'La même',
        test: 'Mode test (t=y) : les messageries qui le gèrent appliquent un cran de moins',
        strict: 'Alignement strict : un sous-domaine ne vaut pas pour le domaine',
        errors: {
          empty: 'Indiquez votre domaine, par exemple exemple.fr.',
          invalid: 'Ce domaine n’est pas valide. Format attendu : exemple.fr.',
          ip: 'Indiquez un nom de domaine, pas une adresse IP.',
          others: (list: string) =>
            `Non reconnu : ${list}. Indiquez une adresse IP, une plage ou un domaine.`,
          reports: (list: string) =>
            `Adresse non valide : ${list}. Format attendu : nom@exemple.fr.`,
        },
      },
      result: {
        title: 'Enregistrements à publier',
        records: { spf: 'SPF', dmarc: 'DMARC' },
        type: 'Type',
        host: 'Nom',
        value: 'Valeur',
        copyHost: 'Copier le nom :',
        copyValue: 'Copier la valeur :',
        copied: 'Copié',
        noSender: 'Choisissez au moins un expéditeur pour écrire le SPF.',
        fixFirst: 'Corrigez d’abord la saisie signalée plus haut.',
        split: 'Version découpée (plus de 255 caractères)',
        splitNote:
          'La plupart des hébergeurs découpent la valeur tout seuls. Si le vôtre la refuse, collez celle-ci.',
        checkIntro:
          'Avant de publier, contrôlez : le nombre de requêtes DNS dépend de vos fournisseurs, et un domaine ne peut avoir qu’un seul SPF.',
        check: 'Contrôler dans le DNS',
        checking: 'Contrôle en cours…',
        errors: {
          unavailable:
            'Aucun résolveur DNS public n’est joignable. Vérifiez votre connexion ou un éventuel bloqueur, puis réessayez.',
          failed: 'Le DNS de ce domaine n’a pas répondu correctement. Réessayez dans un instant.',
        },
        reviewTitle: (domain: string) => `Contrôle pour ${domain}`,
        lookups: (n: number) => `${plural(n, 'requête DNS', 'requêtes DNS')} sur 10 autorisées`,
        cost: (n: number) => plural(n, 'requête', 'requêtes'),
        fix: 'À faire',
        published: 'Actuellement publié :',
        recover: 'Reprendre les expéditeurs manquants',
        nextTitle: 'Et ensuite ?',
        next: 'Publiez chaque enregistrement chez l’hébergeur de votre DNS, en remplaçant l’ancien s’il existe. Activez aussi DKIM chez chaque fournisseur : la clé vient de lui, aucun générateur ne peut la créer à sa place.',
        verify: 'Vérifier le domaine après publication',
      },
      findings: {
        'gen.noDomain': {
          title: 'Domaine introuvable dans le DNS',
          detail: '{domain} n’existe pas, ou pas encore.',
          fix: 'Vérifiez l’orthographe avant de publier quoi que ce soit.',
        },
        'gen.same': { title: 'Déjà publié à l’identique', detail: '', fix: '' },
        'gen.spfNew': {
          title: 'Aucun SPF publié',
          detail: 'Vous pouvez ajouter celui-ci tel quel.',
          fix: '',
        },
        'gen.spfReplace': {
          title: 'Un SPF existe déjà',
          detail: 'Deux SPF sur un même domaine s’annulent (PermError).',
          fix: 'Remplacez l’enregistrement actuel, n’en ajoutez pas un second.',
        },
        'gen.spfSeveral': {
          title: '{count} SPF sont publiés en même temps',
          detail: 'SPF échoue tant qu’il y en a plusieurs.',
          fix: 'Supprimez-les tous, puis publiez uniquement le nouveau.',
        },
        'gen.spfLost': {
          title: 'Des expéditeurs actuels ne sont pas repris',
          detail: 'Présents dans le SPF publié, absents du nouveau : {terms}.',
          fix: 'Gardez ceux qui servent encore ; les autres peuvent disparaître.',
        },
        'gen.dmarcNew': {
          title: 'Aucun DMARC publié à ce nom',
          detail: 'Vous pouvez ajouter celui-ci tel quel.',
          fix: '',
        },
        'gen.dmarcReplace': {
          title: 'Un DMARC existe déjà',
          detail: 'Avec deux enregistrements, DMARC est ignoré.',
          fix: 'Remplacez l’enregistrement actuel, n’en ajoutez pas un second.',
        },
        'gen.dmarcSeveral': {
          title: '{count} DMARC sont publiés en même temps',
          detail: 'DMARC est ignoré tant qu’il y en a plusieurs.',
          fix: 'Supprimez-les tous, puis publiez uniquement le nouveau.',
        },
        'gen.dmarcWeaker': {
          title: 'La nouvelle politique protège moins',
          detail:
            'Le domaine est aujourd’hui en « {before} », le nouvel enregistrement en « {after} ».',
          fix: 'Gardez « {before} », sauf si des messages légitimes sont bloqués.',
        },
      },
      seo: {
        whatTitle: 'Ce que l’outil fait pour vous',
        what: [
          [
            'Un SPF valide',
            'Les bons include pour les messageries courantes, vos adresses IP en tête, un seul « all » à la fin. Une saisie douteuse est signalée, jamais écrite en silence.',
          ],
          [
            'La limite des 10 requêtes',
            'Chaque include en cache d’autres. L’outil les suit dans le DNS réel et indique combien coûte chaque expéditeur.',
          ],
          [
            'La comparaison avec l’existant',
            'Il lit ce que le domaine publie déjà et signale un expéditeur oublié, un doublon ou une politique DMARC affaiblie.',
          ],
          [
            'Un DMARC progressif',
            'Observer, mettre en spam, puis refuser, avec l’adresse de rapport, y compris l’autorisation nécessaire si elle est sur un autre domaine.',
          ],
        ],
        howTitle: 'Comment les enregistrements sont contrôlés',
        how: 'Les enregistrements s’écrivent dans votre navigateur, au fil de vos choix. Le bouton de contrôle interroge ensuite des résolveurs DNS publics (Cloudflare, puis Google en secours) : il parcourt les include l’un après l’autre comme le ferait un serveur de messagerie (RFC 7208), lit le SPF et le DMARC en place, et applique les mêmes règles que le DNS Lookup de ce site. Rien n’est modifié dans votre DNS.',
        faq: [
          [
            'Pourquoi SPF est-il limité à 10 requêtes DNS ?',
            'La norme (RFC 7208) impose ce plafond pour protéger les serveurs qui reçoivent. Les mécanismes include, a, mx, exists, ptr et redirect comptent, include imbriqués compris ; ip4 et ip6 ne comptent pas. Au-delà de 10, le résultat est une erreur permanente (PermError) et SPF ne protège plus rien.',
          ],
          [
            'Puis-je avoir deux enregistrements SPF ?',
            'Non. Deux enregistrements « v=spf1 » sur le même nom rendent SPF invalide. Il faut les fusionner en un seul, ce que fait l’outil quand vous reprenez les expéditeurs manquants.',
          ],
          [
            'Faut-il finir par ~all ou par -all ?',
            'Avec DMARC en place, ~all suffit : les messages qui échouent à SPF et à DKIM suivent la politique DMARC. -all convient à un domaine qui n’envoie rien, ou dont tous les expéditeurs sont connus et qui accepte de perdre des messages transférés.',
          ],
          [
            'Puis-je publier directement p=reject ?',
            'Seulement si le domaine n’envoie aucun e-mail. Sinon, commencez par p=none avec une adresse de rapport pendant quelques semaines, corrigez les expéditeurs qui échouent, passez à quarantine, puis à reject.',
          ],
          [
            'Et DKIM ?',
            'DKIM repose sur une paire de clés que votre fournisseur de messagerie crée et garde. Activez-le dans sa console, publiez l’enregistrement qu’il vous donne, puis vérifiez le tout avec le DNS Lookup.',
          ],
        ],
      },
      related: 'Voir aussi',
      relatedLinks: [
        'spf-trop-de-recherches-dns-limite-10',
        'spf-dkim-dmarc-expliques',
        'delivrabilite-diagnostiquer-mails-spam-rejetes',
      ],
    },
  },
  en: {
    ui: {
      meta: {
        title: 'SPF and DMARC generator with the 10-lookup limit checked',
        description:
          'Create your domain’s SPF and DMARC records: common providers, the 10 DNS lookup limit checked, and a comparison with what is already published.',
        appDescription:
          'Free SPF and DMARC record generator: guided choices, SPF DNS lookup count, comparison with the records already published.',
      },
      name: 'SPF and DMARC generator',
      card: 'Write a domain’s SPF and DMARC records without missing a sender or going over the limit.',
      keywords:
        'spf dmarc generator create record txt dns email mail spam spoofing include 10 lookups limit permerror policy rua',
      h1: 'Generate SPF and DMARC records',
      intro:
        'Say who sends email for your domain: the tool writes the two records to publish, counts SPF’s DNS lookups and compares them with what is already in place.',
      form: {
        senderTitle: 'Who sends email?',
        domain: 'Domain',
        domainHint: 'What follows the @ in your addresses. It is only used for the DNS check.',
        domainPlaceholder: 'example.com',
        noMail: 'This domain never sends email',
        senders: 'Services you use',
        web: 'The website’s server (forms, shop)',
        sendersNote:
          'Amazon SES, Mailchimp, SendGrid and other sending services generally use their own return address: follow their instructions (often DKIM) without adding them here.',
        others: 'Other servers or services (optional)',
        othersHint:
          'An IP address, a range (203.0.113.0/24) or the domain given by the service (spf.example.com). One per line, or separated by commas.',
        all: 'For every other server',
        soft: 'Suspicious (~all)',
        hard: 'Refused (-all)',
        allNote:
          'If in doubt, keep ~all: DMARC then decides. With -all, some servers refuse a message, a forwarded one for example, before looking at its DKIM signature.',
        dmarcTitle: 'What should happen to fraudulent messages?',
        policy: 'DMARC policy',
        policies: {
          none: 'Monitor (none)',
          quarantine: 'Send to spam (quarantine)',
          reject: 'Refuse (reject)',
        },
        policyNotes: {
          none: 'The right starting point: nothing is blocked. Give a report address, otherwise this step will teach you nothing.',
          quarantine:
            'Choose this once you have read the reports and all your legitimate senders comply.',
          reject:
            'Full protection. A forgotten sender will have its messages refused: go through the two previous steps first.',
        },
        noMailPolicy:
          'Since the domain sends nothing, any message in its name is fake: the policy is “reject”.',
        reports: 'Address that receives the reports (optional)',
        reportsHint:
          'One XML file per day and per mail provider: prefer a dedicated mailbox or an analysis service. This address will be publicly visible in the DNS.',
        reportsPlaceholder: 'dmarc@example.com',
        advanced: 'Advanced settings',
        subdomains: 'Policy for subdomains',
        same: 'The same',
        test: 'Test mode (t=y): providers that support it apply one level less',
        strict: 'Strict alignment: a subdomain does not count for the domain',
        errors: {
          empty: 'Enter your domain, for example example.com.',
          invalid: 'This domain is not valid. Expected format: example.com.',
          ip: 'Enter a domain name, not an IP address.',
          others: (list: string) =>
            `Not recognised: ${list}. Enter an IP address, a range or a domain.`,
          reports: (list: string) => `Invalid address: ${list}. Expected format: name@example.com.`,
        },
      },
      result: {
        title: 'Records to publish',
        records: { spf: 'SPF', dmarc: 'DMARC' },
        type: 'Type',
        host: 'Name',
        value: 'Value',
        copyHost: 'Copy the name:',
        copyValue: 'Copy the value:',
        copied: 'Copied',
        noSender: 'Choose at least one sender to write the SPF record.',
        fixFirst: 'First correct the entry flagged above.',
        split: 'Split version (over 255 characters)',
        splitNote:
          'Most hosts split the value on their own. If yours refuses it, paste this one instead.',
        checkIntro:
          'Check before publishing: the number of DNS lookups depends on your providers, and a domain can only have one SPF record.',
        check: 'Check in the DNS',
        checking: 'Checking…',
        errors: {
          unavailable:
            'No public DNS resolver can be reached. Check your connection or any blocker, then try again.',
          failed: 'This domain’s DNS did not answer properly. Try again in a moment.',
        },
        reviewTitle: (domain: string) => `Check for ${domain}`,
        lookups: (n: number) => `${plural(n, 'DNS lookup', 'DNS lookups')} out of 10 allowed`,
        cost: (n: number) => `${n} ${n === 1 ? 'lookup' : 'lookups'}`,
        fix: 'To do',
        published: 'Currently published:',
        recover: 'Bring back the missing senders',
        nextTitle: 'What next?',
        next: 'Publish each record at your DNS host, replacing the old one if there is one. Turn on DKIM with every provider too: the key comes from them, no generator can create it in their place.',
        verify: 'Check the domain after publishing',
      },
      findings: {
        'gen.noDomain': {
          title: 'Domain not found in the DNS',
          detail: '{domain} does not exist, or not yet.',
          fix: 'Check the spelling before publishing anything.',
        },
        'gen.same': { title: 'Already published, identical', detail: '', fix: '' },
        'gen.spfNew': {
          title: 'No SPF record published',
          detail: 'You can add this one as it is.',
          fix: '',
        },
        'gen.spfReplace': {
          title: 'An SPF record already exists',
          detail: 'Two SPF records on the same domain cancel each other out (PermError).',
          fix: 'Replace the current record, do not add a second one.',
        },
        'gen.spfSeveral': {
          title: '{count} SPF records are published at once',
          detail: 'SPF fails for as long as there are several.',
          fix: 'Delete them all, then publish only the new one.',
        },
        'gen.spfLost': {
          title: 'Some current senders are missing',
          detail: 'In the published SPF but not in the new one: {terms}.',
          fix: 'Keep those still in use; the others can go.',
        },
        'gen.dmarcNew': {
          title: 'No DMARC record published at this name',
          detail: 'You can add this one as it is.',
          fix: '',
        },
        'gen.dmarcReplace': {
          title: 'A DMARC record already exists',
          detail: 'With two records, DMARC is ignored.',
          fix: 'Replace the current record, do not add a second one.',
        },
        'gen.dmarcSeveral': {
          title: '{count} DMARC records are published at once',
          detail: 'DMARC is ignored for as long as there are several.',
          fix: 'Delete them all, then publish only the new one.',
        },
        'gen.dmarcWeaker': {
          title: 'The new policy protects less',
          detail: 'The domain is currently on “{before}”, the new record on “{after}”.',
          fix: 'Keep “{before}”, unless legitimate messages are being blocked.',
        },
      },
      seo: {
        whatTitle: 'What the tool does for you',
        what: [
          [
            'A valid SPF record',
            'The right includes for common mail providers, your IP addresses first, a single “all” at the end. A doubtful entry is flagged, never written silently.',
          ],
          [
            'The 10-lookup limit',
            'Every include hides others. The tool follows them in the real DNS and shows how much each sender costs.',
          ],
          [
            'A comparison with what exists',
            'It reads what the domain already publishes and flags a forgotten sender, a duplicate or a weakened DMARC policy.',
          ],
          [
            'A gradual DMARC',
            'Monitor, send to spam, then refuse, with the report address, including the authorisation needed when it is on another domain.',
          ],
        ],
        howTitle: 'How the records are checked',
        how: 'The records are written in your browser as you choose. The check button then queries public DNS resolvers (Cloudflare, with Google as a backup): it goes through the includes one by one as a mail server would (RFC 7208), reads the SPF and DMARC in place, and applies the same rules as this site’s DNS Lookup. Nothing is changed in your DNS.',
        faq: [
          [
            'Why is SPF limited to 10 DNS lookups?',
            'The standard (RFC 7208) sets this cap to protect receiving servers. The include, a, mx, exists, ptr and redirect mechanisms count, nested includes too; ip4 and ip6 do not. Beyond 10, the result is a permanent error (PermError) and SPF no longer protects anything.',
          ],
          [
            'Can I have two SPF records?',
            'No. Two “v=spf1” records on the same name make SPF invalid. They must be merged into one, which is what the tool does when you bring back the missing senders.',
          ],
          [
            'Should it end with ~all or -all?',
            'With DMARC in place, ~all is enough: messages that fail both SPF and DKIM follow the DMARC policy. -all suits a domain that sends nothing, or whose senders are all known and which accepts losing some forwarded messages.',
          ],
          [
            'Can I publish p=reject straight away?',
            'Only if the domain sends no email. Otherwise start with p=none and a report address for a few weeks, fix the senders that fail, move to quarantine, then to reject.',
          ],
          [
            'What about DKIM?',
            'DKIM relies on a key pair that your mail provider creates and keeps. Turn it on in their console, publish the record they give you, then check everything with the DNS Lookup.',
          ],
        ],
      },
      related: 'See also',
      relatedLinks: [
        'spf-too-many-dns-lookups-limit-10',
        'spf-dkim-dmarc-explained',
        'email-deliverability-troubleshooting-spam-bounces',
      ],
    },
  },
};
