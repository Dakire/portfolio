// Tests de la livraison par différence : node --test scripts/deploy
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { changes, plan, step } from './changes.mjs';

describe('livraison par différence', () => {
  let dir;
  const put = async (file, content) => {
    const path = join(dir, 'release', file);
    await mkdir(join(path, '..'), { recursive: true });
    await writeFile(path, content);
  };
  const run = (from, to) =>
    changes(join(dir, 'release'), join(dir, from), join(dir, to), join(dir, 'changements'));

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'changes-'));
    await put('www/index.html', 'a');
    await put('www/.htaccess', 'h');
    await put('app/api/vendor/lib.php', 'v1');
    await put('.ovhconfig', 'x'); // hors de www/ et app/ : jamais livré par ce chemin
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('sans liste, ou avec une liste illisible ou vide : comparaison complète', async () => {
    assert.equal(await run('absente.json', '1.json'), null);
    for (const text of ['{"files":', '{}', '{"files":{}}']) {
      await writeFile(join(dir, 'abimee.json'), text);
      assert.equal(await run('abimee.json', '1.json'), null, text);
    }
    const list = JSON.parse(await readFile(join(dir, '1.json'), 'utf-8'));
    assert.deepEqual(Object.keys(list.files).sort(), [
      'app/api/vendor/lib.php',
      'www/.htaccess',
      'www/index.html',
    ]);
  });

  it('une liste qui sort de www/ et app/ est refusée (rien à retirer dans private/)', async () => {
    for (const path of ['private/portal.php', 'www/../private/x', 'app/autre/x']) {
      await writeFile(join(dir, 'sale.json'), JSON.stringify({ files: { [path]: 'e' } }));
      assert.equal(await run('sale.json', '1.json'), null, path);
    }
  });

  it('rien de changé : aucune commande ; premier format de liste accepté', async () => {
    await run('absente.json', '1.json');
    assert.deepEqual((await run('1.json', '2.json')).commands, []);
    const { files } = JSON.parse(await readFile(join(dir, '1.json'), 'utf-8'));
    const old = Object.fromEntries(Object.entries(files).map(([p, sha]) => [p, [sha, 1000]]));
    await writeFile(join(dir, 'v1.json'), JSON.stringify({ files: old }));
    assert.deepEqual((await run('v1.json', '2.json')).commands, []);
  });

  it('seuls les fichiers changés sont préparés, même à taille égale', async () => {
    await run('absente.json', '1.json');
    await put('www/index.html', 'b');
    await put('www/_astro/a.css', 'c');
    const result = await run('1.json', '2.json');
    assert.deepEqual(result.sent.sort(), ['www/_astro/a.css', 'www/index.html']);
    assert.equal(
      await readFile(join(dir, 'changements/2/www/index.html'), 'utf-8'),
      'b',
      'les pages partent à l’étape 2',
    );
    assert.deepEqual((await readdir(join(dir, 'changements'))).sort(), ['1', '2', 'retraits.lftp']);
  });

  it('ordre : code, ressources, pages, puis .htaccess', () => {
    const paths = ['app/api/src/A.php', 'www/_astro/a.css', 'www/blog/index.html', 'www/.htaccess'];
    assert.deepEqual(paths.map(step), [0, 1, 2, 3]);
  });

  it('retire les fichiers disparus, puis leurs dossiers vides, du plus profond au moins profond', () => {
    const before = {
      'www/index.html': '1',
      'www/vieux/page/index.html': '1',
      'app/api/src/B.php': '1',
      'app/api/src/A.php': '1',
    };
    const after = { 'www/index.html': '1', 'app/api/src/A.php': '1' };
    assert.deepEqual(plan(before, after, 'www/').commands, [
      'rm -f "www/vieux/page/index.html" "www/app/api/src/B.php"',
      'rmdir -f "www/vieux/page"',
      'rmdir -f "www/vieux"',
    ]);
  });
});
