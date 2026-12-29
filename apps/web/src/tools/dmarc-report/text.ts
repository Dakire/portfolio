// Textes de l'analyseur de rapports DMARC (FR/EN) : interface et un message par code de constat (tools-core/mail/dmarc-report).
import type { Finding } from '@grichard/tools-core/dns/findings';
import type { Lang } from '../../lib/i18n';
import { frSpaces } from '../../lib/typo';
import { fill, m, type Message } from '../dns/text';

export function describeReportFinding(
  lang: Lang,
  { code, params }: Pick<Finding, 'code' | 'params'>,
): Message {
  const entry = (DMARC_REPORT[lang].messages as Record<string, Message>)[code];
  if (!entry) return { title: code, detail: '', fix: '' };
  const write = (text: string) => {
    const filled = fill(text, params);
    return lang === 'fr' ? frSpaces(filled) : filled;
  };
  return { title: write(entry.title), detail: write(entry.detail), fix: write(entry.fix) };
}

const fr = {
  ui: {
    meta: {
      title: 'Analyseur de rapport DMARC (ZIP, GZ, XML) | Guillaume Richard',
      description:
        'Déposez un rapport DMARC en ZIP, GZ ou XML : messages conformes ou en échec, expéditeurs, causes et corrections à faire. Gratuit, rien n’est envoyé.',
      appDescription:
        'Outil gratuit pour lire un rapport DMARC agrégé (ZIP, GZ ou XML) et en tirer les corrections à faire, sans envoi de données.',
    },
    name: 'Analyseur de rapport DMARC',
    card: 'Un rapport DMARC (ZIP, GZ ou XML) traduit en clair : qui envoie, ce qui échoue, quoi corriger.',
    keywords:
      'dmarc rapport report rua agrege aggregate xml zip gz gzip analyser lire analyseur spf dkim alignement usurpation spoofing quarantine reject messagerie email',
    h1: 'Analyseur de rapport DMARC',
    intro:
      'Déposez le fichier ZIP reçu de Google, Microsoft, Yahoo ou d’un autre destinataire : l’outil dit qui envoie des e-mails avec votre domaine, lesquels échouent, pourquoi, et quoi corriger.',
    form: {
      label: 'Rapports à analyser',
      drop: 'Déposez vos rapports .zip, .gz ou .xml ici ou',
      choose: 'choisissez des fichiers',
      change: 'Changer de fichiers',
      hint: 'Un ou plusieurs fichiers à la fois, tels que reçus par e-mail. Un ZIP qui contient plusieurs rapports est accepté. 50 Mo au plus.',
      files: (n: number) => `${n} fichiers`,
      example: 'Voir un exemple',
    },
    problems: {
      failed: 'L’analyse n’a pas abouti. Rechargez la page, ou essayez avec moins de fichiers.',
      tooBig: 'Trop volumineux : 50 Mo au plus, 300 Mo une fois décompressé.',
      empty: 'Cette archive ne contient aucun rapport.',
      corrupt: 'Fichier abîmé ou incomplet. Téléchargez-le à nouveau depuis l’e-mail.',
      encrypted: 'Archive protégée par mot de passe. Extrayez-la d’abord.',
      unsupported: 'Format de compression non pris en charge. Extrayez d’abord l’archive.',
      notDmarc: 'Ce fichier n’est pas un rapport DMARC agrégé (XML).',
    },
    result: {
      running: 'Lecture des rapports…',
      announce: (domain: string, total: string, rate: string) =>
        `Analyse terminée pour ${domain} : ${total} messages, ${rate} conformes.`,
      title: (domain: string) => `Bilan de ${domain}`,
      domain: 'Domaine',
      messages: (n: number, shown: string) => `${shown} message${n > 1 ? 's' : ''}`,
      verdict: {
        none: 'Ce rapport ne contient aucun message.',
        ok: 'Tous les messages passent DMARC.',
        fail: (failed: string, total: string, n: number) =>
          n > 1
            ? `${failed} messages sur ${total} échouent à DMARC.`
            : `1 message sur ${total} échoue à DMARC.`,
      },
      stats: {
        total: 'Messages',
        pass: 'Conformes à DMARC',
        fail: 'En échec',
        blocked: 'Mis en spam ou refusés',
      },
      period: 'Période (UTC)',
      range: (from: string, to: string) => `du ${from} au ${to}`,
      policy: 'Politique publiée',
      subPolicy: 'Pour les sous-domaines',
      policies: {
        none: 'surveiller, ne rien bloquer',
        quarantine: 'mettre en spam',
        reject: 'refuser',
      },
      dkimRate: 'DKIM à votre domaine',
      spfRate: 'SPF à votre domaine',
      duplicates: (n: number) =>
        n > 1
          ? `${n} rapports présents en double ont été comptés une seule fois.`
          : '1 rapport présent en double a été compté une seule fois.',
      otherProblems: (n: number) =>
        n > 1 ? `${n} autres fichiers n’ont pas été lus.` : '1 autre fichier n’a pas été lu.',
      sections: {
        advice: 'Ce qu’il faut retenir',
        failing: 'Expéditeurs en échec',
        passing: 'Expéditeurs conformes',
        reporters: 'Qui a envoyé ces rapports',
      },
      status: { error: 'Erreur', warn: 'Avertissement', info: 'Information', ok: 'Conforme' },
      fix: 'Que faire',
      cols: {
        ip: 'Adresse IP',
        failed: 'En échec',
        messages: 'Messages',
        cause: 'Cause principale',
        auth: 'Authentifié par',
        handled: 'Sort des messages',
        org: 'Destinataire',
        reports: 'Rapports',
        rate: 'Conformes',
      },
      outOf: (n: string, total: string) => `${n} sur ${total}`,
      nobody: 'aucun domaine',
      causes: {
        broken: 'Signature DKIM de votre domaine invalide',
        misaligned: 'Authentifié avec un autre domaine que le vôtre',
        unauthenticated: 'Aucune authentification : inconnu ou usurpation',
        forwarded: 'Transfert ou liste de diffusion',
      },
      handled: {
        none: (n: string) => `${n} sans blocage`,
        quarantine: (n: string) => `${n} en spam`,
        reject: (n: string) => `${n} refusés`,
      },
      more: (shown: number, n: number) =>
        `${shown} premières lignes sur ${n}. L’export CSV contient tout.`,
      csv: 'Télécharger le détail en CSV',
      csvName: 'rapport-dmarc',
    },
    csv: {
      domain: 'Domaine',
      org: 'Destinataire',
      begin: 'Début (UTC)',
      end: 'Fin (UTC)',
      ip: 'Adresse IP',
      count: 'Messages',
      result: 'DMARC',
      dkimAligned: 'DKIM aligné',
      spfAligned: 'SPF aligné',
      disposition: 'Traitement',
      headerFrom: 'Domaine expéditeur',
      dkim: 'Résultats DKIM',
      spf: 'Résultats SPF',
      reasons: 'Motifs',
    },
    privacy: 'Vos rapports restent sur votre ordinateur : ils ne sont jamais envoyés.',
    seo: {
      whatTitle: 'Ce que montre l’analyse',
      what: [
        [
          'La part de messages conformes',
          'Un message passe DMARC si SPF ou DKIM réussit avec votre propre domaine. Un seul des deux suffit.',
        ],
        [
          'Les expéditeurs, un par adresse IP',
          'Votre messagerie, vos services d’envoi, et les inconnus qui se servent de votre nom. Ceux qui échouent sont en tête.',
        ],
        [
          'La cause de chaque échec',
          'Service mal configuré, signature abîmée, transfert ou absence d’authentification : la correction n’est pas la même.',
        ],
        [
          'La prochaine étape',
          'Rester en surveillance, passer à quarantine ou à reject, selon la politique publiée et les échecs constatés.',
        ],
      ],
      howTitle: 'Comment l’utiliser',
      how: 'Les rapports arrivent en pièce jointe à l’adresse indiquée après « rua= » dans votre enregistrement DMARC. Enregistrez les pièces jointes et déposez-les toutes ensemble, sans les extraire. Un rapport couvre en général une journée chez un seul destinataire : deux à quatre semaines de rapports donnent une image fiable.',
      faq: [
        [
          'Des adresses inconnues échouent : suis-je piraté ?',
          'Pas forcément. N’importe qui peut écrire votre domaine dans le champ « De » sans accéder à vos comptes. C’est ce que DMARC sert à bloquer, une fois la politique à quarantine ou reject.',
        ],
        [
          'SPF est à « pass » dans le XML, pourquoi le message échoue-t-il ?',
          'SPF a réussi pour un autre domaine, souvent celui du service d’envoi. DMARC demande que ce domaine soit le vôtre. Configurez une signature DKIM à votre domaine chez ce service.',
        ],
        [
          'Un rapport contient-il le texte des e-mails ?',
          'Non. Un rapport agrégé ne contient que des adresses IP, des nombres de messages et des résultats, sans destinataire, objet ni contenu.',
        ],
        [
          'Je ne reçois aucun rapport, pourquoi ?',
          'Vérifiez que l’enregistrement DMARC contient « rua=mailto: » suivi de votre adresse. Si elle est sur un autre domaine, celui-ci doit publier une autorisation dans son DNS.',
        ],
      ],
    },
    related: 'Voir aussi',
    relatedLinks: [
      'spf-dkim-dmarc-expliques',
      'delivrabilite-diagnostiquer-mails-spam-rejetes',
      'lire-en-tetes-email-received-spf-dkim-dmarc',
    ],
  },
  messages: {
    blocked: m(
      'Des messages peut-être légitimes ont été bloqués ({n})',
      'Ils ont été mis en spam ou refusés alors qu’ils sont authentifiés par un service d’envoi, ou signés au nom de votre domaine.',
      'Repérez-les dans « Expéditeurs en échec ». Si un service est à vous, corrigez-le en priorité, ou repassez à p=none le temps de le faire.',
    ),
    misaligned: m(
      'Un service envoie sans être relié à votre domaine ({n} messages)',
      'Ces messages sont authentifiés, mais pas avec votre domaine : {names}. DMARC les compte donc en échec.',
      'Si vous utilisez ce service, activez-y la signature DKIM avec votre domaine (souvent appelée « authentification du domaine »). Sinon, quelqu’un se sert de votre nom.',
    ),
    broken: m(
      'Signature DKIM de votre domaine invalide ({n} messages)',
      'Le message porte votre signature, mais elle ne se vérifie pas : il a été modifié en route (transfert, liste de diffusion, passerelle), ou la clé publiée dans le DNS n’est pas la bonne.',
      'Si tous les messages d’une même adresse échouent, vérifiez la clé DKIM publiée. Quelques cas isolés viennent en général de transferts.',
    ),
    unauthenticated: m(
      'Messages sans aucune authentification ({n})',
      'Rien ne prouve qu’ils viennent de vous, et votre politique p=none les laisse passer.',
      'Cherchez si une de ces adresses est à vous (serveur, copieur, site web, application). Si aucune ne l’est, c’est de l’usurpation : une politique plus stricte la bloquera.',
    ),
    unauthenticatedEnforced: m(
      'Messages sans aucune authentification ({n})',
      'Rien ne prouve qu’ils viennent de vous. Votre politique p={p} demande de les bloquer : c’est son rôle face à l’usurpation.',
    ),
    forwarded: m(
      'Transferts et listes de diffusion ({n} messages)',
      'Le destinataire a reconnu un transfert, ce qui casse souvent SPF et DKIM. Il n’y a en général rien à corriger.',
    ),
    noDkim: m(
      'Aucun message signé DKIM avec votre domaine',
      'Seul SPF vous fait passer DMARC. Or SPF échoue dès qu’un message est transféré.',
      'Activez la signature DKIM à votre domaine dans votre messagerie et vos services d’envoi.',
    ),
    noSpf: m(
      'SPF ne réussit jamais avec votre domaine',
      'DKIM suffit pour passer DMARC. Avec SPF en plus, un message garde une chance si sa signature est abîmée.',
    ),
    subdomainsOpen: m(
      'Sous-domaines non protégés',
      'Votre domaine est en p={p}, mais sp=none laisse passer les messages qui usurpent un sous-domaine.',
      'Retirez sp=none si aucun sous-domaine n’envoie d’e-mail mal authentifié : ils suivront la politique du domaine.',
    ),
    partial: m(
      'Politique appliquée en partie',
      'L’enregistrement contient {tag} : les destinataires n’appliquent pas pleinement la politique.',
    ),
    readyQuarantine: m(
      'Votre domaine n’est pas encore protégé',
      'p=none observe sans bloquer. Dans ces rapports, presque aucun envoi identifiable n’échoue.',
      'Si deux à quatre semaines de rapports donnent le même résultat, passez à p=quarantine.',
    ),
    stayNone: m(
      'Gardez p=none pour l’instant',
      'Des messages peut-être légitimes échouent encore : une politique plus stricte les bloquerait.',
    ),
    readyReject: m(
      'Vous pouvez viser p=reject',
      'Les messages suspects vont en spam, et presque aucun envoi identifiable n’échoue. Si cela se confirme sur quelques semaines, p=reject les fera refuser.',
    ),
    stayQuarantine: m(
      'Gardez p=quarantine pour l’instant',
      'Des messages peut-être légitimes échouent encore : avec p=reject, ils seraient refusés.',
    ),
    policyReject: m('Politique la plus stricte en place (p=reject)'),
    allPass: m('Aucun échec dans ces rapports'),
  },
};

