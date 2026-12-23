// Planche des objets (outil de développement, hors du jeu).
//   ?vue=armes&classe=gladiateur&px=92     toutes les armes d'une classe, avec leur nom
//   ?vue=pieces&slot=armor&classe=TOUS     les pièces d'un emplacement
//   ?vue=portees&slot=armor&classe=...     les mêmes, portées en combat (de profil)
//   ?vue=tetes&px=120                      les casques portés, têtes de profil en grand
//   ?vue=tenues&classe=gladiateur          des tenues complètes, une par ensemble (&ens=th_ : les ensembles à thème)
//   ?vue=voies&graine=4&niv=62             les vingt voies telles qu'un rival les porte (&rangs=2 : deux tirages)
//   ?vue=vitrine&act=attack&p=0.4          les vingt voies telles que l'accueil les montre (&act, &p : instant d'une action)
//   ?vue=rognees&face=1&part=0/3           pièces portées et armes que leur calque coupe : dessinées avec puis sans, les pires d'abord
//   &arme=1                                l'arme de la classe en main (vue=portees), ou un identifiant d'arme
//   &face=1                                vues de face (la Cellule) au lieu du profil de combat
//   &ids=a,b,c  seulement ces objets · &de=0&n=40  une tranche de la liste
import { GEAR_LIST, WEAPON_LIST } from '../game/catalog';
import { drawBrute } from '../game/fighterArt';
import { menage, setCalques } from '../game/ink/calque';
import { drawBruteFrontInk } from '../game/ink/front';
import { gearIconUrl, portraitUrl, weaponIconUrl } from '../game/ink/icons';
import { cleEnsemble } from '../game/ink/tenues/commun';
import { BUILD_LIST } from '../game/builds';
import { generateRivalBrute } from '../game/bruteGenerator';
import { lookOf, still } from '../components/home/showcase';
import type { FighterPose } from '../game/ink/pose';
import type { BruteAppearance, BuildClassId, EquippedGear, GearId, GearSlot, WeaponId } from '../game/types';

const q = new URLSearchParams(location.search);
const txt = (k: string, d: string) => q.get(k) ?? d;
const num = (k: string, d: number) => Number(q.get(k) ?? d);
const vue = txt('vue', 'armes');
const classe = txt('classe', 'TOUS');
const px = num('px', 92);
const slot = txt('slot', 'armor') as GearSlot;
const clair = q.get('clair') === '1';
const ids = txt('ids', '').split(',').filter(Boolean);
const de = num('de', 0), combien = num('n', 9999);
const choix = <T extends { id: string }>(l: readonly T[]): T[] => (ids.length ? ids.map((i) => l.find((x) => x.id === i)).filter((x): x is T => !!x) : l.slice(de, de + combien));
document.body.style.cssText = `margin:0;padding:8px;background:${clair ? '#E9D8B4' : '#241811'};color:${clair ? '#3A2416' : '#F4E6CC'};font:11px/1.2 sans-serif`;
const RANG: Record<string, string> = { commun: '#8C959F', 'peu commun': '#2FA866', peu_commun: '#2FA866', rare: '#3D8FE2', epique: '#9B5CE0', legendaire: '#E3AE3C' };
const pour = (g: { allowedClasses?: BuildClassId[] | readonly string[] }) => classe === 'TOUS' || !g.allowedClasses || (g.allowedClasses as string[]).includes(classe);
const grille = () => {
  const d = document.createElement('div');
  d.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
  document.body.appendChild(d);
  return d;
};
const carte = (parent: HTMLElement, el: HTMLElement, nom: string, rarete: string, larg: number) => {
  const c = document.createElement('div');
  c.style.cssText = `width:${larg}px;text-align:center`;
  el.style.border = `2px solid ${RANG[rarete] ?? '#8C959F'}`;
  el.style.borderRadius = '6px';
  el.style.background = clair ? '#F6EAD0' : '#33241A';
  const t = document.createElement('div');
  t.textContent = nom;
  t.style.cssText = 'height:26px;overflow:hidden;margin-top:2px';
  c.append(el, t);
  parent.appendChild(c);
};
const image = (url: string) => {
  const i = new Image();
  i.src = url;
  i.width = px;
  i.height = px;
  return i;
};
const APPARENCE: Record<string, Partial<BruteAppearance>> = {
  gladiateur: { warPaint: 'stripes' },
  berserker: { hairStyle: 'horned', beardStyle: 'viking', hairColor: '#B5541E', outfitStyle: 'brawler', build: 'heavy' },
  archer: { hairStyle: 'braid', hairColor: '#8A4B22', outfitStyle: 'nomad', primaryColor: '#4F6B3A', secondaryColor: '#C9A23A' },
  arcaniste: { hairStyle: 'ponytail', hairColor: '#E8E2D6', outfitStyle: 'tunic', skinColor: '#F0C49A', primaryColor: '#2B3566' },
  assassin: { hairStyle: 'mohawk', outfitStyle: 'ronin', primaryColor: '#2E2B3C', secondaryColor: '#8E2A22', skinColor: '#B07A52' },
};
const apparence = (c: string): BruteAppearance =>
  ({
    skinColor: '#E0A878', hairStyle: 'spiky', hairColor: '#1F1A17', outfitStyle: 'gladiator', primaryColor: '#C8372A', secondaryColor: '#2E5FB8',
    accessory: 'none', build: 'balanced', beardStyle: 'none', warPaint: 'none', eyeColor: '#5A3820', ...(APPARENCE[c] ?? {}),
  }) as BruteAppearance;
