import { parseAst } from 'vite';

/**
 * Typographie française, posée à la compilation.
 *
 * Une espace insécable devant « : ; ? ! % » », après « « », entre un nombre et son unité :
 * un signe ne part jamais seul à la ligne sur un écran étroit. Les fichiers source gardent des
 * espaces ordinaires, rien n'est à prévoir en écrivant un texte.
 *
 * Chaque remplacement vaut un caractère pour un caractère : les positions du code ne bougent pas.
 */
const NB = '\u00A0';

/** Un texte affiché, ou un morceau de texte entre deux valeurs. */
export function insecable(texte) {
  return texte
    .replace(/« /g, `«${NB}`)
    .replace(/(^|\S) (?=[:;?!»%](?:$|[\s.,;:)\]…»]))/g, `$1${NB}`)
    .replace(/(^|\d) (?=(?:PV|XP|ELO|or|Éclats?)(?:$|[\s.,;:!?)\]…»]))/g, `$1${NB}`)
    // « niveau 35 » : le nombre suit le mot, écrit ou calculé juste après
    .replace(/(\b[Nn]iveaux?|\bNiv\.|\b[Jj]our) (?=\d|$)/g, `$1${NB}`);
}

/** Attributs qui ne s'affichent pas : classes, tracés, adresses. */
const MUETS = new Set(['className', 'class', 'style', 'd', 'id', 'key', 'src', 'href', 'type', 'viewBox', 'points', 'transform', 'fill', 'stroke']);
/** Branches sans texte à l'écran : types et chemins d'import. */
const SANS_TEXTE = new Set(['typeAnnotation', 'typeParameters', 'typeArguments', 'returnType', 'superTypeArguments', 'source']);

/** Pose les insécables dans les chaînes et le texte JSX d'un module, jamais dans son code. */
export function poserInsecables(code, ast) {
  let out = '';
  let fait = 0;
  const morceaux = [];
  const voir = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) {
      n.forEach(voir);
      return;
    }
    if (n.type === 'JSXAttribute' && (MUETS.has(n.name?.name) || String(n.name?.name).startsWith('data-'))) return;
    if ((n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateElement' || n.type === 'JSXText') {
      morceaux.push(n);
      return;
    }
    for (const k in n) if (k !== 'parent' && !SANS_TEXTE.has(k)) voir(n[k]);
  };
  voir(ast);
  morceaux.sort((a, b) => a.start - b.start);
  for (const n of morceaux) {
    let { start, end } = n;
    if (n.type === 'Literal') {
      start += 1;
      end -= 1;
    } else if (n.type === 'TemplateElement') {
      // les bornes comptent les délimiteurs : ` ou } au début, ` ou ${ à la fin
      if (code[start] === '`' || code[start] === '}') start += 1;
      if (code[end - 1] === '`') end -= 1;
      else if (code.slice(end - 2, end) === '${') end -= 2;
    }
    if (end <= start || start < fait) continue;
    out += code.slice(fait, start) + insecable(code.slice(start, end));
    fait = end;
  }
  return out + code.slice(fait);
}

/** Module Vite : agit sur src/, en développement comme en production. */
export function typographieFrancaise() {
  return {
    name: 'typographie-francaise',
    enforce: 'pre',
    transform(code, id) {
      const fichier = id.split('?')[0].replace(/\\/g, '/');
      if (!/\/src\/.+\.tsx?$/.test(fichier) || !/[«:;?!%»]|PV|XP|ELO| or/.test(code)) return null;
      const sortie = poserInsecables(code, parseAst(code, { lang: fichier.endsWith('x') ? 'tsx' : 'ts' }, fichier));
      return sortie === code ? null : { code: sortie, map: null };
    },
  };
}
