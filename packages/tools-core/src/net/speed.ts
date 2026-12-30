// Test de débit : séquences de mesures et lecture du résultat (le moteur de mesure est @cloudflare/speedtest, voir ADR 0021).

export const SPEED_ORIGIN = 'https://speed.cloudflare.com';

export type SpeedMode = 'full' | 'light';
export type SpeedStep =
  | { type: 'latency'; numPackets: number }
  | { type: 'download' | 'upload'; bytes: number; count: number; bypassMinDuration?: boolean };

/** Tailles croissantes : dans chaque sens, le moteur s'arrête à la première série dont une requête dure une seconde. */
export const SPEED_PLANS: Record<SpeedMode, SpeedStep[]> = {
  full: [
    { type: 'latency', numPackets: 1 },
    { type: 'download', bytes: 1e5, count: 1, bypassMinDuration: true },
    { type: 'latency', numPackets: 20 },
    { type: 'download', bytes: 1e6, count: 6 },
    { type: 'download', bytes: 1e7, count: 4 },
    { type: 'download', bytes: 2.5e7, count: 4 },
    { type: 'download', bytes: 1e8, count: 2 },
    { type: 'upload', bytes: 1e6, count: 4 },
    { type: 'upload', bytes: 1e7, count: 4 },
    { type: 'upload', bytes: 2.5e7, count: 3 },
  ],
  light: [
    { type: 'latency', numPackets: 1 },
    { type: 'download', bytes: 1e5, count: 1, bypassMinDuration: true },
    { type: 'latency', numPackets: 10 },
    { type: 'download', bytes: 1e6, count: 6 },
    { type: 'upload', bytes: 1e5, count: 4 },
    { type: 'upload', bytes: 1e6, count: 3 },
  ],
};

/** Données échangées au plus, en mégaoctets : annoncé avant le test. */
export const planMegabytes = (mode: SpeedMode): number =>
  Math.ceil(
    SPEED_PLANS[mode].reduce((sum, s) => sum + (s.type === 'latency' ? 0 : s.bytes * s.count), 0) /
      1e6,
  );

/** Hausse de la latence quand la ligne est occupée (« bufferbloat »), en millisecondes ; null sans mesure en charge. */
export function loadedIncrease(
  idle: number | undefined,
  ...loaded: (number | undefined)[]
): number | null {
  const known = loaded.filter((ms) => ms !== undefined);
  return idle === undefined || known.length === 0 ? null : Math.max(0, Math.max(...known) - idle);
}

export type LoadLevel = 'steady' | 'noticeable' | 'strong';
export const loadLevel = (increaseMs: number): LoadLevel =>
  increaseMs < 30 ? 'steady' : increaseMs < 100 ? 'noticeable' : 'strong';
