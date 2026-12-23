// Textes du vérificateur de listes noires (FR/EN). Les deux langues ont exactement les mêmes clés (vérifié par les tests unitaires).
export const BLOCKLIST = {
  fr: {
    ui: {
      meta: {
        title: 'Liste noire e-mail : vérifier une IP ou un domaine | Guillaume Richard',
        description:
          'Votre adresse IP ou votre domaine est-il sur une liste noire (DNSBL) ? 13 listes interrogées en direct, avec le motif et la page de retrait. Gratuit.',
        appDescription:
          'Outil gratuit qui cherche une adresse IP ou un domaine dans les listes noires de messagerie (DNSBL), avec le motif et la page de retrait.',
      },
      name: 'Vérificateur de listes noires',
      card: 'Votre serveur ou votre domaine est-il sur une liste noire antispam ? Motif et page de retrait.',
      keywords:
        'liste noire blacklist blocklist dnsbl rbl ip domaine spam spamhaus spamcop barracuda delistage retrait reputation blacklistee rejet 550 5.7.1',
      h1: 'Vérificateur de listes noires',
      intro:
        'Vos e-mails sont refusés ou finissent en spam ? Regardez si votre adresse IP ou votre domaine est sur une liste noire.',
      form: {
        query: 'Adresse IP ou domaine',
        placeholder: '93.184.216.34 ou exemple.fr',
        hint: 'Le plus utile : l’adresse IP du serveur qui envoie vos e-mails. Avec un domaine, l’outil la cherche dans SPF et MX.',
        submit: 'Vérifier',
        running: 'Interrogation des listes…',
        example: 'Essayer avec',
        exampleTest: 'adresse de test, toujours listée',
      },
      errors: {
        empty: 'Indiquez une adresse IP ou un domaine.',
        invalid:
          'Ce n’est ni une adresse IP ni un domaine valide (ex. 93.184.216.34 ou exemple.fr).',
        private:
          'Cette adresse est privée ou réservée : elle n’envoie pas d’e-mails sur Internet. Indiquez l’adresse publique du serveur.',
        range: 'Indiquez une seule adresse, pas une plage.',
        missing: 'Ce domaine n’existe pas dans le DNS. Vérifiez l’orthographe.',
        network:
          'Aucun résolveur DNS public ne répond : impossible de conclure. Vérifiez votre connexion ou un bloqueur, puis réessayez.',
      },
      results: {
        title: 'Listes noires\u00a0:',
        verdict: {
          pending: (done: number, total: number) => `Interrogation des listes : ${done}/${total}`,
          clean: (lists: number) =>
            lists > 1
              ? `Aucune inscription trouvée sur les ${lists} listes qui ont répondu.`
              : 'Aucune inscription trouvée sur la seule liste qui a répondu.',
          listed: (n: number) =>
            n > 1 ? `${n} inscriptions trouvées.` : 'Une inscription trouvée.',
          unknown: 'Aucune liste n’a répondu : impossible de conclure.',
        },
        advice: {
          test: 'C’est normal : cette adresse sert aux tests, chaque liste la déclare toujours listée. Voici à quoi ressemble une inscription.',
          listed:
            'Une seule liste suffit rarement à bloquer vos e-mails. Regardez laquelle est citée dans le message de rejet, corrigez la cause (compte piraté, serveur mal configuré), puis demandez le retrait.',
          clean:
            'Si vos e-mails sont quand même refusés, vérifiez les listes ci-dessous, puis SPF, DKIM et DMARC.',
        },
        source: {
          input: '',
          domain: 'Le domaine lui-même',
          spf: 'Adresse d’envoi autorisée par SPF',
          mx: (host: string) => `Serveur de réception ${host}`,
        },
        listed: (name: string) => `Inscription chez ${name}`,
        reason: 'Motif :',
        noReason: 'Aucun motif publié.',
        page: (name: string) => `Consulter ou demander le retrait chez ${name}`,
        newTab: '(nouvel onglet)',
        absent: 'Aucune inscription sur :',
        neutral: (lists: string) =>
          `${lists} ne connaît pas de serveur d’envoi à cette adresse (accès Internet résidentiel ou adresse sans envoi). Ce n’est pas un signe d’abus.`,
        silent: 'Sans réponse, donc sans conclusion :',
        pending: (done: number, total: number) => `${done}/${total} listes`,
        skipped: (n: number) =>
          n > 1
            ? `${n} autres adresses n’ont pas été vérifiées : saisissez-les une par une.`
            : 'Une autre adresse n’a pas été vérifiée : saisissez-la à part.',
        indirect:
          'Le SPF de ce domaine passe par des services ou des plages d’adresses : l’adresse qui envoie vraiment peut être différente. Elle se lit dans les en-têtes d’un message reçu.',
        headers: 'Analyser des en-têtes',
        manualTitle: 'À vérifier aussi à la main',
        manual:
          'Ces listes importantes refusent les résolveurs publics ou demandent une inscription. Cet outil ne les interroge pas : ouvrez leur page.',
        recheck: 'Revérifier',
        copyLink: 'Copier le lien',
        copied: 'Lien copié',
      },
      privacy:
        'Rien ne passe par ce site : votre navigateur interroge les résolveurs Cloudflare et Google, qui transmettent la question aux listes.',
      seo: {
        whatTitle: 'Ce que l’outil vérifie',
        what: [
          [
            'L’adresse IP',
            'Onze listes d’adresses, dont SpamCop, Mailspike, PSBL et UCEPROTECT. Sept d’entre elles acceptent aussi IPv6.',
          ],
          [
            'Le domaine',
            'Deux listes de domaines, puis les adresses trouvées dans le SPF et les serveurs MX.',
          ],
          [
            'La fiabilité des réponses',
            'Chaque liste doit d’abord reconnaître son entrée de test. Sinon elle est « sans réponse », jamais « rien trouvé ».',
          ],
          [
            'La marche à suivre',
            'Pour chaque inscription : le motif publié et la page de l’opérateur pour demander le retrait.',
          ],
        ],
        howTitle: 'Comment fonctionne une liste noire',
        how: 'Une liste noire de messagerie (DNSBL) se consulte par le DNS : le serveur qui reçoit un e-mail inverse l’adresse IP de l’expéditeur, ajoute le nom de la liste et pose la question. Une réponse en 127.0.0.x veut dire « listée », un nom inexistant veut dire « pas listée » (RFC 5782). Votre navigateur fait la même chose par les résolveurs publics de Cloudflare, puis de Google en secours.',
        faq: [
          [
            'Pourquoi Spamhaus n’est-il pas interrogé ?',
            'Spamhaus bloque les requêtes qui viennent de résolveurs publics et renvoie un code d’erreur (127.255.255.254), parfois lu à tort comme une inscription. Seule sa page de vérification donne une réponse fiable, d’où le lien dans les résultats. Barracuda, SURBL et URIBL sont dans une situation proche.',
          ],
          [
            'Comment sortir d’une liste noire ?',
            'Corrigez d’abord la cause : compte piraté qui envoie du spam, serveur ouvert à tous, formulaire détourné. Demandez ensuite le retrait sur la page de la liste. Beaucoup d’inscriptions s’effacent aussi seules quand les envois suspects cessent.',
          ],
          [
            'Faut-il payer pour être retiré ?',
            'Non. Certaines listes vendent un retrait accéléré, mais une inscription dont la cause est corrigée finit par expirer. Méfiez-vous des sociétés qui promettent un retrait contre paiement.',
          ],
          [
            'Mon adresse IP est partagée, que faire ?',
            'Avec Google Workspace, Microsoft 365 ou un hébergement mutualisé, l’adresse appartient au fournisseur : c’est à lui de demander le retrait. Signalez-lui le message de rejet complet.',
          ],
          [
            'L’adresse IP de ma box est listée, est-ce grave ?',
            'En général non. Vos e-mails partent du serveur de votre messagerie, pas de votre box. Cela compte seulement si vous hébergez votre propre serveur d’envoi, ou si un appareil infecté envoie du spam depuis votre réseau.',
          ],
        ],
      },
      related: 'Voir aussi',
      relatedLinks: [
        'sortir-liste-noire-ip-domaine-dnsbl',
        'delivrabilite-diagnostiquer-mails-spam-rejetes',
        'spf-dkim-dmarc-expliques',
      ],
    },
  },
  en: {
    ui: {
      meta: {
        title: 'Email blocklist check for an IP or domain | Guillaume Richard',
        description:
          'Is your IP address or domain on an email blocklist (DNSBL)? 13 lists queried live, with the reason and the removal page. Free, no sign-up.',
        appDescription:
          'Free tool that looks up an IP address or domain in email blocklists (DNSBL), with the reason and the removal page.',
      },
      name: 'Blocklist checker',
      card: 'Is your server or domain on an anti-spam blocklist? Reason and removal page.',
      keywords:
        'blocklist blacklist dnsbl rbl ip domain spam spamhaus spamcop barracuda delist removal reputation blacklisted bounce 550 5.7.1',
      h1: 'Blocklist checker',
      intro:
        'Are your emails refused or landing in spam? See whether your IP address or domain is on a blocklist.',
      form: {
        query: 'IP address or domain',
        placeholder: '93.184.216.34 or example.com',
        hint: 'Most useful: the IP address of the server that sends your email. With a domain, the tool looks for it in SPF and MX.',
        submit: 'Check',
        running: 'Querying the lists…',
        example: 'Try with',
        exampleTest: 'test address, always listed',
      },
      errors: {
        empty: 'Enter an IP address or a domain.',
        invalid:
          'This is neither a valid IP address nor a domain (e.g. 93.184.216.34 or example.com).',
        private:
          'This address is private or reserved: it does not send email on the Internet. Enter the server’s public address.',
        range: 'Enter a single address, not a range.',
        missing: 'This domain does not exist in the DNS. Check the spelling.',
        network:
          'No public DNS resolver is answering: no conclusion possible. Check your connection or a blocker, then try again.',
      },
      results: {
        title: 'Blocklists:',
        verdict: {
          pending: (done: number, total: number) => `Querying the lists: ${done}/${total}`,
          clean: (lists: number) =>
            lists > 1
              ? `No listing found on the ${lists} lists that answered.`
              : 'No listing found on the only list that answered.',
          listed: (n: number) => (n > 1 ? `${n} listings found.` : 'One listing found.'),
          unknown: 'No list answered: no conclusion possible.',
        },
        advice: {
          test: 'This is expected: this address is for testing, every list always reports it as listed. This is what a listing looks like.',
          listed:
            'A single list is rarely enough to block your email. See which one the bounce message names, fix the cause (hacked account, misconfigured server), then ask for removal.',
          clean: 'If your email is still refused, check the lists below, then SPF, DKIM and DMARC.',
        },
        source: {
          input: '',
          domain: 'The domain itself',
          spf: 'Sending address allowed by SPF',
          mx: (host: string) => `Receiving server ${host}`,
        },
        listed: (name: string) => `Listed on ${name}`,
        reason: 'Reason:',
        noReason: 'No reason published.',
        page: (name: string) => `View or request removal at ${name}`,
        newTab: '(new tab)',
        absent: 'Not listed on:',
        neutral: (lists: string) =>
          `${lists} knows of no sending server at this address (home connection, or an address that does not send). This is not a sign of abuse.`,
        silent: 'No answer, so no conclusion:',
        pending: (done: number, total: number) => `${done}/${total} lists`,
        skipped: (n: number) =>
          n > 1
            ? `${n} other addresses were not checked: enter them one at a time.`
            : 'One other address was not checked: enter it separately.',
        indirect:
          'This domain’s SPF relies on services or address ranges: the address that really sends may be different. You can read it in the headers of a received message.',
        headers: 'Analyze headers',
        manualTitle: 'Also check by hand',
        manual:
          'These major lists refuse public resolvers or require registration. This tool does not query them: open their page.',
        recheck: 'Check again',
        copyLink: 'Copy link',
        copied: 'Link copied',
      },
      privacy:
        'Nothing goes through this site: your browser queries the Cloudflare and Google resolvers, which pass the question on to the lists.',
      seo: {
        whatTitle: 'What the tool checks',
        what: [
          [
            'The IP address',
            'Eleven address lists, including SpamCop, Mailspike, PSBL and UCEPROTECT. Seven of them also accept IPv6.',
          ],
          [
            'The domain',
            'Two domain lists, then the addresses found in the SPF record and the MX servers.',
          ],
          [
            'Whether answers can be trusted',
            'Each list must first recognize its own test entry. Otherwise it is reported as “no answer”, never as “not listed”.',
          ],
          [
            'What to do next',
            'For each listing: the published reason and the operator’s page to request removal.',
          ],
        ],
        howTitle: 'How a blocklist works',
        how: 'An email blocklist (DNSBL) is queried through the DNS: the server receiving an email reverses the sender’s IP address, appends the name of the list and asks the question. An answer in 127.0.0.x means “listed”, a non-existent name means “not listed” (RFC 5782). Your browser does the same through the public resolvers of Cloudflare, then Google as a fallback.',
        faq: [
          [
            'Why is Spamhaus not queried?',
            'Spamhaus blocks queries coming from public resolvers and returns an error code (127.255.255.254), sometimes misread as a listing. Only its own lookup page gives a reliable answer, hence the link in the results. Barracuda, SURBL and URIBL are in a similar situation.',
          ],
          [
            'How do I get off a blocklist?',
            'Fix the cause first: a hacked account sending spam, a server open to everyone, an abused form. Then request removal on the list’s page. Many listings also expire by themselves once the suspicious sending stops.',
          ],
          [
            'Should I pay to be removed?',
            'No. Some lists sell faster removal, but a listing whose cause is fixed eventually expires. Be wary of companies promising removal for a fee.',
          ],
          [
            'My IP address is shared, what can I do?',
            'With Google Workspace, Microsoft 365 or shared hosting, the address belongs to the provider: it is up to them to request removal. Send them the full bounce message.',
          ],
          [
            'My home router’s IP address is listed, is it serious?',
            'Usually not. Your email leaves from your mail provider’s server, not from your router. It only matters if you host your own sending server, or if an infected device sends spam from your network.',
          ],
        ],
      },
      related: 'See also',
      relatedLinks: [
        'remove-ip-domain-from-email-blocklist',
        'email-deliverability-troubleshooting-spam-bounces',
        'spf-dkim-dmarc-explained',
      ],
    },
  },
};