const en: typeof fr = {
  ui: {
    meta: {
      title: 'DMARC Report Analyzer (ZIP, GZ, XML) | Guillaume Richard',
      description:
        'Drop a DMARC report as ZIP, GZ or XML: passing and failing messages, senders, causes and what to fix. Free, nothing is uploaded.',
      appDescription:
        'Free tool to read an aggregate DMARC report (ZIP, GZ or XML) and see what to fix, with no data upload.',
    },
    name: 'DMARC report analyzer',
    card: 'A DMARC report (ZIP, GZ or XML) in plain words: who sends, what fails, what to fix.',
    keywords:
      'dmarc report rua aggregate xml zip gz gzip analyze read viewer parser spf dkim alignment spoofing quarantine reject email',
    h1: 'DMARC report analyzer',
    intro:
      'Drop the ZIP file you received from Google, Microsoft, Yahoo or another receiver: the tool tells you who sends email with your domain, which messages fail, why, and what to fix.',
    form: {
      label: 'Reports to analyze',
      drop: 'Drop your .zip, .gz or .xml reports here or',
      choose: 'choose files',
      change: 'Change files',
      hint: 'One or more files at once, as received by email. A ZIP that holds several reports is fine. Up to 50 MB.',
      files: (n) => `${n} files`,
      example: 'See an example',
    },
    problems: {
      failed: 'The analysis did not complete. Reload the page, or try with fewer files.',
      tooBig: 'Too large: up to 50 MB, 300 MB once decompressed.',
      empty: 'This archive contains no report.',
      corrupt: 'Damaged or incomplete file. Download it again from the email.',
      encrypted: 'Password-protected archive. Extract it first.',
      unsupported: 'Unsupported compression format. Extract the archive first.',
      notDmarc: 'This file is not an aggregate DMARC report (XML).',
    },
    result: {
      running: 'Reading the reports…',
      announce: (domain, total, rate) =>
        `Analysis complete for ${domain}: ${total} messages, ${rate} passing.`,
      title: (domain) => `Summary for ${domain}`,
      domain: 'Domain',
      messages: (n, shown) => `${shown} message${n > 1 ? 's' : ''}`,
      verdict: {
        none: 'This report contains no message.',
        ok: 'Every message passes DMARC.',
        fail: (failed, total, n) =>
          `${failed} of ${total} messages ${n > 1 ? 'fail' : 'fails'} DMARC.`,
      },
      stats: {
        total: 'Messages',
        pass: 'Pass DMARC',
        fail: 'Fail',
        blocked: 'Sent to spam or rejected',
      },
      period: 'Period (UTC)',
      range: (from, to) => `${from} to ${to}`,
      policy: 'Published policy',
      subPolicy: 'For subdomains',
      policies: {
        none: 'monitor, block nothing',
        quarantine: 'send to spam',
        reject: 'reject',
      },
      dkimRate: 'DKIM with your domain',
      spfRate: 'SPF with your domain',
      duplicates: (n) =>
        n > 1
          ? `${n} duplicate reports were counted only once.`
          : '1 duplicate report was counted only once.',
      otherProblems: (n) =>
        n > 1 ? `${n} other files were not read.` : '1 other file was not read.',
      sections: {
        advice: 'What to take away',
        failing: 'Failing senders',
        passing: 'Passing senders',
        reporters: 'Who sent these reports',
      },
      status: { error: 'Error', warn: 'Warning', info: 'Information', ok: 'Pass' },
      fix: 'What to do',
      cols: {
        ip: 'IP address',
        failed: 'Failing',
        messages: 'Messages',
        cause: 'Main cause',
        auth: 'Authenticated by',
        handled: 'What happened to them',
        org: 'Receiver',
        reports: 'Reports',
        rate: 'Pass',
      },
      outOf: (n, total) => `${n} of ${total}`,
      nobody: 'no domain',
      causes: {
        broken: 'Invalid DKIM signature from your domain',
        misaligned: 'Authenticated with a domain other than yours',
        unauthenticated: 'No authentication: unknown or spoofing',
        forwarded: 'Forwarding or mailing list',
      },
      handled: {
        none: (n) => `${n} not blocked`,
        quarantine: (n) => `${n} to spam`,
        reject: (n) => `${n} rejected`,
      },
      more: (shown, n) => `First ${shown} rows out of ${n}. The CSV export has them all.`,
      csv: 'Download the details as CSV',
      csvName: 'dmarc-report',
    },
    csv: {
      domain: 'Domain',
      org: 'Receiver',
      begin: 'Start (UTC)',
      end: 'End (UTC)',
      ip: 'IP address',
      count: 'Messages',
      result: 'DMARC',
      dkimAligned: 'DKIM aligned',
      spfAligned: 'SPF aligned',
      disposition: 'Disposition',
      headerFrom: 'From domain',
      dkim: 'DKIM results',
      spf: 'SPF results',
      reasons: 'Reasons',
    },
    privacy: 'Your reports stay on your computer: they are never uploaded.',
    seo: {
      whatTitle: 'What the analysis shows',
      what: [
        [
          'The share of passing messages',
          'A message passes DMARC if SPF or DKIM succeeds with your own domain. One of the two is enough.',
        ],
        [
          'Senders, one per IP address',
          'Your mail system, your sending services, and strangers using your name. The failing ones come first.',
        ],
        [
          'The cause of each failure',
          'Misconfigured service, damaged signature, forwarding or no authentication at all: the fix is not the same.',
        ],
        [
          'The next step',
          'Keep monitoring, move to quarantine or to reject, based on the published policy and the failures found.',
        ],
      ],
      howTitle: 'How to use it',
      how: 'Reports arrive as attachments at the address given after “rua=” in your DMARC record. Save the attachments and drop them all together, without extracting them. A report usually covers one day at a single receiver: two to four weeks of reports give a reliable picture.',
      faq: [
        [
          'Unknown addresses are failing: have I been hacked?',
          'Not necessarily. Anyone can write your domain in the “From” field without access to your accounts. That is what DMARC is there to block, once the policy is quarantine or reject.',
        ],
        [
          'SPF says “pass” in the XML, so why does the message fail?',
          'SPF succeeded for another domain, often the sending service’s own. DMARC requires that domain to be yours. Set up a DKIM signature with your domain at that service.',
        ],
        [
          'Does a report contain the text of the emails?',
          'No. An aggregate report only holds IP addresses, message counts and results, with no recipient, subject or content.',
        ],
        [
          'I receive no reports. Why?',
          'Check that the DMARC record contains “rua=mailto:” followed by your address. If it is on another domain, that domain must publish an authorization in its DNS.',
        ],
      ],
    },
    related: 'See also',
    relatedLinks: [
      'spf-dkim-dmarc-explained',
      'email-deliverability-troubleshooting-spam-bounces',
      'read-email-headers-received-spf-dkim-dmarc',
    ],
  },
  messages: {
    blocked: m(
      'Possibly legitimate messages were blocked ({n})',
      'They were sent to spam or rejected although they are authenticated by a sending service, or signed in your domain’s name.',
      'Find them under “Failing senders”. If a service is yours, fix it first, or go back to p=none while you do.',
    ),
    misaligned: m(
      'A service sends without being linked to your domain ({n} messages)',
      'These messages are authenticated, but not with your domain: {names}. DMARC therefore counts them as failing.',
      'If you use this service, turn on DKIM signing with your domain there (often called “domain authentication”). Otherwise, someone is using your name.',
    ),
    broken: m(
      'Invalid DKIM signature from your domain ({n} messages)',
      'The message carries your signature, but it does not verify: it was changed on the way (forwarding, mailing list, gateway), or the key published in DNS is wrong.',
      'If every message from one address fails, check the published DKIM key. A few isolated cases usually come from forwarding.',
    ),
    unauthenticated: m(
      'Messages with no authentication at all ({n})',
      'Nothing proves they come from you, and your p=none policy lets them through.',
      'Check whether any of these addresses is yours (server, printer, website, application). If none is, this is spoofing: a stricter policy will block it.',
    ),
    unauthenticatedEnforced: m(
      'Messages with no authentication at all ({n})',
      'Nothing proves they come from you. Your p={p} policy asks receivers to block them: that is its job against spoofing.',
    ),
    forwarded: m(
      'Forwarding and mailing lists ({n} messages)',
      'The receiver recognized a forward, which often breaks SPF and DKIM. There is usually nothing to fix.',
    ),
    noDkim: m(
      'No message is DKIM-signed with your domain',
      'Only SPF gets you through DMARC, and SPF fails as soon as a message is forwarded.',
      'Turn on DKIM signing with your domain in your mail system and sending services.',
    ),
    noSpf: m(
      'SPF never passes with your domain',
      'DKIM is enough to pass DMARC. With SPF as well, a message still has a chance if its signature is damaged.',
    ),
    subdomainsOpen: m(
      'Subdomains are not protected',
      'Your domain is at p={p}, but sp=none lets through messages that spoof a subdomain.',
      'Remove sp=none if no subdomain sends poorly authenticated email: they will follow the domain’s policy.',
    ),
    partial: m(
      'Policy only partly applied',
      'The record contains {tag}: receivers do not fully apply the policy.',
    ),
    readyQuarantine: m(
      'Your domain is not protected yet',
      'p=none watches without blocking. In these reports, almost no identifiable sender fails.',
      'If two to four weeks of reports show the same result, move to p=quarantine.',
    ),
    stayNone: m(
      'Keep p=none for now',
      'Possibly legitimate messages still fail: a stricter policy would block them.',
    ),
    readyReject: m(
      'You can aim for p=reject',
      'Suspicious messages go to spam, and almost no identifiable sender fails. If this holds for a few weeks, p=reject will have them refused.',
    ),
    stayQuarantine: m(
      'Keep p=quarantine for now',
      'Possibly legitimate messages still fail: with p=reject they would be refused.',
    ),
    policyReject: m('The strictest policy is in place (p=reject)'),
    allPass: m('No failure in these reports'),
  },
};

export const DMARC_REPORT = { fr, en };
