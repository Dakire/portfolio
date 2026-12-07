import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { CheckStatus, ServerCheck } from '../../../src/tools/server/types';
import { WRITERS, describeCheck, describeKey } from '../../../src/tools/tls/checks';

// Identifiants des contrôles du serveur, lus dans ChainInspector.php : aucun contrôle ne doit s'afficher sans texte.
const php = readFileSync('../api/src/Tls/ChainInspector.php', 'utf-8');
const serverIds = [...new Set([...php.matchAll(/\$this->add\('([a-z0-9_]+)'/g)].map((m) => m[1]!))];

describe('vérificateur P-256 : rédaction des contrôles', () => {
  it('chaque contrôle du serveur est rédigé, et rien de plus', () => {
    expect(serverIds.length).toBeGreaterThanOrEqual(6);
    expect(Object.keys(WRITERS).sort()).toEqual([...serverIds].sort());
  });

  it('chaque contrôle a un titre et une correction, dans les deux langues', () => {
    for (const id of serverIds) {
      for (const lang of ['fr', 'en'] as const) {
        for (const status of ['pass', 'warn', 'fail', 'info'] as CheckStatus[]) {
          const check: ServerCheck = {
            id,
            category: 'chain',
            severity: 'important',
            status,
            data: {},
          };
          const d = describeCheck(check, lang);
          expect(d.title, `${id} ${lang} ${status}`).not.toBe('');
          expect(`${d.title} ${d.detail}`, `${id} ${lang} ${status}`).not.toContain('undefined');
          expect(d.fix, `${id} ${lang}`).not.toBe('');
        }
      }
    }
  });

  it('reprend les autorités en cause et la racine', () => {
    const check: ServerCheck = {
      id: 'ca_p256',
      category: 'chrome',
      severity: 'critical',
      status: 'fail',
      data: {
        cas: ['WE2'],
        viaRoot: true,
        root: 'Amazon Root CA 3',
        deadline: '2027-03-15T00:00:00Z',
        leafNotAfter: '2027-06-01T00:00:00Z',
        leafExpiresBefore: false,
      },
    };
    const d = describeCheck(check, 'fr');
    expect(d.detail).toContain('WE2 · racine Amazon Root CA 3');
    expect(d.detail).toContain('encore valable le 15 mars 2027');
    expect(describeCheck(check, 'en').detail).toContain('still valid on 15 March 2027');
  });

  it('décrit les clés', () => {
    expect(describeKey({ type: 'EC', bits: 384, curve: 'P-384' }, 'fr')).toBe('ECDSA P-384');
    expect(describeKey({ type: 'RSA', bits: 2048, curve: null }, 'en')).toBe('RSA 2048 bits');
  });
});
