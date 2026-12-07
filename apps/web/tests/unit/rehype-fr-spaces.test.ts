import { describe, expect, it } from 'vitest';
import rehypeFrSpaces, { frSpacesText } from '../../src/lib/rehype-fr-spaces.mjs';

const NBSP = '\u00a0';

type Node = { type: string; tagName?: string; value?: string; children?: Node[] };
const text = (value: string): Node => ({ type: 'text', value });
const el = (tagName: string, children: Node[]): Node => ({ type: 'element', tagName, children });

describe('rehype-fr-spaces', () => {
  it('pose une espace insécable avant la ponctuation haute et dans les guillemets', () => {
    expect(frSpacesText('Pourquoi ? Voici : « oui » ; non !')).toBe(
      `Pourquoi${NBSP}? Voici${NBSP}: «${NBSP}oui${NBSP}»${NBSP}; non${NBSP}!`,
    );
  });

  it('ne touche ni au code ni aux articles anglais', () => {
    const tree = (): Node =>
      el('root', [el('p', [text('Note : ici')]), el('code', [text('a ? b : c')])]);
    const fr = tree();
    rehypeFrSpaces()(fr, { path: 'src/content/blog/article.md' });
    expect(fr.children?.[0]?.children?.[0]?.value).toBe(`Note${NBSP}: ici`);
    expect(fr.children?.[1]?.children?.[0]?.value).toBe('a ? b : c');

    const en = tree();
    rehypeFrSpaces()(en, { path: 'C:\\site\\src\\content\\blog\\en\\post.md' });
    expect(en.children?.[0]?.children?.[0]?.value).toBe('Note : ici');
  });
});
