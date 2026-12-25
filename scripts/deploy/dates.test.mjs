// Tests des dates de livraison : node --test scripts/deploy
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { dateFiles } from './dates.mjs';

describe('dates des fichiers livrés', () => {
  let dir;
  const put = async (file, content) => {
    const path = join(dir, 'release', file);
    await mkdir(join(path, '..'), { recursive: true });
    await writeFile(path, content);
  };
  const date = async (file) => (await stat(join(dir, 'release', file))).mtimeMs / 1000;
  const run = (from, to, now) =>
    dateFiles(join(dir, 'release'), join(dir, from), join(dir, to), now);

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'dates-'));
    await put('www/index.html', 'a');
    await put('www/.htaccess', 'h');
    await put('app/api/vendor/lib.php', 'v1');
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('première livraison : tout est neuf', async () => {
    const result = await run('absente.json', '1.json', 1000);
    assert.deepEqual(result, { total: 3, changed: 3, removed: 0, vendorChanged: true });
    assert.equal(await date('www/index.html'), 1000);
  });

  it('un fichier inchangé garde sa date, un fichier modifié prend la date du jour', async () => {
    await run('absente.json', '1.json', 1000);
    await put('www/index.html', 'b'); // même taille : seule la date le distingue
    await put('www/.htaccess', 'h');
    const result = await run('1.json', '2.json', 2000);
    assert.deepEqual(result, { total: 3, changed: 1, removed: 0, vendorChanged: false });
    assert.equal(await date('www/index.html'), 2000);
    assert.equal(await date('www/.htaccess'), 1000);
    const list = JSON.parse(await readFile(join(dir, '2.json'), 'utf-8'));
    assert.equal(list.files['www/index.html'][1], 2000);
  });

  it('vendor/ est signalé modifié pour un ajout, un changement ou un retrait', async () => {
    await run('absente.json', '1.json', 1000);
    await put('app/api/vendor/lib.php', 'v2');
    assert.equal((await run('1.json', '2.json', 2000)).vendorChanged, true);
    await rm(join(dir, 'release/app/api/vendor/lib.php'));
    const result = await run('2.json', '3.json', 3000);
    assert.equal(result.vendorChanged, true);
    assert.equal(result.removed, 1);
  });

  it('une liste illisible fait tout renvoyer', async () => {
    await writeFile(join(dir, 'abimee.json'), '{"files":');
    assert.equal((await run('abimee.json', '1.json', 1000)).changed, 3);
  });
});