const POSE = { x: 0, y: 0, facing: 1, scaleX: 1, scaleY: 1, bodyLean: 0, walkCycle: 0, armSwing: -0.35, offArmAngle: 0, breath: 1.2, expression: 'idle', hitFlash: 0, furieAura: 0, netted: false, koAngle: 0, capeWave: 1.4, classCharges: 0 };
const combattant = (c: string, arme: WeaponId | null, gear: EquippedGear, L: number, H: number, ech: number) => {
  const cv = document.createElement('canvas');
  const dpr = 2;
  cv.width = L * dpr;
  cv.height = H * dpr;
  cv.style.width = `${L}px`;
  const ctx = cv.getContext('2d')!;
  ctx.scale(dpr, dpr);
  (q.get('face') === '1' ? drawBruteFrontInk : drawBrute)(ctx, { ...POSE, x: L / 2 - (q.get('face') === '1' ? 0 : 8), classId: c } as unknown as FighterPose, apparence(c), arme, H - 14, ech, gear, 0);
  return cv;
};
const DE_CLASSE = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
/** Arme tenue sur la planche : celle demandée, ou la première de la classe. */
const armeDe = (c: string): WeaponId | null => {
  const a = txt('arme', '');
  if (!a) return null;
  return a === '1' ? (WEAPON_LIST.find((w) => (w.allowedClasses as string[] | undefined)?.includes(c))?.id ?? null) : (a as WeaponId);
};
const classeDe = (g: { allowedClasses?: readonly string[] }) => (classe !== 'TOUS' ? classe : (g.allowedClasses?.[0] ?? 'gladiateur'));

