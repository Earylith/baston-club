// Planche-contact des combats (outil de développement, hors du jeu).
//   ?vue=garde              les cinq classes en garde, en grand
//   ?vue=film&type=attack   une action image par image (type d'événement du moteur de combat)
//   ?vue=film&type=ko       … jusqu'au K.O. ; &pas=3 : une image sur trois ; &n=12 : nombre de cases
//                           &ga=faux_ombre / &da=… : arme imposée · &gens=assa_v5 / &dens=… : tenue complète imposée
//   ?vue=betes              les trois familiers : quatre stades, puis leurs poses (&ech=1.9)
//   ?vue=eclats             les éclats de coups, sorts et projectiles, chacun à six moments de sa vie (&de=0&rangs=6)
//   &g=gladiateur&d=assassin&niv=30&graine=4&arene=colosseum&l=640&h=360   (&d=boss_gorgon : contre un champion)
//   &qualite=low            le dessin simplifié des appareils modestes · &chrono=1 : durée moyenne d'une image
//   &lent=1                 comme sur un appareil lent · &calques=0 : sans les dessins gardés en mémoire (calque.ts)
import { ARENAS } from '../game/catalog';
import { BattleDirector } from '../game/battleDirector';
import { createBossBrute, generateRivalBrute } from '../game/bruteGenerator';
import { forcerCadence } from '../game/ink/cadence';
import { etatCalques, setCalques } from '../game/ink/calque';
import { drawBrute, drawPet } from '../game/fighterArt';
import { drawBruteFrontInk } from '../game/ink/front';
import { BOSSES, GEAR, GEAR_LIST, WEAPONS } from '../game/catalog';
import { offhandOf } from '../game/ink/gear';
import { cleEnsemble } from '../game/ink/tenues/commun';
import * as fx from '../game/ink/fx';
import { drawHit, HitKind } from '../game/ink/impact';
import { modelOf } from '../game/ink/weapons';
import { setInkQuality } from '../game/ink/core';
import type { FighterPose, PetPose } from '../game/ink/pose';
import type { ArenaId, BuildClassId, PetId, WeaponId } from '../game/types';

const q = new URLSearchParams(location.search);
const txt = (k: string, d: string) => q.get(k) ?? d;
const num = (k: string, d: number) => Number(q.get(k) ?? d);
const vue = txt('vue', 'garde');
const arene = txt('arene', 'colosseum') as ArenaId;
if (q.get('qualite') === 'low') setInkQuality('low');
if (q.get('lent')) forcerCadence(q.get('lent') === '1');
if (q.get('calques') === '0') setCalques(false);
document.body.style.margin = '0';
document.body.style.background = '#1A110C';
const fini = () => ((window as unknown as { __ok: boolean }).__ok = true);
const pose = (p: Partial<FighterPose>): FighterPose =>
  ({
    x: 0, y: 0, facing: 1, scaleX: 1, scaleY: 1, bodyLean: 0, walkCycle: 0, armSwing: -0.35, offArmAngle: 0, breath: 1.2, expression: 'idle',
    hitFlash: 0, furieAura: 0, netted: false, koAngle: 0, capeWave: 1.4, classCharges: 0, ...p,
  }) as FighterPose;

const charger = (src: string) =>
  new Promise<HTMLImageElement>((ok, ko) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = ko;
    i.src = src;
  });

async function garde() {
  const classes: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
  const W = 300, H = 400, dpr = 2;
  const cv = document.createElement('canvas');
  cv.width = W * 5 * dpr;
  cv.height = H * dpr;
  cv.style.width = `${W * 5}px`;
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  ctx.scale(dpr, dpr);
  const fond = await charger(ARENAS[arene].imageUrl);
  ctx.drawImage(fond, 0, fond.naturalHeight * 0.35, fond.naturalWidth, fond.naturalHeight * 0.62, 0, 0, W * 5, H);
  const niv = num('niv', 30);
  classes.forEach((c, i) => {
    const b = generateRivalBrute('Planche', niv, num('graine', 4) * 100 + i, c);
    const p = pose({ x: W * i + W / 2 - 10, classId: c, breath: 1.2 + i });
    drawBrute(ctx, p, b.appearance, b.weapons[0] ?? null, H - 46, num('ech', 2.5), b.equippedGear, 0);
    if (b.pets[0] && q.get('fam') !== '0') {
      const pp: PetPose = { x: W * i + 42, y: 0, facing: 1, scaleX: 1, scaleY: 1, runCycle: 0, biteOpen: 0, hitFlash: 0, koAlpha: 1 };
      drawPet(ctx, b.pets[0] as PetId, pp, H - 22, 1.5);
    }
  });
  fini();
}

