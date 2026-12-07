// Générateur d'expressions régulières : modèles courants (adresse e-mail, IPv4, téléphone français…) et construction
// d'une expression à partir d'exemples. Le site rédige les libellés (FR/EN) à partir des identifiants.

export interface RegexPreset {
  id: string;
  /** Cœur de l'expression, sans ancres. */
  core: string;
  /** Drapeaux propres au modèle (ex. « i »). */
  flags: string;
  /** Le modèle n'a de sens que pour valider une valeur entière (lookaheads sur toute la chaîne). */
  validateOnly?: boolean;
  /** Exemples acceptés et refusés (vérifiés par les tests, affichés par le site). */
  valid: string[];
  invalid: string[];
}

const OCTET = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';

export const PRESETS: RegexPreset[] = [
  {
    id: 'email',
    core: "[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,}",
    flags: '',
    valid: ['prenom.nom@exemple.fr', 'support+ticket@sous.domaine.com'],
    invalid: ['@exemple.fr', 'nom@exemple', 'nom @exemple.fr'],
  },
  {
    id: 'url',
    core: 'https?://[A-Za-z0-9.-]+(?::\\d{1,5})?(?:/[^\\s]*)?',
    flags: 'i',
    valid: ['https://grichard.eu/outils/', 'http://exemple.fr:8080/page?id=3'],
    invalid: ['ftp://exemple.fr', 'https://', 'exemple.fr'],
  },
  {
    id: 'domain',
    core: '(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,63}',
    flags: 'i',
    valid: ['exemple.fr', 'mail.sous-domaine.exemple.com'],
    invalid: ['-exemple.fr', 'exemple', 'exemple..fr'],
  },
  {
    id: 'ipv4',
    core: `(?:${OCTET}\\.){3}${OCTET}`,
    flags: '',
    valid: ['192.168.1.10', '8.8.8.8', '255.255.255.0'],
    invalid: ['256.1.1.1', '1.2.3', '01.2.3.4.5'],
  },
  {
    id: 'cidr',
    core: `(?:${OCTET}\\.){3}${OCTET}/(?:3[0-2]|[12]?\\d)`,
    flags: '',
    valid: ['10.0.0.0/8', '192.168.1.0/24'],
    invalid: ['192.168.1.0/33', '192.168.1.0'],
  },
  {
    id: 'mac',
    core: '(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}',
    flags: '',
    valid: ['00:1A:2B:3C:4D:5E', '00-1a-2b-3c-4d-5e'],
    invalid: ['00:1A:2B:3C:4D', '00:1A:2B:3C:4D:5G'],
  },
  {
    id: 'date-iso',
    core: '\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])',
    flags: '',
    valid: ['2026-12-07', '2027-03-15'],
    invalid: ['2026-13-01', '2026-12-32', '07/12/2026'],
  },
  {
    id: 'date-fr',
    core: '(?:0[1-9]|[12]\\d|3[01])/(?:0[1-9]|1[0-2])/\\d{4}',
    flags: '',
    valid: ['07/12/2026', '31/01/2027'],
    invalid: ['32/01/2027', '7/12/2026', '2026-12-07'],
  },
  {
    id: 'time',
    core: '(?:[01]\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?',
    flags: '',
    valid: ['08:30', '23:59:59'],
    invalid: ['24:00', '8:30', '12:60'],
  },
  {
    id: 'phone-fr',
    core: '(?:\\+33 ?|0)[1-9](?:[ .-]?\\d{2}){4}',
    flags: '',
    valid: ['06 12 34 56 78', '+33 6 12 34 56 78', '0123456789', '01.23.45.67.89'],
    invalid: ['00 12 34 56 78', '06 12 34 56', '+33 06 12 34 56 78'],
  },
  {
    id: 'postcode-fr',
    core: '(?:0[1-9]|[1-8]\\d|9[0-8])\\d{3}',
    flags: '',
    valid: ['75001', '20000', '97400'],
    invalid: ['00123', '1234', '99000'],
  },
  {
    id: 'siret',
    core: '\\d{3} ?\\d{3} ?\\d{3} ?\\d{5}',
    flags: '',
    valid: ['73282932000074', '732 829 320 00074'],
    invalid: ['7328293200007', '732-829-320-00074'],
  },
  {
    id: 'iban-fr',
    core: 'FR\\d{2}(?: ?[A-Z0-9]{4}){5} ?[A-Z0-9]{3}',
    flags: '',
    valid: ['FR7630006000011234567890189', 'FR76 3000 6000 0112 3456 7890 189'],
    invalid: ['FR76 3000 6000 0112 3456 7890', 'DE89370400440532013000'],
  },
  {
    id: 'uuid',
    core: '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}',
    flags: 'i',
    valid: ['3f2b8c1e-9a4d-4f6b-8e2a-1c5d7f9b0a3e', '01890A5D-AC96-774B-BCCE-B302099A8057'],
    invalid: ['3f2b8c1e-9a4d-4f6b-8e2a', '3f2b8c1e9a4d4f6b8e2a1c5d7f9b0a3e'],
  },
  {
    id: 'hex-color',
    core: '#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})',
    flags: '',
    valid: ['#fff', '#7c3aed', '#7c3aedcc'],
    invalid: ['#ff', '7c3aed', '#7c3aedc'],
  },
  {
    id: 'slug',
    core: '[a-z0-9]+(?:-[a-z0-9]+)*',
    flags: '',
    valid: ['fin-support-windows-10', 'outil2'],
    invalid: ['Fin-Support', 'double--tiret', '-debut'],
  },
  {
    id: 'semver',
    core: '(?:0|[1-9]\\d*)\\.(?:0|[1-9]\\d*)\\.(?:0|[1-9]\\d*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?',
    flags: '',
    valid: ['2.4.71', '1.0.0-rc.1', '3.2.1+build.5'],
    invalid: ['2.4', '01.2.3', 'v2.4.71'],
  },
  {
    id: 'windows-path',
    core: '[A-Za-z]:\\\\(?:[^\\\\/:*?"<>|\\r\\n]+\\\\)*[^\\\\/:*?"<>|\\r\\n]*',
    flags: '',
    valid: ['C:\\Users\\Public\\rapport.pdf', 'D:\\'],
    invalid: ['C:/Users/rapport.pdf', 'Users\\Public', 'C:\\dossier\\fich?er.txt'],
  },
  {
    id: 'password',
    core: '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{12,}',
    flags: '',
    validateOnly: true,
    valid: ['Correct-Cheval-42', 'Tr0mbone!Agrafe'],
    invalid: ['motdepasse', 'Court-1', 'SansChiffre!!!'],
  },
];

