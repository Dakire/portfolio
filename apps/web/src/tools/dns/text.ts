// Textes de l'outil DNS (FR/EN) : interface, titres des vérifications et message de chaque constat.
// Un constat est identifié par un code (voir src/lib/dns/*) ; ses paramètres s'insèrent dans {accolades}.
// tests/unit/dns-tool.test.js vérifie que chaque code produit par l'analyse est traduit dans les deux langues.

import type { Finding } from '@grichard/tools-core/dns/findings';
import type { Lang } from '../../lib/i18n';

/** Message d'un constat : titre, détail et correction (les deux derniers peuvent être vides). */
export interface Message {
  title: string;
  detail: string;
  fix: string;
}
export const m = (title: string, detail = '', fix = ''): Message => ({ title, detail, fix });

/** Remplace {param} par sa valeur ; un paramètre absent laisse la place vide. */
export const fill = (text: string | undefined, params: Finding['params'] = {}): string =>
  (text ?? '').replace(/\{(\w+)\}/g, (_: string, key: string) => String(params[key] ?? ''));

/** Titre, détail et correction d'un constat dans la langue demandée (repli sur le code lui-même si inconnu). */
export function describeFinding(lang: Lang, finding: Pick<Finding, 'code' | 'params'>): Message {
  const entry: Message | undefined = (DNS_TOOL[lang].messages as Record<string, Message>)[
    finding.code
  ];
  if (!entry) return { title: finding.code, detail: '', fix: '' };
  return {
    title: fill(entry.title, finding.params),
    detail: fill(entry.detail, finding.params),
    fix: fill(entry.fix, finding.params),
  };
}