async function film() {
  const type = txt('type', 'attack');
  const n = num('n', 12);
  const pas = num('pas', 3);
  const L = num('l', 640), Ht = num('h', 360), col = num('col', 4), dpr = num('dpr', 1);
  // place des bandeaux de vie en haut de la scène, comme dans le jeu
  const haut = num('haut', L < 640 ? 0 : 96);
  /** images passées après le début de l'action avant la première case (pour voir l'impact de près) */
  const saut = num('saut', 0);
  const cote = q.get('cote');
  /** ne garder que les actions portant ce drapeau : isBlocked, isPerfectParry, isDodged, targetIsPet… */
  const avec = q.get('avec');
  const creer = () => {
    const g = generateRivalBrute('Kaelen', num('niv', 30), num('graine', 4), txt('g', 'gladiateur') as BuildClassId);
    const boss = BOSSES.find((x) => x.id === q.get('d'));
    const d = boss ? createBossBrute(boss) : generateRivalBrute('Solène', num('niv', 30), num('graine', 4) + 50, txt('d', 'assassin') as BuildClassId);
    for (const [b, a, e] of [[g, 'ga', 'gens'], [d, 'da', 'dens']] as const) {
      if (q.get(a)) b.weapons = [(b.favoriteWeapon = q.get(a) as WeaponId)];
      if (q.get(e)) for (const p of GEAR_LIST) if (cleEnsemble(p.id) === q.get(e)) (b.equippedGear as Record<string, string>)[p.slot] = p.id;
    }
    return new BattleDirector(g, d, arene, num('graine', 4) * 7 + 1, () => {}, () => {});
  };
  let dir = creer();
  await charger(ARENAS[arene].imageUrl);
  await new Promise((ok) => setTimeout(ok, 80));
  document.body.style.display = 'grid';
  document.body.style.gridTemplateColumns = `repeat(${col}, ${L}px)`;
  document.body.style.gap = '4px';
  const hors = document.createElement('canvas');
  hors.width = L * dpr;
  hors.height = Ht * dpr;
  const hctx = hors.getContext('2d')!;
  hctx.scale(dpr, dpr);
  const cases: HTMLCanvasElement[] = [];
  const durees: number[] = [];
  let depuis = -1;
  const dedans = () => {
    const ev = (dir as unknown as { activeEvent: ({ type: string; actor: string } & Record<string, unknown>) | null }).activeEvent;
    if (type === 'repos') return !ev;
    if (type === 'fin') return (dir as unknown as { battleOverAnnounced: boolean }).battleOverAnnounced;
    return !!ev && (type === '*' || ev.type === type) && (!cote || ev.actor === cote) && (!avec || !!ev[avec]);
  };
  // premier passage sans dessin : à quelle image commence l'action voulue ?
  const rang = num('rang', 1);
  let vus = 0;
  let avant = false;
  let debut = -1;
  for (let f = 0; f < 60 * 150 && debut < 0; f++) {
    dir.update(1 / 60, 1, false, 'auto');
    const ici = dedans();
    if (ici && !avant && ++vus === rang) debut = f;
    avant = ici;
  }
  dir = creer();
  await new Promise((ok) => setTimeout(ok, 60));
  debut = debut < 0 ? debut : debut + saut;
  for (let f = 0; debut >= 0 && f < debut + n * pas + 2 && cases.length < n; f++) {
    dir.update(1 / 60, 1, false, 'auto');
    if (depuis < 0 && f >= debut && (saut || dedans())) depuis = f;
    // la scène est dessinée à chaque image : les traînées et la physique en dépendent
    if (f >= debut - 14) {
      const t0 = performance.now();
      dir.render(hctx, L, Ht, haut);
      // lire un pixel oblige le navigateur à finir le dessin : la durée est la vraie
      if (q.get('chrono')) hctx.getImageData(0, 0, 1, 1);
      durees.push(performance.now() - t0);
    }
    if (depuis >= 0 && (f - depuis) % pas === 0) {
      const c = document.createElement('canvas');
      c.width = hors.width;
      c.height = hors.height;
      c.style.width = `${L}px`;
      c.getContext('2d')!.drawImage(hors, 0, 0);
      cases.push(c);
      document.body.appendChild(c);
    }
  }
  if (q.get('chrono') && durees.length > 5) {
    const t = durees.slice(5).sort((a, b) => a - b);
    document.title = `image : ${(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1)} ms en moyenne, ${t[Math.floor(t.length * 0.95)].toFixed(1)} ms pour 95 % (${t.length} images), ${etatCalques().toiles} calques`;
  }
  if (!cases.length) {
    const vusTypes = dir.session.events.filter((e) => !cote || e.actor === cote).map((e) => e.type);
    document.body.textContent = `aucune action « ${type} » dans ce combat (début ${debut}) : ${[...new Set(vusTypes)].join(', ')}`;
  }
  fini();
}
async function betes() {
  const ids: PetId[] = ['chien', 'loup', 'ours'];
  const poses = q.get('poses') === '1';
  const etats: Partial<PetPose>[] = poses
    ? [{ stage: 1 }, { stage: 1, act: 0.42, y: 40 }, { stage: 1, act: 0.52, y: 26 }, { stage: 1, hurt: 1 }, { stage: 1, ko: 1 }, { stage: 1, howl: true }]
    : [{ stage: 0 }, { stage: 1 }, { stage: 2 }, { stage: 3 }];
  const W = num('l', poses ? 300 : 400), H = num('h', 260), dpr = 2, ech = num('ech', poses ? 1.45 : 1.9);
  const cv = document.createElement('canvas');
  cv.width = W * etats.length * dpr;
  cv.height = H * 3 * dpr;
  cv.style.width = `${W * etats.length}px`;
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  ctx.scale(dpr, dpr);
  const fond = await charger(ARENAS[arene].imageUrl);
  ids.forEach((id, j) => {
    ctx.drawImage(fond, 0, fond.naturalHeight * 0.5, fond.naturalWidth, fond.naturalHeight * 0.45, 0, H * j, W * etats.length, H);
    etats.forEach((e, i) => {
      const pp = { x: W * i + W * 0.42, y: 0, facing: 1, scaleX: 1, scaleY: 1, runCycle: 0, biteOpen: 0, hitFlash: 0, koAlpha: 1, t: 1.3, ...e } as PetPose;
      if (e.y) pp.y = e.y * ech;
      drawPet(ctx, id, pp, H * (j + 1) - 26, ech);
    });
  });
  fini();
}
/** Tout ce que peut porter la main gauche, avec chaque famille d'arme, de profil ou de face (&face=1). */
function mains() {
  const armes = ['epee_large', 'dague', 'lance', 'hache', 'marteau', 'arc_court', 'baton_arcanique', 'griffes', 'gantelets_titan', 'orbe_foudre', 'arbalete'].filter((w) => (WEAPONS as Record<string, unknown>)[w]);
  const parModele = new Map<string, string>();
  for (const w of Object.keys(WEAPONS)) {
    const f = modelOf(w as never)?.fam;
    if (f && !parModele.has(f)) parModele.set(f, w);
  }
  const cols = [...new Set([...armes, ...parModele.values()])].slice(0, 12);
  const base = Object.values(GEAR).filter((g) => g.slot === 'shield' && !g.look);
  const rangs = q.get('rangs') ? base.slice(num('de', 0), num('de', 0) + num('rangs', 8)) : base.filter((g, i, l) => l.findIndex((x) => offhandOf(x.id) === offhandOf(g.id)) === i || (offhandOf(g.id) === 'shield' && i % 3 === 0));
  const W = num('l', 118), H = num('h', 150);
  const cv = document.createElement('canvas');
  cv.width = (W * cols.length + 110) * 1.5;
  cv.height = (H * rangs.length + 20) * 1.5;
  cv.style.width = `${W * cols.length + 110}px`;
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  ctx.scale(1.5, 1.5);
  ctx.fillStyle = '#E4CFA4';
  ctx.fillRect(0, 0, W * cols.length + 110, H * rangs.length + 20);
  ctx.font = '600 10px sans-serif';
  const b = generateRivalBrute('Planche', 30, 4, 'gladiateur');
  cols.forEach((w, i) => { ctx.fillStyle = '#5A3A1E'; ctx.fillText(`${w} (${modelOf(w as never)?.fam})`.slice(0, 22), 112 + i * W, 12); });
  rangs.forEach((g, j) => {
    ctx.fillStyle = '#5A3A1E';
    ctx.fillText(g.name.slice(0, 20), 4, 20 + j * H + H / 2);
    ctx.fillText(`(${offhandOf(g.id)})`, 4, 34 + j * H + H / 2);
    cols.forEach((w, i) => {
      const p = pose({ x: 110 + W * i + W / 2, classId: 'gladiateur', breath: 1.2 });
      const gear = { ...b.equippedGear, shield: g.id };
      if (q.get('face')) drawBruteFrontInk(ctx, p, { ...b.appearance }, w as never, 20 + (j + 1) * H - 10, 0.92, gear, 0);
      else drawBrute(ctx, p, { ...b.appearance }, w as never, 20 + (j + 1) * H - 10, 0.92, gear, 0);
    });
  });
  fini();
}

