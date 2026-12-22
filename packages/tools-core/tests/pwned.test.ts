import { describe, expect, it, vi } from 'vitest';
import { countInRange, pwnedCount, sha1Hex } from '../src/pwned.js';

// SHA-1 de « password » : 5BAA6 1E4C9B93F3F0682250B6CF8331B7EE68FD8
const SUFFIX = '1E4C9B93F3F0682250B6CF8331B7EE68FD8';
const OTHER = '0'.repeat(35);
const reply = (body: string, status = 200) =>
  vi.fn<typeof fetch>(async () => new Response(body, { status }));

describe('Pwned Passwords', () => {
  it('calcule l’empreinte SHA-1, accents compris', async () => {
    expect(await sha1Hex('password')).toBe(`5BAA6${SUFFIX}`);
    expect(await sha1Hex('été')).toMatch(/^[0-9A-F]{40}$/);
  });

  it('n’envoie que les 5 premiers caractères de l’empreinte, sans cookie ni référent', async () => {
    const fetcher = reply(`${OTHER}:3\r\n${SUFFIX}:42`);
    expect(await pwnedCount('password', { fetcher })).toBe(42);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe('https://api.pwnedpasswords.com/range/5BAA6');
    expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
    expect(init?.body).toBeUndefined();
    expect(JSON.stringify(init)).not.toContain('password');
  });

  it('distingue absent, ligne factice et présent', () => {
    expect(countInRange(`${OTHER}:3`, SUFFIX)).toBe(0);
    expect(countInRange(`${SUFFIX}:0`, SUFFIX)).toBe(0);
    expect(countInRange(`${SUFFIX.toLowerCase()}:7`, SUFFIX)).toBe(7);
  });

  it('une panne ou une réponse étrangère est une erreur, jamais « absent des fuites »', async () => {
    await expect(pwnedCount('password', { fetcher: reply('', 503) })).rejects.toThrow('503');
    await expect(
      pwnedCount('password', { fetcher: reply('<html>Portail</html>') }),
    ).rejects.toThrow();
    await expect(pwnedCount('password', { fetcher: reply('') })).rejects.toThrow();
  });
});
