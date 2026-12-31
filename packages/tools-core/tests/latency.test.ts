import { describe, expect, it } from 'vitest';
import {
  distinctTargets,
  LATENCY_TARGETS,
  latencyLevel,
  latencyStats,
  measureLatency,
  runLatency,
  type LatencyTarget,
} from '../src/net/latency';
import { loadedIncrease, loadLevel, planMegabytes } from '../src/net/speed';

const target: LatencyTarget = { id: 'x', group: 'sites', name: 'X', url: 'https://x.example/' };
/** Faux réseau : chaque appel avance l'horloge de la durée donnée, ou échoue (null). */
function network(durations: (number | null)[]) {
  let clock = 0;
  let calls = 0;
  const fetchImpl = (async () => {
    const ms = durations[calls++];
    if (ms === null || ms === undefined) throw new TypeError('réseau');
    clock += ms;
    return new Response(null);
  }) as typeof fetch;
  return { fetchImpl, now: () => clock, calls: () => calls };
}

describe('statistiques de latence', () => {
  it('médiane, moyenne, extrêmes et gigue (dans l’ordre des mesures)', () => {
    expect(latencyStats([10, 30, 20, 100])).toEqual({
      median: 25,
      average: 40,
      min: 10,
      max: 100,
      jitter: (20 + 10 + 80) / 3,
    });
    expect(latencyStats([7])).toMatchObject({ median: 7, jitter: 0 });
    expect(latencyStats([])).toBeNull();
  });

  it('niveaux aux bornes', () => {
    expect([50, 51, 100, 101].map(latencyLevel)).toEqual(['low', 'medium', 'medium', 'high']);
  });
});

describe('mesure', () => {
  it('écarte la première requête, qui ouvre la connexion', async () => {
    const net = network([300, 20, 22, 24]);
    const result = await measureLatency(target, { ...net, count: 3 });
    expect(result).toMatchObject({ failed: 0, sent: 3, stats: { median: 22, max: 24 } });
  });

  it('compte les échecs isolés et abandonne un serveur injoignable après deux essais', async () => {
    expect(
      await measureLatency(target, { ...network([300, 20, null, 24]), count: 3 }),
    ).toMatchObject({ failed: 1, sent: 3, stats: { min: 20, max: 24 } });
    const dead = network([]);
    expect(await measureLatency(target, dead)).toMatchObject({ stats: null, sent: 0 });
    expect(dead.calls()).toBe(2);
  });

  it('cesse après trois échecs de suite', async () => {
    const net = network([300, 20, null, null, null]);
    expect(await measureLatency(target, net)).toMatchObject({ failed: 3, sent: 4 });
  });

  it('s’arrête quand le visiteur interrompt le test', async () => {
    const controller = new AbortController();
    const seen: string[] = [];
    const targets = ['a', 'b', 'c'].map((id) => ({ ...target, id }));
    const run = runLatency(
      targets,
      (r) => {
        seen.push(r.id);
        controller.abort();
      },
      { ...network(Array(50).fill(5)), count: 2, concurrency: 1, signal: controller.signal },
    );
    await expect(run).rejects.toThrow();
    expect(seen).toEqual(['a']);
  });

  it('mesure une seule fois un serveur présent dans plusieurs groupes', () => {
    const distinct = distinctTargets(LATENCY_TARGETS);
    expect(distinct.length).toBeLessThan(LATENCY_TARGETS.length);
    expect(new Set(distinct.map((t) => t.url)).size).toBe(distinct.length);
  });

  it('la liste a des identifiants uniques et des adresses HTTPS', () => {
    expect(new Set(LATENCY_TARGETS.map((t) => t.id)).size).toBe(LATENCY_TARGETS.length);
    for (const { url } of LATENCY_TARGETS) expect(new URL(url).protocol).toBe('https:');
  });
});

describe('test de débit', () => {
  it('annonce le volume maximal de chaque mode', () => {
    expect(planMegabytes('full')).toBe(466);
    expect(planMegabytes('light')).toBe(10);
  });

  it('hausse de latence en charge', () => {
    expect(loadedIncrease(20, 45, 130)).toBe(110);
    expect(loadedIncrease(20, 15)).toBe(0);
    expect(loadedIncrease(20, undefined)).toBeNull();
    expect(loadedIncrease(undefined, 30)).toBeNull();
    expect([29, 30, 99, 100].map(loadLevel)).toEqual([
      'steady',
      'noticeable',
      'noticeable',
      'strong',
    ]);
  });
});