export type PresetMode = 'validate' | 'search';

/** Expression complète d'un modèle : ancrée pour valider une valeur, sans ancres (et globale) pour chercher dans un texte. */
export function presetPattern(
  preset: RegexPreset,
  mode: PresetMode,
): { pattern: string; flags: string } {
  if (mode === 'validate' || preset.validateOnly) {
    return { pattern: `^${preset.core}$`, flags: preset.flags };
  }
  return { pattern: preset.core, flags: `g${preset.flags}` };
}

// --- Construction à partir d'exemples ---

type Kind = 'digit' | 'letter' | 'alnum' | 'space' | 'char';

interface Run {
  kind: Kind;
  /** Caractères vus dans cette position (tous exemples confondus). */
  chars: Set<string>;
  min: number;
  max: number;
}

export type InferStrategy = 'aligned' | 'alnum' | 'charset';

export interface Inferred {
  pattern: string;
  flags: string;
  strategy: InferStrategy;
}

const isDigit = (c: string) => c >= '0' && c <= '9';
const isLetter = (c: string) => /\p{L}/u.test(c);

function kindOf(c: string, alnum: boolean): Kind {
  if (isDigit(c)) return alnum ? 'alnum' : 'digit';
  if (isLetter(c)) return alnum ? 'alnum' : 'letter';
  if (/\s/.test(c)) return 'space';
  return 'char';
}

/** Découpe un exemple en suites de même nature ; un caractère « autre » forme une suite avec ses répétitions identiques. */
function runs(example: string, alnum: boolean): { kind: Kind; text: string }[] {
  const out: { kind: Kind; text: string }[] = [];
  for (const c of example) {
    const kind = kindOf(c, alnum);
    const last = out[out.length - 1];
    if (last && last.kind === kind && (kind !== 'char' || last.text.endsWith(c))) last.text += c;
    else out.push({ kind, text: c });
  }
  return out;
}