if (vue === 'armes') {
  const d = grille();
  for (const w of choix(WEAPON_LIST.filter((x) => pour(x)))) carte(d, image(weaponIconUrl(w.id, px)), w.name, w.rarity, px);
} else if (vue === 'pieces') {
  const d = grille();
  for (const g of choix(GEAR_LIST.filter((x) => x.slot === slot && pour(x)))) carte(d, image(gearIconUrl(slot, g.id, px)), g.name, g.rarity, px);
} else if (vue === 'portees') {
  const d = grille();
  const L = num('l', 150), H = num('h', 190), ech = num('ech', 1.25);
  for (const g of choix(GEAR_LIST.filter((x) => x.slot === slot && pour(x)))) {
    carte(d, combattant(classeDe(g), armeDe(classeDe(g)), { [slot]: g.id } as EquippedGear, L, H, ech), g.name, g.rarity, L);
  }
} else if (vue === 'tetes') {
  const d = grille();
  for (const g of choix(GEAR_LIST.filter((x) => x.slot === 'helm' && pour(x)))) {
    const cl = classeDe(g);
    carte(d, image(portraitUrl(apparence(cl), { helm: g.id } as EquippedGear, px)), g.name, g.rarity, px);
  }
} else if (vue === 'armes-portees') {
  const d = grille();
  const L = num('l', 190), H = num('h', 230), ech = num('ech', 1.25);
  for (const w of choix(WEAPON_LIST.filter((x) => pour(x)))) carte(d, combattant(classeDe(w), w.id, {}, L, H, ech), w.name, w.rarity, L);
} else if (vue === 'voies') {
  const d = grille();
  const L = num('l', 190), H = num('h', 230), ech = num('ech', 1.35);
  for (const v of BUILD_LIST) {
    if (classe !== 'TOUS' && v.classId !== classe) continue;
    for (let r = 0; r < num('rangs', 1); r++) {
      const b = generateRivalBrute('Vitrine', num('niv', 62), num('graine', 4) + r, v.classId, v.id, 2);
      const cv = document.createElement('canvas');
      cv.width = L * 2;
      cv.height = H * 2;
      cv.style.width = `${L}px`;
      const ctx = cv.getContext('2d')!;
      ctx.scale(2, 2);
      (q.get('face') === '1' ? drawBruteFrontInk : drawBrute)(ctx, { ...POSE, x: L / 2 - (q.get('face') === '1' ? 0 : 8), classId: v.classId } as unknown as FighterPose, b.appearance, b.weapons[0] ?? null, H - 14, ech, b.equippedGear, 0);
      carte(d, cv, `${v.name} · ${num('graine', 4) + r}`, 'commun', L);
    }
  }
} else if (vue === 'vitrine') {
  const d = grille();
  const L = num('l', 190), H = num('h', 230), ech = num('ech', 1.35);
  for (const v of BUILD_LIST) {
    if (classe !== 'TOUS' && v.classId !== classe) continue;
    const k = lookOf(v.id);
    const cv = document.createElement('canvas');
    cv.width = L * 2;
    cv.height = H * 2;
    cv.style.width = `${L}px`;
    const ctx = cv.getContext('2d')!;
    ctx.scale(2, 2);
    const face = q.get('face') === '1';
    const pose = still({ x: L / 2 - (face ? 0 : 8), classId: v.classId, ...(q.get('act') ? { act: txt('act', ''), actP: num('p', 0.4), actVar: num('var', 0), actSeed: num('gs', 1), actBig: q.get('gros') === '1' } : {}) });
    (face ? drawBruteFrontInk : drawBrute)(ctx, pose, k.appearance, k.weapon, H - 14, ech, k.gear, 0);
    carte(d, cv, v.name, 'commun', L);
  }
} else if (vue === 'rognees') {
  const [part, sur] = txt('part', '0/1').split('/').map(Number);
  const L = num('l', 190), H = num('h', 230), ech = num('ech', 1.25);
  const pixels = (c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  const cas = [
    ...GEAR_LIST.map((g) => ({ nom: g.name, rang: g.rarity, c: classeDe(g), arme: null as WeaponId | null, gear: { [g.slot]: g.id } as EquippedGear })),
    ...WEAPON_LIST.map((w) => ({ nom: w.name, rang: w.rarity, c: classeDe(w), arme: w.id as WeaponId | null, gear: {} as EquippedGear })),
  ].filter((_, i) => i % sur === part);
  // horloge et hasard figés : flammes et éclats ne doivent pas compter comme des écarts
  performance.now = () => 5000;
  Math.random = () => 0.4;
  const vus = cas.map((k) => {
    setCalques(false);
    const a = pixels(combattant(k.c, k.arme, k.gear, L, H, ech));
    setCalques(true, true);
    const toile = combattant(k.c, k.arme, k.gear, L, H, ech);
    const b = pixels(toile);
    let n = 0;
    for (let i = 0; i < a.length; i += 4) if ([0, 1, 2, 3].some((j) => Math.abs(a[i + j] - b[i + j]) > 100)) n++;
    menage(0.5);
    return { ...k, n, toile };
  }).sort((u, v) => v.n - u.n);
  const d = grille();
  for (const v of vus.slice(0, num('n', 12))) carte(d, v.toile, `${v.n} px · ${v.nom}`, v.rang, L);
  document.title = `${vus.length} dessins, le pire : ${vus[0].n} px d'écart (${vus[0].nom})`;
} else {
  const d = grille();
  const L = num('l', 190), H = num('h', 230), ech = num('ech', 1.35);
  for (const c of DE_CLASSE) {
    if (classe !== 'TOUS' && c !== classe) continue;
    const parEnsemble = new Map<string, EquippedGear>();
    for (const g of GEAR_LIST) {
      const s = cleEnsemble(g.id);
      if (!s || (txt('ens', '') && !s.startsWith(txt('ens', '')))) continue;
      if (g.allowedClasses && !(g.allowedClasses as string[]).includes(c)) continue;
      const e = parEnsemble.get(s) ?? {};
      (e as Record<string, GearId>)[g.slot] = g.id as GearId;
      parEnsemble.set(s, e);
    }
    const arme = WEAPON_LIST.find((w) => (w.allowedClasses as string[] | undefined)?.includes(c))?.id ?? null;
    for (const [s, e] of parEnsemble) carte(d, combattant(c, arme, e, L, H, ech), `${c} · ${s}`, 'commun', L);
  }
}
setTimeout(() => ((window as unknown as { __ok: boolean }).__ok = true), 250);