/** Chaque éclat, sort ou projectile à six moments de sa vie, posé sur un combattant pour juger de la taille. */
async function eclats() {
  const moments = [0.06, 0.15, 0.28, 0.45, 0.65, 0.85];
  const coup = (k: HitKind, deg: number, t: number, c: string) => (ctx: CanvasRenderingContext2D, sol: number, p: number) => drawHit(ctx, k, 0, sol - 80, (deg * Math.PI) / 180, t, c, p, 7);
  const lignes: [string, (ctx: CanvasRenderingContext2D, sol: number, p: number) => void][] = [
    ['entaille', coup('cut', 20, 78, '#F43F5E')],
    ['croix', coup('cross', 46, 86, '#22D3EE')],
    ['broyage', coup('crush', 60, 92, '#FACC15')],
    ['percée', coup('pierce', 4, 72, '#22C55E')],
    ['poing', coup('punch', 0, 78, '#A855F7')],
    ['griffes', coup('claw', 62, 60, '#F4E3C2')],
    ['foudre', (ctx, sol, p) => fx.drawLightningBolt(ctx, 0, sol, p, 0.1)],
    ['givre', (ctx, sol, p) => { fx.drawGroundDecal(ctx, 0, sol, 'frost', 1 - p * 0.6, 1); fx.drawFrostSpikes(ctx, 0, sol, p); }],
    ['trait de givre', (ctx, sol, p) => fx.drawIceShard(ctx, -90 + p * 90, sol - 84, 1, 20)],
    ['trait arcanique', (ctx, sol, p) => fx.drawArcaneBolt(ctx, -90 + p * 90, sol - 84, 1, '#C084FC', 19)],
    ['boule de feu', (ctx, sol, p) => fx.drawFireball(ctx, -90 + p * 90, sol - 84, 20, 1)],
    ['onde de bouclier', (ctx, sol, p) => fx.drawShieldWave(ctx, 0, sol - 80, 1, p)],
    ['tourbillon', (ctx, sol, p) => fx.drawBloodWhirlwind(ctx, 0, sol, p)],
    ['étoile', (ctx, sol, p) => fx.drawImpactStarburst(ctx, 0, sol - 80, 60, '#FACC15', p)],
    ['éclat', (ctx, sol, p) => fx.drawGlintStar(ctx, 0, sol - 80, 40, '#FACC15', p)],
    ['choc de lames', (ctx, sol, p) => fx.drawClashFlare(ctx, 0, sol - 80, '#FACC15', p, true)],
    ['fureur d’un champion', (ctx, sol, p) => fx.drawPhase2Burst(ctx, 0, sol, '#DC2626', p)],
    ['énergie du sol', (ctx, sol, p) => fx.drawSurge(ctx, 0, sol, '#38BDF8', p, 1)],
  ];
  const vues = lignes.slice(num('de', 0), num('de', 0) + num('rangs', 6));
  const W = num('l', 236), H = num('h', 236), dpr = 1;
  const cv = document.createElement('canvas');
  cv.width = W * moments.length * dpr;
  cv.height = H * vues.length * dpr;
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  const fond = await charger(ARENAS[arene].imageUrl);
  const b = generateRivalBrute('Planche', 40, 4, 'gladiateur');
  vues.forEach(([nom, dessin], j) =>
    moments.forEach((p, i) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(i * W, j * H, W - 2, H - 2);
      ctx.clip();
      ctx.drawImage(fond, i * W, j * H, W, H);
      const sol = (j + 1) * H - 26;
      ctx.translate(i * W + W / 2, 0);
      // comme en combat : la fureur et l’énergie montent derrière le combattant, le reste passe devant
      const derriere = nom.startsWith('fureur') || nom.startsWith('énergie');
      if (derriere) dessin(ctx, sol, p);
      drawBrute(ctx, pose({ facing: -1, classId: 'gladiateur' }), { ...b.appearance }, b.favoriteWeapon ?? null, sol, 1, b.equippedGear, 0);
      if (!derriere) dessin(ctx, sol, p);
      ctx.restore();
      ctx.fillStyle = '#FFF8E8';
      ctx.font = '700 13px sans-serif';
      ctx.fillText(i ? `${Math.round(p * 100)} %` : nom, i * W + 8, j * H + 18);
    })
  );
  fini();
}

void (vue === 'eclats' ? eclats() : vue === 'mains' ? mains() : vue === 'film' ? film() : vue === 'betes' ? betes() : garde());