const fr = {
  ui: {
    meta: {
      title: 'DNS Lookup : A, MX, SPF, DKIM, DMARC, DNSSEC | Guillaume Richard',
      description:
        "Vérifiez le DNS d'un domaine en ligne : A, MX, SPF (décompte des requêtes), DKIM, DMARC, DNSSEC, CAA, MTA-STS et BIMI. Gratuit, sans inscription.",
      appDescription:
        "Outil gratuit d'analyse DNS et de délivrabilité e-mail : valide la syntaxe de SPF, DKIM et DMARC, détecte les doublons et devine les sélecteurs DKIM.",
    },
    h1: 'DNS Lookup',
    intro:
      'Entrez un domaine : A, MX, SPF, DKIM, DMARC, DNSSEC et plus, vérifiés en quelques secondes.',
    breadcrumb: { home: 'Accueil', tools: 'Outils' },
    name: 'DNS Lookup',
    card: 'Vérifie A, MX, SPF, DKIM, DMARC, doublons, DNSSEC et plus ; devine les sélecteurs DKIM selon votre fournisseur.',
    keywords: 'dns lookup spf dkim dmarc mx dig nslookup delivrabilite domaine verification email',
    form: {
      domain: 'Domaine à analyser',
      domainHint: 'Domaine, URL ou adresse e-mail.',
      domainPlaceholder: 'exemple.fr',
      selector: 'Sélecteur DKIM (facultatif)',
      selectorHint: 'Deviné si vide. Plusieurs : séparés par une virgule.',
      selectorPlaceholder: 'google, selector1…',
      submit: 'Analyser',
      running: 'Analyse en cours…',
      example: 'Essayer avec',
      clear: 'Effacer',
    },
    errors: {
      empty: 'Indiquez un nom de domaine.',
      invalid: "Ce n'est pas un nom de domaine valide (ex. exemple.fr).",
      ip: "Une adresse IP n'est pas un domaine : indiquez un nom comme exemple.fr.",
      unavailable:
        'Les résolveurs DNS publics (Cloudflare, Google) sont injoignables depuis votre navigateur. Vérifiez votre connexion ou un éventuel bloqueur, puis réessayez.',
      generic: "L'analyse a échoué. Réessayez dans un instant.",
    },
    progress: {
      title: 'Interrogation du DNS',
      steps: {
        addresses: 'Adresses (A, AAAA)',
        mx: 'Serveurs de messagerie (MX)',
        txt: 'Enregistrements TXT',
        ns: 'Serveurs de noms (NS)',
        soa: 'Zone (SOA)',
        caa: 'Autorités de certification (CAA)',
        dnssec: 'DNSSEC',
        dmarc: 'DMARC',
        mtasts: 'MTA-STS',
        tlsrpt: 'TLS-RPT',
        bimi: 'BIMI',
        spf: 'SPF et ses include',
        mxhosts: 'Hôtes MX',
        dkim: 'DKIM (sélecteurs)',
      },
      done: 'Analyse terminée',
    },
    results: {
      title: 'Résultats pour',
      summary: 'Synthèse',
      queries: 'requêtes DNS',
      took: 'en',
      via: 'Résolveurs',
      providers: 'Fournisseur de messagerie détecté',
      noProvider: 'Aucun fournisseur reconnu',
      counts: { error: 'Erreur', warn: 'Avertissement', info: 'Information', ok: 'Conforme' },
      countsPlural: {
        error: 'Erreurs',
        warn: 'Avertissements',
        info: 'Informations',
        ok: 'Conformes',
      },
      fixFirst: 'À corriger en priorité',
      fixFirstNone: 'Rien à corriger : aucune erreur ni avertissement.',
      overview: "Vue d'ensemble",
      duplicates: 'Doublons',
      duplicatesFound: 'Doublons détectés',
      announce: (c: { error: number; warn: number }) =>
        `Analyse terminée : ${c.error} erreur${c.error > 1 ? 's' : ''}, ${c.warn} avertissement${c.warn > 1 ? 's' : ''}.`,
      findings: 'Constats',
      fix: 'Comment corriger',
      records: 'Enregistrements publiés',
      noRecords: 'Aucun enregistrement publié.',
      recordCols: { name: 'Nom', type: 'Type', ttl: 'TTL', value: 'Valeur' },
      copy: 'Copier',
      copied: 'Copié',
      copyReport: 'Copier le rapport',
      copyLink: 'Copier le lien',
      expandAll: 'Tout déplier',
      collapseAll: 'Tout replier',
      status: { error: 'Erreur', warn: 'Avertissement', info: 'Information', ok: 'Conforme' },
      spfTree: 'Arbre des include SPF',
      spfLookups: 'requêtes DNS sur 10 autorisées',
      dkimTested: 'sélecteurs testés',
      dkimFound: 'trouvés',
      dkimProvider: 'selon le fournisseur',
      dkimGeneric: 'nom courant',
      dkimHint:
        "Un sélecteur DKIM figure dans l'en-tête d'un message reçu : DKIM-Signature: … s=<sélecteur>. Saisissez-le ci-dessus pour vérifier précisément la bonne clé.",
      privacy:
        "Les requêtes partent de votre navigateur vers les résolveurs publics Cloudflare et Google (DNS-over-HTTPS). Rien n'est enregistré sur ce site.",
    },
    checks: {
      addresses: { title: 'Adresses (A / AAAA)' },
      mx: { title: 'Messagerie (MX)' },
      spf: { title: 'SPF' },
      dkim: { title: 'DKIM' },
      dmarc: { title: 'DMARC' },
      txt: { title: 'TXT (racine du domaine)' },
      ns: { title: 'Serveurs de noms (NS)' },
      soa: { title: 'Zone (SOA)' },
      caa: { title: 'CAA' },
      dnssec: { title: 'DNSSEC' },
      mtasts: { title: 'MTA-STS' },
      tlsrpt: { title: 'TLS-RPT' },
      bimi: { title: 'BIMI' },
      domain: { title: 'Domaine' },
    },
    seo: {
      whatTitle: "Ce que l'outil vérifie",
      what: [
        [
          'SPF',
          'syntaxe de chaque terme, mécanismes dangereux (+all, ptr), enregistrements multiples, plages IP qui se recouvrent, et décompte des requêtes DNS (limite de 10) en suivant tous les include.',
        ],
        [
          'DKIM',
          "présence et taille de la clé (RSA 1024 vs 2048, Ed25519), clé tronquée ou révoquée, mode test, et sélecteurs devinés d'après votre fournisseur (Google, Microsoft 365, OVH, Zoho, Proton…).",
        ],
        [
          'DMARC',
          "chaque balise (p, sp, pct, adkim, aspf, rua, ruf, fo…), cohérence de la politique, héritage du domaine d'organisation et autorisation des adresses de rapport hébergées ailleurs.",
        ],
        [
          'MX',
          "hôtes qui résolvent, absence d'alias CNAME, adresses non routables, MX nul, doublons et redondance.",
        ],
        [
          'Le reste',
          'A, AAAA, NS, SOA, CAA, DNSSEC, MTA-STS, TLS-RPT, BIMI, TXT mal placés — et un récapitulatif de tous les doublons.',
        ],
      ],
      howTitle: 'Comment lire le rapport',
      how: "Chaque vérification affiche un statut (conforme, information, avertissement ou erreur), les enregistrements réellement publiés et, pour chaque constat, l'explication et la correction à apporter. Les erreurs rendent un enregistrement invalide ou inefficace ; les avertissements sont des risques ou des mauvaises pratiques ; les informations sont des constats neutres.",
      privacyTitle: 'Confidentialité',
      privacy:
        "Les requêtes partent de votre navigateur vers les résolveurs publics Cloudflare et Google (DNS-over-HTTPS). Rien n'est enregistré sur ce site.",
      faq: [
        [
          "Pourquoi mon SPF est-il « trop long » alors qu'il tient en une ligne ?",
          'La limite ne porte pas sur la longueur mais sur le nombre de requêtes DNS déclenchées par les mécanismes include, a, mx, ptr, exists et redirect, include imbriqués compris : 10 au maximum (RFC 7208). Au-delà, le SPF est invalide (PermError).',
        ],
        [
          'Comment trouver mon sélecteur DKIM ?',
          "Ouvrez un message reçu de votre domaine, affichez ses en-têtes et cherchez DKIM-Signature : le champ s= contient le sélecteur. Sinon laissez le champ vide : l'outil essaie les sélecteurs de votre fournisseur puis les noms courants.",
        ],
        [
          'Deux enregistrements SPF, est-ce grave ?',
          "Oui : un domaine ne doit publier qu'un seul SPF. Avec deux, les destinataires renvoient une erreur permanente et SPF échoue. Il faut les fusionner en un seul.",
        ],
      ],
    },
    related: 'À lire aussi',
    relatedLinks: [
      'spf-dkim-dmarc-expliques',
      'diagnostic-dns-dig-nslookup-propagation-ttl',
      'delivrabilite-diagnostiquer-mails-spam-rejetes',
    ],
  },
  messages: {
    'domain.nxdomain': m(
      "Le domaine n'existe pas",
      "Aucun enregistrement n'a été trouvé pour {domain} (NXDOMAIN).",
      "Vérifiez l'orthographe, ou que le domaine est bien enregistré et que ses serveurs de noms répondent.",
    ),
    'dns.unavailable': m(
      'Résolveurs injoignables',
      'Les résolveurs DNS publics ne répondent pas.',
      'Réessayez plus tard.',
    ),

    'addr.ok': m('Adresses publiées', '{v4} adresse(s) IPv4 et {v6} adresse(s) IPv6.', ''),
    'addr.none': m(
      'Aucune adresse A ou AAAA',
      "Le nom ne pointe vers aucune adresse : normal pour un domaine qui ne sert qu'à la messagerie, bloquant pour un site web.",
      'Ajoutez un enregistrement A (et AAAA) si le domaine doit servir un site.',
    ),
    'addr.cname': m(
      'Le nom est un alias (CNAME)',
      'Il renvoie vers {target} ({count} alias dans la chaîne).',
      "Un CNAME ne peut pas coexister avec d'autres enregistrements sur le même nom : à la racine du domaine, préférez un enregistrement A/AAAA ou un ALIAS/ANAME chez votre hébergeur DNS.",
    ),
    'addr.duplicate': m(
      'Adresse en double',
      "L'adresse {value} est publiée plusieurs fois.",
      'Supprimez le doublon.',
    ),
    'addr.private': m(
      'Adresse non routable',
      "L'adresse {value} appartient à une plage privée ou réservée : elle est injoignable depuis Internet.",
      "Remplacez-la par l'adresse publique du serveur.",
    ),
    'addr.noIpv6': m(
      "Pas d'adresse IPv6",
      "Le domaine n'a pas d'enregistrement AAAA.",
      "Facultatif, mais utile : ajoutez un AAAA si votre hébergeur propose l'IPv6.",
    ),

    'mx.ok': m(
      'MX corrects',
      '{count} serveur(s) de messagerie, tous résolvent vers une adresse publique.',
      '',
    ),
    'mx.none': m(
      'Aucun MX',
      "{domain} ne publie aucun serveur de messagerie : il ne peut pas recevoir de courrier (les expéditeurs retombent alors sur l'enregistrement A, ce qui est rarement voulu).",
      'Ajoutez les MX de votre fournisseur de messagerie, ou un MX nul (0 .) si le domaine ne doit pas recevoir de courrier.',
    ),
    'mx.null': m(
      'MX nul (le domaine ne reçoit pas de courrier)',
      "L'enregistrement « 0 . » déclare explicitement que le domaine n'accepte aucun courrier (RFC 7505).",
      '',
    ),
    'mx.nullMixed': m(
      "MX nul mélangé à d'autres MX",
      'Un MX nul doit être le seul MX du domaine.',
      'Supprimez soit le MX nul, soit les autres MX.',
    ),
    'mx.single': m(
      'Un seul serveur MX',
      "Un seul serveur ({host}) reçoit le courrier : s'il tombe, les expéditeurs réessaient puis renoncent.",
      'Si votre fournisseur en propose, ajoutez un MX secondaire de priorité plus haute.',
    ),
    'mx.samePriority': m(
      'Plusieurs MX de même priorité',
      "Le courrier est réparti entre eux : c'est normal pour de la répartition de charge.",
      '',
    ),
    'mx.duplicateHost': m(
      'Hôte MX en double',
      '{host} apparaît plusieurs fois parmi les MX.',
      'Supprimez le doublon.',
    ),
    'mx.cname': m(
      'Un MX pointe vers un alias (CNAME)',
      '{host} est un alias vers {target} : interdit pour un MX (RFC 2181), certains serveurs refuseront de livrer.',
      'Faites pointer le MX directement vers le nom réel du serveur, qui doit avoir un enregistrement A/AAAA.',
    ),
    'mx.unresolved': m(
      'Hôte MX introuvable',
      "{host} n'a ni enregistrement A ni AAAA : aucun courrier ne peut lui être livré.",
      'Corrigez le nom du MX, ou créez les enregistrements A/AAAA correspondants.',
    ),
    'mx.ip': m(
      'MX défini par une adresse IP',
      '{host} est une adresse IP : un MX doit désigner un nom de domaine.',
      'Créez un nom (ex. mail.votredomaine) avec un enregistrement A, et utilisez-le comme MX.',
    ),
    'mx.private': m(
      'Hôte MX sur une adresse non routable',
      '{host} résout vers une adresse privée ou réservée.',
      "Utilisez l'adresse publique du serveur.",
    ),
    'mx.provider': m('Fournisseur reconnu', 'Les MX correspondent à : {names}.', ''),
    'mx.invalidSyntax': m(
      'MX mal formé',
      '{count} enregistrement(s) MX ne respectent pas le format « priorité hôte ».',
      'Corrigez la valeur de ces enregistrements.',
    ),

    'spf.ok': m(
      'SPF correct',
      'Syntaxe valide, un seul enregistrement, {count} requête(s) DNS sur 10 autorisées.',
      '',
    ),
    'spf.missing': m(
      'Aucun enregistrement SPF',
      'Sans SPF, les destinataires ne peuvent pas vérifier que vos messages viennent de serveurs autorisés ; ils risquent de finir en spam.',
      "Publiez un TXT « v=spf1 … -all » listant vos serveurs d'envoi (include du fournisseur de messagerie).",
    ),
    'spf.missingNoMail': m(
      'Pas de SPF (domaine sans messagerie)',
      "Ce domaine n'a pas de MX. Pour empêcher qu'on usurpe son nom, publiez un SPF qui n'autorise personne.",
      'TXT « v=spf1 -all »',
    ),
    'spf.multiple': m(
      'Plusieurs enregistrements SPF',
      '{count} enregistrements « v=spf1 » sont publiés sur {domain} : les destinataires renvoient une erreur permanente (PermError) et SPF échoue.',
      'Fusionnez-les en un seul enregistrement.',
    ),
    'spf.includeMultiple': m(
      'Un include publie plusieurs SPF',
      "{domain} publie {count} enregistrements SPF : l'include est invalide.",
      "Contactez le propriétaire de ce domaine, ou n'utilisez pas cet include.",
    ),
    'spf.includeNoRecord': m(
      'Include sans enregistrement SPF',
      "{domain} ne publie aucun enregistrement SPF : l'include échoue (PermError).",
      'Corrigez le nom du domaine inclus ou retirez cet include.',
    ),
    'spf.includeNxdomain': m(
      'Include vers un domaine inexistant',
      "{target} (inclus depuis {domain}) n'existe pas.",
      'Corrigez le nom ou retirez cet include.',
    ),
    'spf.loop': m(
      'Boucle dans les include',
      '{target} est déjà en cours de résolution : include circulaire depuis {domain}.',
      'Supprimez la référence circulaire.',
    ),
    'spf.tooManyLookups': m(
      'Plus de 10 requêtes DNS',
      'Le SPF déclenche {count} requêtes DNS (include, a, mx, ptr, exists, redirect, include imbriqués compris) ; au-delà de 10, il est invalide (PermError) et SPF échoue.',
      'Retirez les include inutiles, remplacez a/mx par des plages ip4/ip6, ou « aplatissez » le SPF (attention : les plages des fournisseurs changent).',
    ),
    'spf.nearLimit': m(
      'Proche de la limite de 10 requêtes DNS',
      '{count} requêtes sur 10 : la moindre modification chez un fournisseur peut faire dépasser la limite.',
      'Simplifiez le SPF pour garder de la marge.',
    ),
    'spf.tooManyVoids': m(
      'Trop de requêtes sans réponse',
      '{count} requêtes ne renvoient rien (limite recommandée : 2) : le SPF peut être rejeté.',
      'Retirez les mécanismes qui pointent vers des noms sans enregistrement.',
    ),
    'spf.voidTerm': m(
      'Mécanisme sans résultat',
      '« {term} » interroge {target}, qui ne renvoie aucun enregistrement.',
      'Corrigez le nom ou retirez ce mécanisme.',
    ),
    'spf.partial': m(
      'Analyse partielle',
      "Le SPF est si profond que l'analyse s'est arrêtée avant d'avoir tout suivi.",
      '',
    ),
    'spf.provider': m(
      'Fournisseurs détectés dans le SPF',
      'Les include correspondent à : {names}.',
      '',
    ),
    'spf.duplicateInclude': m(
      'Include présent plusieurs fois',
      "{target} est inclus {count} fois dans l'arbre SPF : chaque occurrence consomme une requête DNS.",
      'Gardez un seul include.',
    ),
    'spf.duplicateTerm': m(
      'Mécanisme en double',
      '« {term} » apparaît plusieurs fois dans {domain}.',
      'Supprimez le doublon.',
    ),
    'spf.duplicateModifier': m(
      'Modificateur en double',
      "Le modificateur « {name} » ne peut apparaître qu'une fois : SPF est invalide (PermError).",
      'Gardez une seule occurrence.',
    ),
    'spf.overlap': m(
      'Plages IP redondantes',
      '{a} est déjà couverte par {b}.',
      'Supprimez la plage redondante.',
    ),
    'spf.unknownTerm': m(
      'Terme SPF inconnu',
      "« {term} » n'est pas un mécanisme ou un modificateur SPF valide : SPF est invalide (PermError).",
      "Corrigez la faute de frappe. Un espace coupe un terme en deux ; ip4:1.2.3.4 ne prend pas d'espace.",
    ),
    'spf.badSyntax': m(
      'Terme mal formé',
      '« {term} » ne respecte pas la syntaxe SPF.',
      'Corrigez ce terme (ex. include:exemple.com, ip4:192.0.2.0/24).',
    ),
    'spf.badDomain': m(
      'Nom de domaine invalide',
      '« {term} » contient un nom de domaine invalide.',
      'Corrigez le nom de domaine.',
    ),
    'spf.badIp': m(
      'Adresse IP invalide',
      "« {term} » n'est pas une adresse IP valide.",
      "Vérifiez l'adresse (IPv4 pour ip4:, IPv6 pour ip6:).",
    ),
    'spf.badCidr': m(
      'Préfixe réseau invalide',
      '« {term} » : le préfixe est hors limites (0–32 en IPv4, 0–128 en IPv6).',
      'Corrigez le préfixe.',
    ),
    'spf.afterAll': m(
      'Mécanismes après « all »',
      '{count} mécanisme(s) placé(s) après « all » dans {domain} sont ignorés.',
      'Placez « all » en dernier, ou retirez ces mécanismes.',
    ),
    'spf.redirectIgnored': m(
      'redirect ignoré',
      'Un redirect est ignoré quand le SPF contient « all ».',
      "Gardez l'un ou l'autre.",
    ),
    'spf.noAll': m(
      'Pas de « all » final',
      'Sans « all » ni redirect, les expéditeurs non listés reçoivent le résultat « neutre » : le SPF ne protège pas.',
      'Terminez par « -all » (ou « ~all » pendant la mise en place).',
    ),
    'spf.plusAll': m(
      '« +all » : tout le monde est autorisé',
      "Ce SPF autorise n'importe quel serveur à envoyer pour votre domaine : il est pire que pas de SPF.",
      'Remplacez par « -all » (ou « ~all »).',
    ),
    'spf.neutralAll': m(
      '« ?all » : aucun effet',
      'Le résultat neutre revient à ne pas avoir de SPF.',
      'Utilisez « -all » ou « ~all ».',
    ),
    'spf.softfailAll': m(
      '« ~all » : échec « doux »',
      'Les messages non autorisés sont marqués suspects mais pas rejetés. Acceptable, surtout combiné à un DMARC appliqué.',
      'Passez à « -all » quand vous êtes sûr de lister tous vos expéditeurs.',
    ),
    'spf.hardfailAll': m(
      '« -all » : politique stricte',
      'Les serveurs non listés échouent à SPF.',
      '',
    ),
    'spf.ptr': m(
      'Mécanisme ptr déprécié',
      '« ptr » dans {domain} est lent, peu fiable et déconseillé (RFC 7208 §5.5).',
      "Remplacez-le par des mécanismes ip4/ip6 ou include. Si {domain} est un include de votre fournisseur, c'est à lui de le corriger : cela n'invalide pas votre SPF.",
    ),
    'spf.allIp': m(
      'Plage qui couvre tout Internet',
      '« {term} » autorise toutes les adresses.',
      'Remplacez par les plages réelles de vos serveurs.',
    ),
    'spf.wideRange': m(
      'Plage très large',
      '« {term} » dans {domain} autorise une plage immense.',
      "Réduisez-la aux adresses de vos serveurs. Si {domain} est un include de votre fournisseur, c'est son choix : cela n'invalide pas votre SPF.",
    ),
    'spf.hostBits': m(
      "Adresse avec bits d'hôte",
      "« {term} » dans {domain} contient une adresse qui n'est pas celle du réseau : elle sera arrondie.",
      "Indiquez l'adresse de réseau (ex. 192.0.2.0/24).",
    ),
    'spf.tooLong': m(
      'Enregistrement très long',
      "{length} caractères dans {domain} : au-delà d'environ 450, la réponse DNS peut dépasser la taille d'un paquet UDP et échouer chez certains résolveurs.",
      'Simplifiez le SPF (moins de mécanismes, plages regroupées).',
    ),
    'spf.whitespace': m(
      'Caractères de contrôle',
      'Le SPF contient des tabulations ou des retours à la ligne.',
      'Séparez les termes par de simples espaces.',
    ),

    'dkim.ok': m('DKIM trouvé', '{count} sélecteur(s) publié(s) avec une clé valide.', ''),
    'dkim.none': m(
      'Aucune clé DKIM trouvée',
      "{count} sélecteurs ont été essayés sans succès. Cela ne prouve pas l'absence de DKIM : votre sélecteur a peut-être un nom particulier.",
      "Relevez le sélecteur dans l'en-tête d'un message envoyé (DKIM-Signature: s=…) et saisissez-le dans le champ ci-dessus. Sinon, activez DKIM chez votre fournisseur de messagerie.",
    ),
    'dkim.selectorMissing': m(
      'Sélecteur introuvable',
      "Rien n'est publié sous {name}.",
      'Vérifiez le nom du sélecteur, ou publiez la clé fournie par votre messagerie.',
    ),
    'dkim.guess': m(
      'Sélecteurs trouvés par déduction',
      "Retrouvés d'après votre fournisseur : {selectors}.",
      '',
    ),
    'dkim.cname': m(
      'Clés déléguées (CNAME)',
      'Les sélecteurs {selectors} sont des alias (CNAME) vers votre fournisseur : il gère la clé et sa rotation automatique.',
      '',
    ),
    'dkim.goodKey': m(
      'Sélecteur {selector} : clé {type} de {bits} bits',
      'Taille de clé conforme aux recommandations.',
      '',
    ),
    'dkim.shortKey': m(
      'Clé RSA courte (1024 bits)',
      'Le sélecteur {selector} utilise {bits} bits : jugé faible et déconseillé.',
      'Générez une clé de 2048 bits chez votre fournisseur de messagerie.',
    ),
    'dkim.weakKey': m(
      'Clé RSA trop faible',
      'Le sélecteur {selector} utilise {bits} bits : les destinataires peuvent la refuser.',
      'Générez une clé de 2048 bits.',
    ),
    'dkim.keyCorrupt': m(
      'Clé illisible ou tronquée',
      "La valeur p= du sélecteur {selector} n'est pas une clé publique valide : copie incomplète, guillemets ou espaces parasites.",
      'Recopiez la clé complète fournie par votre messagerie. Au-delà de 255 caractères, le TXT doit être découpé en plusieurs chaînes.',
    ),
    'dkim.pMissing': m(
      'Clé absente (p=)',
      "L'enregistrement du sélecteur {selector} n'a pas de balise p= : ce n'est pas un enregistrement DKIM valide.",
      'Publiez la clé publique complète.',
    ),
    'dkim.revoked': m(
      'Clé révoquée',
      'Le sélecteur {selector} a une valeur p= vide : la clé est révoquée, les signatures échouent.',
      'Normal après une rotation ; sinon publiez une nouvelle clé.',
    ),
    'dkim.keyType': m(
      'Type de clé inconnu',
      "k={value} n'est pas supporté (rsa ou ed25519).",
      'Utilisez k=rsa ou k=ed25519.',
    ),
    'dkim.badVersion': m(
      'Version DKIM invalide',
      'v={value} : la seule valeur permise est DKIM1.',
      'Corrigez en v=DKIM1.',
    ),
    'dkim.versionNotFirst': m(
      'v= pas en premier',
      'Si la balise v= est présente, elle doit être la première.',
      'Placez v=DKIM1 au début.',
    ),
    'dkim.duplicateTag': m(
      'Balise en double',
      'La balise {name}= apparaît plusieurs fois dans le sélecteur {selector}.',
      'Gardez une seule occurrence.',
    ),
    'dkim.testing': m(
      'Mode test activé (t=y)',
      "Le sélecteur {selector} est en test : les destinataires ne doivent pas appliquer d'échec DKIM.",
      'Retirez t=y une fois la configuration validée.',
    ),
    'dkim.strict': m(
      'Sélecteur {selector} : mode strict (t=s)',
      'Les sous-domaines ne peuvent pas signer avec ce sélecteur.',
      '',
    ),
    'dkim.sha1': m(
      'Algorithme SHA-1 seul',
      "Le sélecteur {selector} n'autorise que sha1, abandonné.",
      'Autorisez sha256 (ou retirez h=).',
    ),
    'dkim.service': m(
      'Service restreint',
      "s={value} n'autorise pas le courrier (email ou *).",
      'Utilisez s=email ou retirez s=.',
    ),
    'dkim.multipleAtSelector': m(
      'Plusieurs clés au même sélecteur',
      '{count} enregistrements DKIM sont publiés sous {selector} : les vérificateurs ne savent pas lequel utiliser.',
      "Ne gardez qu'un enregistrement par sélecteur (un autre sélecteur pour une rotation).",
    ),
    'dkim.sameKey': m(
      'Même clé sous plusieurs sélecteurs',
      'Les sélecteurs {selectors} publient la même clé : rotation inachevée ou doublon.',
      'Supprimez le sélecteur inutilisé.',
    ),

    'dmarc.missing': m(
      'Aucun enregistrement DMARC',
      "Sans DMARC, rien n'indique aux destinataires quoi faire des messages qui usurpent {domain}, et vous ne recevez aucun rapport.",
      'Publiez un TXT sur _dmarc.{domain} : « v=DMARC1; p=none; rua=mailto:dmarc@{domain} » pour commencer en surveillance.',
    ),
    'dmarc.multiple': m(
      'Plusieurs enregistrements DMARC',
      '{count} enregistrements DMARC : les destinataires les ignorent tous.',
      'Gardez un seul enregistrement.',
    ),
    'dmarc.inherited': m(
      'Politique héritée',
      "{domain} n'a pas de DMARC propre : la politique de {org} s'applique.",
      '',
    ),
    'dmarc.versionFirst': m(
      'v=DMARC1 pas en premier',
      "La balise v=DMARC1 doit ouvrir l'enregistrement, sinon il est ignoré.",
      'Placez v=DMARC1 en premier.',
    ),
    'dmarc.versionCase': m(
      'Version mal écrite',
      'v={value} : la valeur attendue est exactement DMARC1.',
      'Corrigez en v=DMARC1.',
    ),
    'dmarc.syntax': m(
      'Fragment illisible',
      "« {part} » n'est pas de la forme balise=valeur.",
      'Corrigez ou supprimez ce fragment ; séparez les balises par des points-virgules.',
    ),
    'dmarc.pMissing': m(
      'Politique p= absente',
      "Sans p=, l'enregistrement est invalide (ou traité comme p=none s'il y a un rua).",
      'Ajoutez p=none, p=quarantine ou p=reject.',
    ),
    'dmarc.pInvalid': m(
      'Politique invalide',
      "p={value} n'est pas valide.",
      'Utilisez none, quarantine ou reject.',
    ),
    'dmarc.spInvalid': m(
      'Politique des sous-domaines invalide',
      "sp={value} n'est pas valide.",
      'Utilisez none, quarantine ou reject.',
    ),
    'dmarc.spWeaker': m(
      'Sous-domaines non protégés',
      'sp=none laisse les sous-domaines sans protection alors que le domaine est protégé.',
      'Retirez sp= pour appliquer la même politique, ou utilisez quarantine/reject.',
    ),
    'dmarc.policyNone': m(
      'Politique p=none : surveillance seulement',
      "Les messages usurpés ne sont ni mis en quarantaine ni rejetés : DMARC n'empêche pas l'usurpation.",
      'Analysez les rapports, corrigez vos expéditeurs légitimes, puis passez à quarantine puis reject.',
    ),
    'dmarc.policyQuarantine': m(
      'Politique p=quarantine',
      'Les messages qui échouent vont en spam. Étape intermédiaire.',
      'Passez à p=reject une fois les rapports propres.',
    ),
    'dmarc.policyReject': m(
      'Politique p=reject',
      'Les messages usurpés sont rejetés : protection maximale.',
      '',
    ),
    'dmarc.pctInvalid': m(
      'pct invalide',
      'pct={value} : un entier de 0 à 100 est attendu.',
      'Corrigez la valeur.',
    ),
    'dmarc.pctPartial': m(
      'Politique appliquée partiellement',
      "pct={value} : la politique ne s'applique qu'à {value} % des messages, et seulement chez les serveurs qui lisent encore cette balise, retirée de la norme en 2026 (RFC 9989).",
      'Retirez pct une fois la configuration validée ; pour une phase de test, la norme actuelle prévoit t=y.',
    ),
    'dmarc.adkimInvalid': m(
      'adkim invalide',
      'adkim={value} : valeurs permises r (relaxé) ou s (strict).',
      'Corrigez la valeur.',
    ),
    'dmarc.aspfInvalid': m(
      'aspf invalide',
      'aspf={value} : valeurs permises r (relaxé) ou s (strict).',
      'Corrigez la valeur.',
    ),
    'dmarc.strictAlignment': m(
      'Alignement strict ({tag})',
      "Le domaine de l'expéditeur doit correspondre exactement : les sous-domaines légitimes échoueront.",
      '',
    ),
    'dmarc.foInvalid': m(
      'fo invalide',
      'fo={value} : valeurs permises 0, 1, d, s (séparées par :).',
      'Corrigez la valeur.',
    ),
    'dmarc.riInvalid': m(
      'ri invalide',
      'ri={value} : un nombre de secondes strictement positif est attendu.',
      'Corrigez la valeur.',
    ),
    'dmarc.rfInvalid': m(
      'rf invalide',
      'rf={value} : seul afrf est défini.',
      'Utilisez rf=afrf ou retirez-le.',
    ),
    'dmarc.uriInvalid': m(
      'Adresse de rapport invalide',
      "{tag}={uri} : l'adresse doit être de la forme mailto:adresse@domaine.",
      'Corrigez (ex. rua=mailto:dmarc@exemple.fr).',
    ),
    'dmarc.duplicateUri': m(
      'Adresse de rapport en double',
      '{uri} apparaît plusieurs fois dans {tag}.',
      'Supprimez le doublon.',
    ),
    'dmarc.duplicateTag': m(
      'Balise en double',
      'La balise {name}= apparaît plusieurs fois.',
      'Gardez une seule occurrence.',
    ),
    'dmarc.unknownTag': m(
      'Balise inconnue',
      "{name}= n'est pas une balise DMARC connue : elle est ignorée.",
      'Vérifiez la faute de frappe.',
    ),
    'dmarc.noRua': m(
      'Aucun rapport agrégé (rua)',
      'Vous ne saurez pas qui envoie du courrier au nom de votre domaine.',
      'Ajoutez rua=mailto:dmarc@votre-domaine.',
    ),
    'dmarc.rufPrivacy': m(
      "Rapports d'échec (ruf)",
      'Peu de messageries envoient ces rapports, qui peuvent contenir des données personnelles.',
      '',
    ),
    'dmarc.externalOk': m(
      'Rapports externes autorisés',
      '{domain} a autorisé la réception des rapports de ce domaine.',
      '',
    ),
    'dmarc.externalNotAuthorized': m(
      'Rapports vers un autre domaine non autorisés',
      'Les rapports vers {domain} sont ignorés : ce domaine doit publier un TXT « v=DMARC1 » sur {policyDomain}._report._dmarc.{domain}.',
      'Faites publier cet enregistrement par le propriétaire de {domain}, ou utilisez une adresse de votre propre domaine.',
    ),

    'txt.none': m('Aucun TXT', 'Aucun enregistrement TXT à la racine.', ''),
    'txt.count': m('{count} enregistrement(s) TXT', 'Voir la liste ci-dessous.', ''),
    'txt.empty': m('TXT vide', 'Un enregistrement TXT est vide.', 'Supprimez-le.'),
    'txt.whitespace': m(
      'Espaces autour de la valeur',
      'La valeur « {value} » commence ou finit par des espaces.',
      'Retirez-les : ils font parfois échouer les validations.',
    ),
    'txt.duplicate': m(
      'TXT en double',
      '« {value} » est publié {count} fois.',
      'Supprimez les doublons.',
    ),
    'txt.dmarcAtApex': m(
      'DMARC publié à la mauvaise place',
      'Un enregistrement DMARC est à la racine : il doit être sur _dmarc.<domaine>.',
      'Déplacez-le sur _dmarc.',
    ),
    'txt.dkimAtApex': m(
      'DKIM publié à la mauvaise place',
      'Une clé DKIM est à la racine : elle doit être sur <sélecteur>._domainkey.<domaine>.',
      'Déplacez-la.',
    ),
    'txt.verification': m(
      'Validations de propriété',
      'Jetons de vérification détectés : {vendors}.',
      '',
    ),

    'ns.ok': m('Serveurs de noms corrects', '{count} serveurs de noms distincts.', ''),
    'ns.none': m(
      'Aucun serveur de noms',
      'La zone ne renvoie aucun NS.',
      'Vérifiez la délégation chez votre registrar.',
    ),
    'ns.single': m(
      'Un seul serveur de noms',
      'Au moins deux serveurs de noms distincts sont recommandés (RFC 2182).',
      'Ajoutez un second serveur de noms.',
    ),
    'ns.duplicate': m(
      'Serveur de noms en double',
      '{host} est listé plusieurs fois.',
      'Supprimez le doublon.',
    ),

    'soa.ok': m('SOA cohérent', 'Les paramètres de la zone sont dans les plages habituelles.', ''),
    'soa.none': m('SOA introuvable', "La réponse ne contient pas d'enregistrement SOA.", ''),
    'soa.expireLow': m(
      "Délai d'expiration court",
      'expire={value} s : moins de 7 jours ; une panne prolongée du serveur primaire rend la zone invalide chez les secondaires.',
      'Visez 2 à 4 semaines (1 209 600 à 2 419 200 s).',
    ),
    'soa.minimumHigh': m(
      'TTL négatif élevé',
      'Le TTL négatif est de {value} s : une erreur de zone met longtemps à disparaître des caches.',
      'Visez 1 heure à 1 jour.',
    ),
    'soa.refreshRetry': m(
      'Rafraîchissement plus court que la reprise',
      'refresh={refresh} s est inférieur à retry={retry} s.',
      '',
    ),

    'caa.none': m(
      'Aucun enregistrement CAA',
      "N'importe quelle autorité de certification peut émettre un certificat pour ce domaine.",
      'Publiez des CAA pour limiter les émetteurs (ex. 0 issue "letsencrypt.org").',
    ),
    'caa.present': m('CAA publié', 'Émetteurs autorisés : {issuers}.', ''),
    'caa.invalid': m(
      'CAA inhabituel',
      "« {value} » n'a pas une balise CAA reconnue (issue, issuewild, iodef…).",
      'Vérifiez la syntaxe.',
    ),

    'dnssec.validated': m(
      'DNSSEC actif et validé',
      'La zone est signée et les résolveurs valident la signature.',
      '',
    ),
    'dnssec.notValidated': m(
      'DNSSEC déclaré mais non validé',
      "Un enregistrement DS existe, mais le résolveur n'a pas confirmé la validation.",
      'Vérifiez que les clés de la zone correspondent au DS publié chez le registre.',
    ),
    'dnssec.unsigned': m(
      'DNSSEC non activé',
      "Le domaine n'est pas signé : les réponses DNS ne sont pas authentifiées cryptographiquement.",
      'Facultatif ; activez-le chez votre hébergeur DNS et votre registrar si vous le souhaitez.',
    ),

    'mtasts.ok': m(
      'MTA-STS publié',
      'Identifiant de politique : {id}.',
      "La politique elle-même (https://mta-sts.<domaine>/.well-known/mta-sts.txt) n'est pas vérifiable depuis un navigateur.",
    ),
    'mtasts.none': m(
      'MTA-STS non configuré',
      'Facultatif : MTA-STS force le chiffrement TLS du courrier entrant.',
      '',
    ),
    'mtasts.invalid': m(
      'MTA-STS invalide',
      "L'enregistrement doit contenir v=STSv1 et un identifiant id= alphanumérique (32 caractères maximum).",
      'Corrigez le TXT _mta-sts.',
    ),
    'mtasts.multiple': m(
      'Plusieurs enregistrements MTA-STS',
      '{count} enregistrements : le comportement est indéfini.',
      'Gardez-en un seul.',
    ),
    'tlsrpt.ok': m('TLS-RPT publié', 'Adresse de rapport valide.', ''),
    'tlsrpt.none': m(
      'TLS-RPT non configuré',
      'Facultatif : reçoit des rapports sur les échecs de chiffrement du courrier.',
      '',
    ),
    'tlsrpt.invalid': m(
      'TLS-RPT invalide',
      "L'enregistrement doit contenir v=TLSRPTv1 et rua=mailto:… ou rua=https://…",
      'Corrigez le TXT _smtp._tls.',
    ),
    'bimi.ok': m('BIMI publié', 'Logo et politique DMARC conformes.', ''),
    'bimi.none': m(
      'BIMI non configuré',
      'Facultatif : affiche votre logo dans certaines messageries.',
      '',
    ),
    'bimi.invalid': m(
      'BIMI invalide',
      'Il faut un enregistrement unique avec l=https://….svg.',
      'Corrigez le TXT default._bimi.',
    ),
    'bimi.needsDmarc': m(
      'BIMI sans DMARC appliqué',
      'BIMI exige un DMARC en quarantine ou reject avec pct=100.',
      'Durcissez votre DMARC.',
    ),
  },
};

