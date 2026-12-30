// Test de latence depuis le navigateur : une page web ne peut pas envoyer d'ICMP (« ping »), on chronomètre donc de petites requêtes HTTPS
// sur une connexion déjà ouverte. Réponses opaques (mode no-cors) : seul le temps est lu, jamais le contenu.

export type LatencyGroup = 'sites' | 'regions' | 'games';
export interface LatencyTarget {
  id: string;
  group: LatencyGroup;
  /** Nom propre ; pour une région, le code du fournisseur (le nom du lieu est dans les textes du site). */
  name: string;
  url: string;
}

const site = (group: LatencyGroup, id: string, name: string, url: string): LatencyTarget => ({
  id,
  group,
  name,
  url,
});
const aws = (region: string): LatencyTarget => ({
  id: region,
  group: 'regions',
  name: region,
  url: `https://dynamodb.${region}.amazonaws.com/ping`,
});

/** Liste fermée : chaque origine figure aussi dans la CSP (MEASURE_ORIGINS de apps/web/scripts/lib/htaccess.mjs, vérifié par un test) ;
 * les adresses ne redirigent pas vers une autre origine, ce que la CSP bloquerait. */
export const LATENCY_TARGETS: readonly LatencyTarget[] = [
  site('sites', 'google', 'Google', 'https://www.google.com/generate_204'),
  site('sites', 'youtube', 'YouTube', 'https://www.youtube.com/generate_204'),
  site('sites', 'amazon', 'Amazon.fr', 'https://www.amazon.fr/favicon.ico'),
  site('sites', 'cloudflare', 'Cloudflare', 'https://www.cloudflare.com/cdn-cgi/trace'),
  site('sites', 'microsoft', 'Microsoft', 'https://www.microsoft.com/favicon.ico'),
  site('sites', 'apple', 'Apple', 'https://www.apple.com/favicon.ico'),
  site('sites', 'netflix', 'Netflix', 'https://www.netflix.com/robots.txt'),
  site('sites', 'github', 'GitHub', 'https://github.com/robots.txt'),
  site('sites', 'discord', 'Discord', 'https://discord.com/robots.txt'),
  ...[
    'eu-west-3',
    'eu-central-1',
    'eu-west-2',
    'eu-west-1',
    'eu-north-1',
    'us-east-1',
    'us-east-2',
    'us-west-2',
    'sa-east-1',
    'ap-south-1',
    'ap-southeast-1',
    'ap-northeast-1',
    'ap-southeast-2',
  ].map(aws),
  site('games', 'steam', 'Steam', 'https://store.steampowered.com/robots.txt'),
  site('games', 'riot', 'Riot Games (EUW)', 'https://euw1.api.riotgames.com/'),
  site('games', 'battlenet', 'Battle.net (Europe)', 'https://eu.battle.net/robots.txt'),
  site('games', 'ubisoft', 'Ubisoft', 'https://public-ubiservices.ubi.com/'),
  site('games', 'xbox', 'Xbox', 'https://www.xbox.com/favicon.ico'),
  site('games', 'playstation', 'PlayStation', 'https://www.playstation.com/favicon.ico'),
  site('games', 'nintendo', 'Nintendo', 'https://www.nintendo.com/favicon.ico'),
  site('games', 'roblox', 'Roblox', 'https://www.roblox.com/favicon.ico'),
];

export interface LatencyStats {
  median: number;
  average: number;
  min: number;
  max: number;
  /** Écart moyen entre deux mesures consécutives. */
  jitter: number;
}

export function latencyStats(samples: readonly number[]): LatencyStats | null {
  if (samples.length === 0) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  const sum = (list: readonly number[]) => list.reduce((total, n) => total + n, 0);
  const gaps = samples.slice(1).map((value, i) => Math.abs(value - samples[i]!));
  return {
    median: sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2,
    average: sum(samples) / samples.length,
    min: sorted[0]!,
    max: sorted.at(-1)!,
    jitter: gaps.length ? sum(gaps) / gaps.length : 0,
  };
}

export type LatencyLevel = 'low' | 'medium' | 'high';
export const latencyLevel = (ms: number): LatencyLevel =>
  ms <= 50 ? 'low' : ms <= 100 ? 'medium' : 'high';

export interface LatencyResult {
  id: string;
  stats: LatencyStats | null;
  /** Requêtes sans réponse, sur `sent` envoyées (ouverture de connexion non comprise). */
  failed: number;
  sent: number;
}

export interface LatencyOptions {
  signal?: AbortSignal;
  /** Mesures par serveur, en plus de la première requête (qui ouvre la connexion et n'est pas comptée). */
  count?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export const LATENCY_COUNT = 10;
const TIMEOUT_MS = 4000;

export async function measureLatency(
  target: LatencyTarget,
  {
    signal,
    count = LATENCY_COUNT,
    timeoutMs = TIMEOUT_MS,
    fetchImpl = fetch,
    now = () => performance.now(),
  }: LatencyOptions = {},
): Promise<LatencyResult> {
  const once = async (): Promise<number | null> => {
    signal?.throwIfAborted();
    const timeout = AbortSignal.timeout(timeoutMs);
    const start = now();
    try {
      await fetchImpl(target.url, {
        mode: 'no-cors',
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      return now() - start;
    } catch {
      signal?.throwIfAborted();
      return null;
    }
  };

  // Ouverture de la connexion (DNS, TCP, TLS). Deux échecs de suite : le serveur est injoignable ou bloqué, inutile d'insister.
  if ((await once()) === null && (await once()) === null)
    return { id: target.id, stats: null, failed: 0, sent: 0 };

  const samples: number[] = [];
  let failed = 0;
  let inARow = 0;
  while (samples.length + failed < count && inARow < 3) {
    const ms = await once();
    if (ms === null) {
      failed += 1;
      inARow += 1;
    } else {
      samples.push(ms);
      inARow = 0;
    }
  }
  return { id: target.id, stats: latencyStats(samples), failed, sent: samples.length + failed };
}

/** Mesure une liste de serveurs, quelques-uns à la fois : tous ensemble, ils se ralentiraient et fausseraient le résultat. */
export async function runLatency(
  targets: readonly LatencyTarget[],
  onResult: (result: LatencyResult) => void,
  { concurrency = 3, ...options }: LatencyOptions & { concurrency?: number } = {},
): Promise<void> {
  const queue = [...targets];
  const worker = async () => {
    for (let target = queue.shift(); target; target = queue.shift())
      onResult(await measureLatency(target, options));
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, worker));
}
