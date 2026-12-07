// Plugin rehype : typographie française des articles. Espace insécable avant « : ; ! ? » et à l'intérieur des guillemets,
// pour qu'aucune ligne ne commence par une ponctuation haute. Le code (pre, code, kbd, samp) n'est jamais touché ; les
// articles anglais (content/blog/en/) non plus. Même règle que frSpaces (src/lib/typo.ts) pour les titres.

const SKIP = new Set(['pre', 'code', 'kbd', 'samp', 'script', 'style']);
const NBSP = String.fromCharCode(0xa0);
const OPEN = String.fromCharCode(0xab);
const CLOSE = String.fromCharCode(0xbb);
const BEFORE = new RegExp(` ([:;!?${CLOSE}])`, 'g');
const AFTER = new RegExp(`${OPEN} `, 'g');

export function frSpacesText(text) {
  return text.replace(BEFORE, `${NBSP}$1`).replace(AFTER, `${OPEN}${NBSP}`);
}

export default function rehypeFrSpaces() {
  return (tree, file) => {
    const path = String(file?.path ?? file?.history?.[0] ?? '')
      .split(String.fromCharCode(92))
      .join('/');
    if (path.includes('/content/blog/en/')) return;
    const walk = (node) => {
      if (node.type === 'text') node.value = frSpacesText(node.value);
      if (node.type === 'element' && SKIP.has(node.tagName)) return;
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}