const en = {
  ui: {
    meta: {
      title: 'DNS Lookup: A, MX, SPF, DKIM, DMARC, DNSSEC | Guillaume Richard',
      description:
        "Check a domain's DNS online: A, MX, SPF (lookup count), DKIM, DMARC, DNSSEC, CAA, MTA-STS and BIMI. Free, no sign-up.",
      appDescription:
        'Free DNS and email deliverability tool: validates SPF, DKIM and DMARC syntax, detects duplicates and guesses DKIM selectors.',
    },
    h1: 'DNS Lookup',
    intro: 'Enter a domain: A, MX, SPF, DKIM, DMARC, DNSSEC and more, checked in seconds.',
    breadcrumb: { home: 'Home', tools: 'Tools' },
    name: 'DNS Lookup',
    card: 'Check A, MX, SPF, DKIM, DMARC, duplicates, DNSSEC and more; guesses DKIM selectors from your provider.',
    keywords: 'dns spf dkim dmarc mx dig deliverability domain email checker lookup',
    form: {
      domain: 'Domain to analyse',
      domainHint: 'Domain, URL or email address.',
      domainPlaceholder: 'example.com',
      selector: 'DKIM selector (optional)',
      selectorHint: 'Guessed if empty. Several: comma-separated.',
      selectorPlaceholder: 'google, selector1…',
      submit: 'Analyse',
      running: 'Analysing…',
      example: 'Try with',
      clear: 'Clear',
    },
    errors: {
      empty: 'Enter a domain name.',
      invalid: 'This is not a valid domain name (e.g. example.com).',
      ip: 'An IP address is not a domain: enter a name such as example.com.',
      unavailable:
        'The public DNS resolvers (Cloudflare, Google) cannot be reached from your browser. Check your connection or any blocker, then try again.',
      generic: 'The analysis failed. Please try again in a moment.',
    },
    progress: {
      title: 'Querying DNS',
      steps: {
        addresses: 'Addresses (A, AAAA)',
        mx: 'Mail servers (MX)',
        txt: 'TXT records',
        ns: 'Name servers (NS)',
        soa: 'Zone (SOA)',
        caa: 'Certificate authorities (CAA)',
        dnssec: 'DNSSEC',
        dmarc: 'DMARC',
        mtasts: 'MTA-STS',
        tlsrpt: 'TLS-RPT',
        bimi: 'BIMI',
        spf: 'SPF and its includes',
        mxhosts: 'MX hosts',
        dkim: 'DKIM (selectors)',
      },
      done: 'Analysis complete',
    },
    results: {
      title: 'Results for',
      summary: 'Summary',
      queries: 'DNS queries',
      took: 'in',
      via: 'Resolvers',
      providers: 'Detected mail provider',
      noProvider: 'No known provider',
      counts: { error: 'Error', warn: 'Warning', info: 'Information', ok: 'Compliant' },
      countsPlural: { error: 'Errors', warn: 'Warnings', info: 'Information', ok: 'Compliant' },
      fixFirst: 'Fix first',
      fixFirstNone: 'Nothing to fix: no errors or warnings.',
      overview: 'Overview',
      duplicates: 'Duplicates',
      duplicatesFound: 'Duplicates found',
      announce: (c: { error: number; warn: number }) =>
        `Analysis complete: ${c.error} error${c.error === 1 ? '' : 's'}, ${c.warn} warning${c.warn === 1 ? '' : 's'}.`,
      findings: 'Findings',
      fix: 'How to fix',
      records: 'Published records',
      noRecords: 'No records published.',
      recordCols: { name: 'Name', type: 'Type', ttl: 'TTL', value: 'Value' },
      copy: 'Copy',
      copied: 'Copied',
      copyReport: 'Copy report',
      copyLink: 'Copy link',
      expandAll: 'Expand all',
      collapseAll: 'Collapse all',
      status: { error: 'Error', warn: 'Warning', info: 'Information', ok: 'Compliant' },
      spfTree: 'SPF include tree',
      spfLookups: 'DNS lookups out of 10 allowed',
      dkimTested: 'selectors tested',
      dkimFound: 'found',
      dkimProvider: 'by provider',
      dkimGeneric: 'common name',
      dkimHint:
        'A DKIM selector is in the header of a received message: DKIM-Signature: … s=<selector>. Enter it above to check the exact key.',
      privacy:
        'Queries go from your browser to the public Cloudflare and Google resolvers (DNS-over-HTTPS). Nothing is stored on this site.',
    },
    checks: {
      addresses: { title: 'Addresses (A / AAAA)' },
      mx: { title: 'Mail (MX)' },
      spf: { title: 'SPF' },
      dkim: { title: 'DKIM' },
      dmarc: { title: 'DMARC' },
      txt: { title: 'TXT (domain root)' },
      ns: { title: 'Name servers (NS)' },
      soa: { title: 'Zone (SOA)' },
      caa: { title: 'CAA' },
      dnssec: { title: 'DNSSEC' },
      mtasts: { title: 'MTA-STS' },
      tlsrpt: { title: 'TLS-RPT' },
      bimi: { title: 'BIMI' },
      domain: { title: 'Domain' },
    },
    seo: {
      whatTitle: 'What the tool checks',
      what: [
        [
          'SPF',
          'syntax of every term, dangerous mechanisms (+all, ptr), multiple records, overlapping IP ranges, and the DNS lookup count (limit of 10) following every include.',
        ],
        [
          'DKIM',
          'key presence and size (RSA 1024 vs 2048, Ed25519), truncated or revoked keys, test mode, and selectors guessed from your provider (Google, Microsoft 365, OVH, Zoho, Proton…).',
        ],
        [
          'DMARC',
          'every tag (p, sp, pct, adkim, aspf, rua, ruf, fo…), policy consistency, organisational domain inheritance and authorisation of report addresses hosted elsewhere.',
        ],
        [
          'MX',
          'hosts that resolve, no CNAME aliases, non-routable addresses, null MX, duplicates and redundancy.',
        ],
        [
          'The rest',
          'A, AAAA, NS, SOA, CAA, DNSSEC, MTA-STS, TLS-RPT, BIMI, misplaced TXT — and a recap of every duplicate.',
        ],
      ],
      howTitle: 'How to read the report',
      how: 'Each check shows a status (compliant, information, warning or error), the records actually published and, for each finding, the explanation and the fix. Errors make a record invalid or ineffective; warnings are risks or bad practice; information is neutral.',
      privacyTitle: 'Privacy',
      privacy:
        'Queries go from your browser to the public Cloudflare and Google resolvers (DNS-over-HTTPS). Nothing is stored on this site.',
      faq: [
        [
          'Why is my SPF "too long" when it fits on one line?',
          'The limit is not about length but about the number of DNS lookups triggered by include, a, mx, ptr, exists and redirect, nested includes included: 10 at most (RFC 7208). Beyond that the SPF is invalid (PermError).',
        ],
        [
          'How do I find my DKIM selector?',
          "Open a message received from your domain, view its headers and look for DKIM-Signature: the s= field holds the selector. Otherwise leave the field empty: the tool tries your provider's selectors, then common names.",
        ],
        [
          'Are two SPF records a problem?',
          'Yes: a domain must publish a single SPF. With two, receivers return a permanent error and SPF fails. Merge them into one.',
        ],
      ],
    },
    related: 'Further reading',
    relatedLinks: [
      'spf-dkim-dmarc-explained',
      'dns-troubleshooting-dig-nslookup-propagation-ttl',
      'email-deliverability-troubleshooting-spam-bounces',
    ],
  },
  messages: {
    'domain.nxdomain': m(
      'The domain does not exist',
      'No record was found for {domain} (NXDOMAIN).',
      'Check the spelling, that the domain is registered and that its name servers answer.',
    ),
    'dns.unavailable': m(
      'Resolvers unreachable',
      'The public DNS resolvers are not answering.',
      'Try again later.',
    ),

    'addr.ok': m('Addresses published', '{v4} IPv4 and {v6} IPv6 address(es).', ''),
    'addr.none': m(
      'No A or AAAA record',
      'The name points to no address: normal for a mail-only domain, blocking for a website.',
      'Add an A (and AAAA) record if the domain must serve a website.',
    ),
    'addr.cname': m(
      'The name is an alias (CNAME)',
      'It points to {target} ({count} alias(es) in the chain).',
      'A CNAME cannot coexist with other records on the same name: at the zone apex prefer A/AAAA or an ALIAS/ANAME from your DNS host.',
    ),
    'addr.duplicate': m(
      'Duplicate address',
      'The address {value} is published more than once.',
      'Remove the duplicate.',
    ),
    'addr.private': m(
      'Non-routable address',
      'The address {value} belongs to a private or reserved range: it cannot be reached from the Internet.',
      "Replace it with the server's public address.",
    ),
    'addr.noIpv6': m(
      'No IPv6 address',
      'The domain has no AAAA record.',
      'Optional but useful: add an AAAA if your host offers IPv6.',
    ),

    'mx.ok': m(
      'MX records are correct',
      '{count} mail server(s), all resolving to a public address.',
      '',
    ),
    'mx.none': m(
      'No MX record',
      '{domain} publishes no mail server: it cannot receive mail (senders then fall back to the A record, which is rarely intended).',
      "Add your mail provider's MX records, or a null MX (0 .) if the domain must not receive mail.",
    ),
    'mx.null': m(
      'Null MX (the domain does not receive mail)',
      'The record "0 ." explicitly states that the domain accepts no mail (RFC 7505).',
      '',
    ),
    'mx.nullMixed': m(
      'Null MX mixed with other MX',
      'A null MX must be the only MX of the domain.',
      'Remove either the null MX or the others.',
    ),
    'mx.single': m(
      'A single MX server',
      'Only one server ({host}) receives mail: if it goes down, senders retry then give up.',
      'If your provider offers one, add a secondary MX with a higher preference number.',
    ),
    'mx.samePriority': m(
      'Several MX with the same priority',
      'Mail is spread across them: normal for load balancing.',
      '',
    ),
    'mx.duplicateHost': m(
      'Duplicate MX host',
      '{host} appears several times among the MX records.',
      'Remove the duplicate.',
    ),
    'mx.cname': m(
      'An MX points to an alias (CNAME)',
      '{host} is an alias to {target}: forbidden for an MX (RFC 2181), some servers will refuse to deliver.',
      "Point the MX directly at the server's real name, which must have an A/AAAA record.",
    ),
    'mx.unresolved': m(
      'MX host not found',
      '{host} has neither an A nor an AAAA record: no mail can be delivered to it.',
      'Fix the MX name, or create the matching A/AAAA records.',
    ),
    'mx.ip': m(
      'MX defined by an IP address',
      '{host} is an IP address: an MX must be a domain name.',
      'Create a name (e.g. mail.yourdomain) with an A record and use it as the MX.',
    ),
    'mx.private': m(
      'MX host on a non-routable address',
      '{host} resolves to a private or reserved address.',
      "Use the server's public address.",
    ),
    'mx.provider': m('Provider recognised', 'The MX records match: {names}.', ''),
    'mx.invalidSyntax': m(
      'Malformed MX',
      '{count} MX record(s) do not follow the "priority host" format.',
      'Fix the value of these records.',
    ),

    'spf.ok': m(
      'SPF is correct',
      'Valid syntax, a single record, {count} DNS lookup(s) out of 10 allowed.',
      '',
    ),
    'spf.missing': m(
      'No SPF record',
      'Without SPF, receivers cannot check that your messages come from authorised servers; they may end up in spam.',
      'Publish a TXT "v=spf1 … -all" listing your sending servers (your mail provider\'s include).',
    ),
    'spf.missingNoMail': m(
      'No SPF (domain without mail)',
      'This domain has no MX. To stop its name being spoofed, publish an SPF that authorises nobody.',
      'TXT "v=spf1 -all"',
    ),
    'spf.multiple': m(
      'Several SPF records',
      '{count} "v=spf1" records are published on {domain}: receivers return a permanent error (PermError) and SPF fails.',
      'Merge them into a single record.',
    ),
    'spf.includeMultiple': m(
      'An include publishes several SPF records',
      '{domain} publishes {count} SPF records: the include is invalid.',
      'Contact the owner of that domain, or do not use this include.',
    ),
    'spf.includeNoRecord': m(
      'Include without an SPF record',
      '{domain} publishes no SPF record: the include fails (PermError).',
      'Fix the included domain name or remove this include.',
    ),
    'spf.includeNxdomain': m(
      'Include to a non-existent domain',
      '{target} (included from {domain}) does not exist.',
      'Fix the name or remove this include.',
    ),
    'spf.loop': m(
      'Loop in the includes',
      '{target} is already being resolved: circular include from {domain}.',
      'Remove the circular reference.',
    ),
    'spf.tooManyLookups': m(
      'More than 10 DNS lookups',
      'The SPF triggers {count} DNS lookups (include, a, mx, ptr, exists, redirect, nested includes included); beyond 10 it is invalid (PermError) and SPF fails.',
      'Remove unnecessary includes, replace a/mx with ip4/ip6 ranges, or "flatten" the SPF (beware: providers\' ranges change).',
    ),
    'spf.nearLimit': m(
      'Close to the 10 DNS lookup limit',
      '{count} lookups out of 10: any change at a provider can push you over the limit.',
      'Simplify the SPF to keep some headroom.',
    ),
    'spf.tooManyVoids': m(
      'Too many lookups with no answer',
      '{count} lookups return nothing (recommended limit: 2): the SPF may be rejected.',
      'Remove mechanisms that point to names with no records.',
    ),
    'spf.voidTerm': m(
      'Mechanism with no result',
      '"{term}" queries {target}, which returns no record.',
      'Fix the name or remove this mechanism.',
    ),
    'spf.partial': m(
      'Partial analysis',
      'The SPF is so deep that the analysis stopped before following everything.',
      '',
    ),
    'spf.provider': m('Providers detected in the SPF', 'The includes match: {names}.', ''),
    'spf.duplicateInclude': m(
      'Include present several times',
      '{target} is included {count} times in the SPF tree: each occurrence costs a DNS lookup.',
      'Keep a single include.',
    ),
    'spf.duplicateTerm': m(
      'Duplicate mechanism',
      '"{term}" appears several times in {domain}.',
      'Remove the duplicate.',
    ),
    'spf.duplicateModifier': m(
      'Duplicate modifier',
      'The "{name}" modifier may appear only once: SPF is invalid (PermError).',
      'Keep a single occurrence.',
    ),
    'spf.overlap': m(
      'Redundant IP ranges',
      '{a} is already covered by {b}.',
      'Remove the redundant range.',
    ),
    'spf.unknownTerm': m(
      'Unknown SPF term',
      '"{term}" is not a valid SPF mechanism or modifier: SPF is invalid (PermError).',
      'Fix the typo. A space splits a term in two; ip4:1.2.3.4 takes no space.',
    ),
    'spf.badSyntax': m(
      'Malformed term',
      '"{term}" does not follow SPF syntax.',
      'Fix this term (e.g. include:example.com, ip4:192.0.2.0/24).',
    ),
    'spf.badDomain': m(
      'Invalid domain name',
      '"{term}" contains an invalid domain name.',
      'Fix the domain name.',
    ),
    'spf.badIp': m(
      'Invalid IP address',
      '"{term}" is not a valid IP address.',
      'Check the address (IPv4 for ip4:, IPv6 for ip6:).',
    ),
    'spf.badCidr': m(
      'Invalid network prefix',
      '"{term}": the prefix is out of range (0–32 for IPv4, 0–128 for IPv6).',
      'Fix the prefix.',
    ),
    'spf.afterAll': m(
      'Mechanisms after "all"',
      '{count} mechanism(s) placed after "all" in {domain} are ignored.',
      'Put "all" last, or remove these mechanisms.',
    ),
    'spf.redirectIgnored': m(
      'redirect ignored',
      'A redirect is ignored when the SPF contains "all".',
      'Keep one or the other.',
    ),
    'spf.noAll': m(
      'No final "all"',
      'Without "all" or redirect, unlisted senders get the "neutral" result: the SPF protects nothing.',
      'End with "-all" (or "~all" while rolling out).',
    ),
    'spf.plusAll': m(
      '"+all": everyone is allowed',
      'This SPF lets any server send for your domain: it is worse than having no SPF.',
      'Replace with "-all" (or "~all").',
    ),
    'spf.neutralAll': m(
      '"?all": no effect',
      'The neutral result is the same as having no SPF.',
      'Use "-all" or "~all".',
    ),
    'spf.softfailAll': m(
      '"~all": soft fail',
      'Unauthorised messages are flagged as suspicious but not rejected. Acceptable, especially with an enforced DMARC.',
      'Move to "-all" once you are sure all your senders are listed.',
    ),
    'spf.hardfailAll': m('"-all": strict policy', 'Unlisted servers fail SPF.', ''),
    'spf.ptr': m(
      'Deprecated ptr mechanism',
      '"ptr" in {domain} is slow, unreliable and discouraged (RFC 7208 §5.5).',
      "Replace it with ip4/ip6 mechanisms or an include. If {domain} is your provider's include, it is up to them to fix it: it does not invalidate your SPF.",
    ),
    'spf.allIp': m(
      'Range covering the whole Internet',
      '"{term}" authorises every address.',
      "Replace it with your servers' real ranges.",
    ),
    'spf.wideRange': m(
      'Very wide range',
      '"{term}" in {domain} authorises a huge range.',
      "Narrow it down to your servers' addresses. If {domain} is your provider's include, that is their choice: it does not invalidate your SPF.",
    ),
    'spf.hostBits': m(
      'Address with host bits',
      '"{term}" in {domain} contains an address that is not the network address: it will be rounded.',
      'Use the network address (e.g. 192.0.2.0/24).',
    ),
    'spf.tooLong': m(
      'Very long record',
      '{length} characters in {domain}: above about 450, the DNS response can exceed a UDP packet and fail at some resolvers.',
      'Simplify the SPF (fewer mechanisms, grouped ranges).',
    ),
    'spf.whitespace': m(
      'Control characters',
      'The SPF contains tabs or line breaks.',
      'Separate terms with plain spaces.',
    ),

    'dkim.ok': m('DKIM found', '{count} selector(s) published with a valid key.', ''),
    'dkim.none': m(
      'No DKIM key found',
      '{count} selectors were tried without success. This does not prove DKIM is absent: your selector may have an unusual name.',
      'Read the selector in the header of a sent message (DKIM-Signature: s=…) and enter it in the field above. Otherwise enable DKIM at your mail provider.',
    ),
    'dkim.selectorMissing': m(
      'Selector not found',
      'Nothing is published under {name}.',
      'Check the selector name, or publish the key provided by your mail service.',
    ),
    'dkim.guess': m('Selectors found by inference', 'Found from your provider: {selectors}.', ''),
    'dkim.cname': m(
      'Delegated keys (CNAME)',
      'Selectors {selectors} are aliases (CNAME) to your provider: it manages the key and its automatic rotation.',
      '',
    ),
    'dkim.goodKey': m(
      'Selector {selector}: {type} key of {bits} bits',
      'Key size meets recommendations.',
      '',
    ),
    'dkim.shortKey': m(
      'Short RSA key (1024 bits)',
      'Selector {selector} uses {bits} bits: considered weak and discouraged.',
      'Generate a 2048-bit key at your mail provider.',
    ),
    'dkim.weakKey': m(
      'RSA key too weak',
      'Selector {selector} uses {bits} bits: receivers may reject it.',
      'Generate a 2048-bit key.',
    ),
    'dkim.keyCorrupt': m(
      'Unreadable or truncated key',
      'The p= value of selector {selector} is not a valid public key: incomplete copy, stray quotes or spaces.',
      'Copy the full key from your mail service. Beyond 255 characters the TXT must be split into several strings.',
    ),
    'dkim.pMissing': m(
      'Key missing (p=)',
      'The record for selector {selector} has no p= tag: it is not a valid DKIM record.',
      'Publish the full public key.',
    ),
    'dkim.revoked': m(
      'Key revoked',
      'Selector {selector} has an empty p= value: the key is revoked and signatures fail.',
      'Normal after a rotation; otherwise publish a new key.',
    ),
    'dkim.keyType': m(
      'Unknown key type',
      'k={value} is not supported (rsa or ed25519).',
      'Use k=rsa or k=ed25519.',
    ),
    'dkim.badVersion': m(
      'Invalid DKIM version',
      'v={value}: the only permitted value is DKIM1.',
      'Fix it to v=DKIM1.',
    ),
    'dkim.versionNotFirst': m(
      'v= is not first',
      'If the v= tag is present it must come first.',
      'Put v=DKIM1 at the start.',
    ),
    'dkim.duplicateTag': m(
      'Duplicate tag',
      'The {name}= tag appears several times in selector {selector}.',
      'Keep a single occurrence.',
    ),
    'dkim.testing': m(
      'Test mode enabled (t=y)',
      'Selector {selector} is in testing: receivers must not apply DKIM failures.',
      'Remove t=y once the setup is validated.',
    ),
    'dkim.strict': m(
      'Selector {selector}: strict mode (t=s)',
      'Subdomains cannot sign with this selector.',
      '',
    ),
    'dkim.sha1': m(
      'SHA-1 only',
      'Selector {selector} allows only sha1, which is obsolete.',
      'Allow sha256 (or remove h=).',
    ),
    'dkim.service': m(
      'Restricted service',
      's={value} does not allow email (email or *).',
      'Use s=email or remove s=.',
    ),
    'dkim.multipleAtSelector': m(
      'Several keys at the same selector',
      '{count} DKIM records are published under {selector}: verifiers cannot tell which one to use.',
      'Keep one record per selector (use another selector for a rotation).',
    ),
    'dkim.sameKey': m(
      'Same key under several selectors',
      'Selectors {selectors} publish the same key: unfinished rotation or duplicate.',
      'Remove the unused selector.',
    ),

    'dmarc.missing': m(
      'No DMARC record',
      'Without DMARC, receivers are not told what to do with messages spoofing {domain}, and you receive no reports.',
      'Publish a TXT on _dmarc.{domain}: "v=DMARC1; p=none; rua=mailto:dmarc@{domain}" to start in monitoring mode.',
    ),
    'dmarc.multiple': m(
      'Several DMARC records',
      '{count} DMARC records: receivers ignore them all.',
      'Keep a single record.',
    ),
    'dmarc.inherited': m(
      'Inherited policy',
      '{domain} has no DMARC of its own: the policy of {org} applies.',
      '',
    ),
    'dmarc.versionFirst': m(
      'v=DMARC1 is not first',
      'The v=DMARC1 tag must open the record, otherwise it is ignored.',
      'Put v=DMARC1 first.',
    ),
    'dmarc.versionCase': m(
      'Version misspelled',
      'v={value}: the expected value is exactly DMARC1.',
      'Fix it to v=DMARC1.',
    ),
    'dmarc.syntax': m(
      'Unreadable fragment',
      '"{part}" is not in the tag=value form.',
      'Fix or remove this fragment; separate tags with semicolons.',
    ),
    'dmarc.pMissing': m(
      'Policy p= missing',
      'Without p= the record is invalid (or treated as p=none if there is a rua).',
      'Add p=none, p=quarantine or p=reject.',
    ),
    'dmarc.pInvalid': m(
      'Invalid policy',
      'p={value} is not valid.',
      'Use none, quarantine or reject.',
    ),
    'dmarc.spInvalid': m(
      'Invalid subdomain policy',
      'sp={value} is not valid.',
      'Use none, quarantine or reject.',
    ),
    'dmarc.spWeaker': m(
      'Subdomains unprotected',
      'sp=none leaves subdomains unprotected while the domain is protected.',
      'Remove sp= to apply the same policy, or use quarantine/reject.',
    ),
    'dmarc.policyNone': m(
      'Policy p=none: monitoring only',
      'Spoofed messages are neither quarantined nor rejected: DMARC does not stop spoofing.',
      'Read the reports, fix your legitimate senders, then move to quarantine and then reject.',
    ),
    'dmarc.policyQuarantine': m(
      'Policy p=quarantine',
      'Failing messages go to spam. An intermediate step.',
      'Move to p=reject once the reports are clean.',
    ),
    'dmarc.policyReject': m(
      'Policy p=reject',
      'Spoofed messages are rejected: maximum protection.',
      '',
    ),
    'dmarc.pctInvalid': m(
      'Invalid pct',
      'pct={value}: an integer from 0 to 100 is expected.',
      'Fix the value.',
    ),
    'dmarc.pctPartial': m(
      'Policy partially applied',
      'pct={value}: the policy only applies to {value}% of messages, and only at servers that still read this tag, removed from the standard in 2026 (RFC 9989).',
      'Remove pct once the setup is validated; for a testing phase, the current standard provides t=y.',
    ),
    'dmarc.adkimInvalid': m(
      'Invalid adkim',
      'adkim={value}: allowed values are r (relaxed) or s (strict).',
      'Fix the value.',
    ),
    'dmarc.aspfInvalid': m(
      'Invalid aspf',
      'aspf={value}: allowed values are r (relaxed) or s (strict).',
      'Fix the value.',
    ),
    'dmarc.strictAlignment': m(
      'Strict alignment ({tag})',
      'The sender domain must match exactly: legitimate subdomains will fail.',
      '',
    ),
    'dmarc.foInvalid': m(
      'Invalid fo',
      'fo={value}: allowed values are 0, 1, d, s (separated by :).',
      'Fix the value.',
    ),
    'dmarc.riInvalid': m(
      'Invalid ri',
      'ri={value}: a strictly positive number of seconds is expected.',
      'Fix the value.',
    ),
    'dmarc.rfInvalid': m(
      'Invalid rf',
      'rf={value}: only afrf is defined.',
      'Use rf=afrf or remove it.',
    ),
    'dmarc.uriInvalid': m(
      'Invalid report address',
      '{tag}={uri}: the address must look like mailto:address@domain.',
      'Fix it (e.g. rua=mailto:dmarc@example.com).',
    ),
    'dmarc.duplicateUri': m(
      'Duplicate report address',
      '{uri} appears several times in {tag}.',
      'Remove the duplicate.',
    ),
    'dmarc.duplicateTag': m(
      'Duplicate tag',
      'The {name}= tag appears several times.',
      'Keep a single occurrence.',
    ),
    'dmarc.unknownTag': m(
      'Unknown tag',
      '{name}= is not a known DMARC tag: it is ignored.',
      'Check for a typo.',
    ),
    'dmarc.noRua': m(
      'No aggregate reports (rua)',
      'You will not know who sends mail on behalf of your domain.',
      'Add rua=mailto:dmarc@your-domain.',
    ),
    'dmarc.rufPrivacy': m(
      'Failure reports (ruf)',
      'Few mailbox providers send these reports, which may contain personal data.',
      '',
    ),
    'dmarc.externalOk': m(
      'External reports authorised',
      "{domain} has authorised receiving this domain's reports.",
      '',
    ),
    'dmarc.externalNotAuthorized': m(
      'Reports to another domain not authorised',
      'Reports to {domain} are ignored: that domain must publish a TXT "v=DMARC1" on {policyDomain}._report._dmarc.{domain}.',
      'Have the owner of {domain} publish that record, or use an address on your own domain.',
    ),

    'txt.none': m('No TXT record', 'No TXT record at the apex.', ''),
    'txt.count': m('{count} TXT record(s)', 'See the list below.', ''),
    'txt.empty': m('Empty TXT', 'A TXT record is empty.', 'Remove it.'),
    'txt.whitespace': m(
      'Spaces around the value',
      'The value "{value}" starts or ends with spaces.',
      'Remove them: they sometimes break validation.',
    ),
    'txt.duplicate': m(
      'Duplicate TXT',
      '"{value}" is published {count} times.',
      'Remove the duplicates.',
    ),
    'txt.dmarcAtApex': m(
      'DMARC published in the wrong place',
      'A DMARC record sits at the apex: it must be on _dmarc.<domain>.',
      'Move it to _dmarc.',
    ),
    'txt.dkimAtApex': m(
      'DKIM published in the wrong place',
      'A DKIM key sits at the apex: it must be on <selector>._domainkey.<domain>.',
      'Move it.',
    ),
    'txt.verification': m(
      'Ownership verifications',
      'Verification tokens detected: {vendors}.',
      '',
    ),

    'ns.ok': m('Name servers are correct', '{count} distinct name servers.', ''),
    'ns.none': m(
      'No name server',
      'The zone returns no NS.',
      'Check the delegation at your registrar.',
    ),
    'ns.single': m(
      'A single name server',
      'At least two distinct name servers are recommended (RFC 2182).',
      'Add a second name server.',
    ),
    'ns.duplicate': m(
      'Duplicate name server',
      '{host} is listed several times.',
      'Remove the duplicate.',
    ),

    'soa.ok': m('SOA is consistent', 'The zone parameters are within usual ranges.', ''),
    'soa.none': m('SOA not found', 'The response contains no SOA record.', ''),
    'soa.expireLow': m(
      'Short expiry timer',
      'expire={value} s: under 7 days; a prolonged outage of the primary makes the zone invalid at secondaries.',
      'Aim for 2 to 4 weeks (1,209,600 to 2,419,200 s).',
    ),
    'soa.minimumHigh': m(
      'High negative TTL',
      'The negative TTL is {value} s: a zone mistake takes long to clear from caches.',
      'Aim for 1 hour to 1 day.',
    ),
    'soa.refreshRetry': m(
      'Refresh shorter than retry',
      'refresh={refresh} s is lower than retry={retry} s.',
      '',
    ),

    'caa.none': m(
      'No CAA record',
      'Any certificate authority may issue a certificate for this domain.',
      'Publish CAA records to limit issuers (e.g. 0 issue "letsencrypt.org").',
    ),
    'caa.present': m('CAA published', 'Allowed issuers: {issuers}.', ''),
    'caa.invalid': m(
      'Unusual CAA',
      '"{value}" has no recognised CAA tag (issue, issuewild, iodef…).',
      'Check the syntax.',
    ),

    'dnssec.validated': m(
      'DNSSEC active and validated',
      'The zone is signed and resolvers validate the signature.',
      '',
    ),
    'dnssec.notValidated': m(
      'DNSSEC declared but not validated',
      'A DS record exists, but the resolver did not confirm validation.',
      'Check that the zone keys match the DS published at the registry.',
    ),
    'dnssec.unsigned': m(
      'DNSSEC not enabled',
      'The domain is not signed: DNS answers are not cryptographically authenticated.',
      'Optional; enable it at your DNS host and registrar if you wish.',
    ),

    'mtasts.ok': m(
      'MTA-STS published',
      'Policy identifier: {id}.',
      'The policy itself (https://mta-sts.<domain>/.well-known/mta-sts.txt) cannot be checked from a browser.',
    ),
    'mtasts.none': m(
      'MTA-STS not configured',
      'Optional: MTA-STS enforces TLS encryption of inbound mail.',
      '',
    ),
    'mtasts.invalid': m(
      'Invalid MTA-STS',
      'The record must contain v=STSv1 and an alphanumeric id= (32 characters max).',
      'Fix the _mta-sts TXT.',
    ),
    'mtasts.multiple': m(
      'Several MTA-STS records',
      '{count} records: behaviour is undefined.',
      'Keep a single one.',
    ),
    'tlsrpt.ok': m('TLS-RPT published', 'Valid report address.', ''),
    'tlsrpt.none': m(
      'TLS-RPT not configured',
      'Optional: receives reports on mail encryption failures.',
      '',
    ),
    'tlsrpt.invalid': m(
      'Invalid TLS-RPT',
      'The record must contain v=TLSRPTv1 and rua=mailto:… or rua=https://…',
      'Fix the _smtp._tls TXT.',
    ),
    'bimi.ok': m('BIMI published', 'Logo and DMARC policy are compliant.', ''),
    'bimi.none': m('BIMI not configured', 'Optional: shows your logo in some mailboxes.', ''),
    'bimi.invalid': m(
      'Invalid BIMI',
      'A single record with l=https://….svg is required.',
      'Fix the default._bimi TXT.',
    ),
    'bimi.needsDmarc': m(
      'BIMI without enforced DMARC',
      'BIMI requires DMARC at quarantine or reject with pct=100.',
      'Tighten your DMARC.',
    ),
  },
};

export const DNS_TOOL = { fr, en };
