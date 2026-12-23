import { describe, expect, it } from 'vitest';
import { formatXml, type XmlErrorCode } from '../src/xml.js';

const ok = (text: string, options = {}) => {
  const result = formatXml(text, options);
  if (!result.ok) throw new Error(JSON.stringify(result));
  return result.output;
};

describe('mise en forme XML', () => {
  it('indente les éléments, garde déclaration, doctype, commentaires et CDATA', () => {
    const source =
      '\ufeff<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE a [<!ELEMENT a (b)> <!ENTITY x "]>">]><!-- c > --><a  x = "1"   y=\'2\' ><b/><c><![CDATA[ a < b ]]></c><d><e>1</e></d ></a>';
    expect(ok(source)).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<!DOCTYPE a [<!ELEMENT a (b)> <!ENTITY x "]>">]>',
        '<!-- c > -->',
        '<a x="1" y=\'2\'>',
        '  <b/>',
        '  <c><![CDATA[ a < b ]]></c>',
        '  <d>',
        '    <e>1</e>',
        '  </d>',
        '</a>',
        '',
      ].join('\n'),
    );
    expect(ok('<a><b/></a>', { indent: '\t' })).toBe('<a>\n\t<b/>\n</a>\n');
  });

  it('ne touche jamais au texte : contenu mixte, espaces seuls, xml:space', () => {
    const mixed = '<p>Un <b>mot</b>  et\n <i> deux </i></p>';
    expect(ok(`<r>${mixed}<s> </s><t xml:space="preserve"><u/> <u/></t></r>`)).toBe(
      `<r>\n  ${mixed}\n  <s> </s>\n  <t xml:space="preserve"><u/> <u/></t>\n</r>\n`,
    );
  });

  it('met les attributs à la ligne au-delà de la largeur', () => {
    expect(ok('<a><b un="111111" deux="222222"/></a>', { width: 20 })).toBe(
      '<a>\n  <b\n    un="111111"\n    deux="222222"/>\n</a>\n',
    );
  });

  it('garde une ligne vide entre deux blocs, et un second passage ne change rien', () => {
    const once = ok('<a>\n\n\n<b/>\n\n\n\n<!-- x -->\n<c><d>1</d></c>\n\n</a>\n');
    expect(once).toBe('<a>\n  <b/>\n\n  <!-- x -->\n  <c>\n    <d>1</d>\n  </c>\n</a>\n');
    expect(ok(once)).toBe(once);
  });

  it.each<[string, XmlErrorCode, string[], number, number]>([
    ['  \n', 'empty', [], 1, 1],
    ['<a>\n<b></a>', 'mismatch', ['b', 'a'], 2, 4],
    ['<a>\n  <b>', 'unclosed', ['b'], 2, 3],
    ['</a>', 'unopened', ['a'], 1, 1],
    ['<a/>\n<b x="1"/>', 'secondRoot', ['b'], 2, 1],
    ['<a/> x', 'outside', [], 1, 6],
    ['<a>1 & 2</a>', 'ampersand', [], 1, 6],
    ['<a b="x&y"/>', 'ampersand', [], 1, 8],
    ['<a b=1/>', 'badAttribute', ['a'], 1, 4],
    ['<a b="1" b="2"/>', 'duplicateAttribute', ['b'], 1, 10],
    ['<a>1 < 2</a>', 'badTag', [], 1, 6],
    ['<a><!-- x</a>', 'unclosedBlock', ['<!--'], 1, 4],
    ['<!DOCTYPE a [', 'unclosedBlock', ['<!DOCTYPE'], 1, 1],
    ['<a', 'unclosedBlock', ['<a'], 1, 1],
    ['<a>'.repeat(600), 'tooDeep', [], 1, 1537],
  ])('signale %j', (text, code, names, line, column) => {
    expect(formatXml(text)).toEqual({ ok: false, code, names, line, column });
  });

  it('reste rapide sur un gros document', () => {
    const text = `<r>${'<i a="1" b="2"><n>x</n></i>'.repeat(40_000)}</r>`;
    const start = performance.now();
    expect(ok(text).length).toBeGreaterThan(text.length);
    expect(performance.now() - start).toBeLessThan(3000);
  });
});