/** Aligne les suites de tous les exemples ; null si leur structure diffère. */
function align(examples: string[], alnum: boolean): Run[] | null {
  const all = examples.map((e) => runs(e, alnum));
  const first = all[0]!;
  if (all.some((r) => r.length !== first.length)) return null;
  const merged: Run[] = [];
  for (let i = 0; i < first.length; i++) {
    const column = all.map((r) => r[i]!);
    if (column.some((r) => r.kind !== first[i]!.kind)) return null;
    const lengths = column.map((r) => [...r.text].length);
    merged.push({
      kind: first[i]!.kind,
      chars: new Set(column.flatMap((r) => [...r.text])),
      min: Math.min(...lengths),
      max: Math.max(...lengths),
    });
  }
  return merged;
}

const escapeInClass = (c: string) => (/[\\\][^-]/.test(c) ? `\\${c}` : c);
const escapeOutside = (c: string) => (/[.*+?^${}()|[\]\\/]/.test(c) ? `\\${c}` : c);

/** Classe la plus étroite qui couvre les caractères vus : 0-9, a-z, A-Z, \p{L} (lettres accentuées), plus les autres. */
function classFor(chars: Set<string>): { source: string; unicode: boolean } {
  const list = [...chars];
  const parts: string[] = [];
  let unicode = false;
  const others: string[] = [];
  if (list.some((c) => isLetter(c) && !/[A-Za-z]/.test(c))) {
    parts.push('\\p{L}');
    unicode = true;
  } else {
    if (list.some((c) => /[A-Z]/.test(c))) parts.push('A-Z');
    if (list.some((c) => /[a-z]/.test(c))) parts.push('a-z');
  }
  if (list.some(isDigit)) parts.push('0-9');
  for (const c of list) {
    if (!isDigit(c) && !isLetter(c)) others.push(c);
  }
  const body = [...parts, ...others.sort().map(escapeInClass)].join('');
  if (body === '0-9') return { source: '\\d', unicode };
  return { source: `[${body}]`, unicode };
}

function quantifier(min: number, max: number, exact: boolean): string {
  if (!exact) return max > 1 || min !== max ? '+' : '';
  if (min === max) return min === 1 ? '' : `{${min}}`;
  return min === 0 ? `{0,${max}}` : `{${min},${max}}`;
}

/**
 * Expression qui accepte tous les exemples, aussi précise que possible :
 * 1. même structure (chiffres, lettres, séparateurs à la même place) : une classe par position, longueurs observées ;
 * 2. sinon, lettres et chiffres confondus ;
 * 3. sinon, une seule classe avec tous les caractères vus et la plage de longueurs.
 * `exact` : longueurs observées ({n} ou {min,max}) ; sinon « + » (une ou plusieurs fois).
 */
export function inferFromExamples(
  examples: string[],
  { exact = true, anchors = true }: { exact?: boolean; anchors?: boolean } = {},
): Inferred | null {
  const list = examples.filter((e) => e !== '');
  if (list.length === 0) return null;
  const wrap = (core: string) => (anchors ? `^${core}$` : core);

  for (const [alnum, strategy] of [
    [false, 'aligned'],
    [true, 'alnum'],
  ] as const) {
    const aligned = align(list, alnum);
    if (!aligned) continue;
    let unicode = false;
    const core = aligned
      .map((run) => {
        if (run.kind === 'char' && run.chars.size === 1) {
          return escapeOutside([...run.chars][0]!) + quantifier(run.min, run.max, exact);
        }
        if (run.kind === 'space' && run.chars.size === 1 && run.chars.has(' ')) {
          return ' ' + quantifier(run.min, run.max, exact);
        }
        const cls = run.kind === 'space' ? { source: '\\s', unicode: false } : classFor(run.chars);
        unicode ||= cls.unicode;
        return cls.source + quantifier(run.min, run.max, exact);
      })
      .join('');
    return { pattern: wrap(core), flags: unicode ? 'u' : '', strategy };
  }

  const chars = new Set(list.flatMap((e) => [...e]));
  const lengths = list.map((e) => [...e].length);
  const cls = classFor(chars);
  const min = Math.min(...lengths);
  const max = Math.max(...lengths);
  return {
    pattern: wrap(cls.source + (exact ? quantifier(min, max, true) || '' : '+')),
    flags: cls.unicode ? 'u' : '',
    strategy: 'charset',
  };
}
