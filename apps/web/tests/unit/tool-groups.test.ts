import { describe, expect, it } from 'vitest';
import {
  MEASURE_TOOLS,
  MENU_TOOLS,
  RESOLVER_TOOLS,
  SERVER_TOOLS,
  TOOL_GROUPS,
  TOOL_TASKS,
} from '../../src/tools/hub';
import { TOOLS } from '../../src/tools/registry';

const ids = TOOLS.map((t) => t.id as string);

describe('catégories de la page Outils', () => {
  it('chaque outil du registre figure dans un seul groupe, et aucun groupe ne cite un outil inconnu', () => {
    const grouped = TOOL_GROUPS.flatMap((g) => [...g.tools]);
    expect([...grouped].sort()).toEqual([...ids].sort());
  });

  it('chaque besoin fréquent, outil serveur ou outil du menu renvoie à un outil du registre', () => {
    for (const task of TOOL_TASKS) expect(ids).toContain(task.tool);
    for (const id of [...SERVER_TOOLS, ...RESOLVER_TOOLS, ...MEASURE_TOOLS, ...MENU_TOOLS])
      expect(ids).toContain(id);
  });
});
