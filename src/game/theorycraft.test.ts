// Construire son combattant : caractéristiques, voies, points, objets, adversaires (voir EQUILIBRAGE.md).
import assert from 'node:assert/strict';
import test from 'node:test';
import { insecable } from '../../tools/typographie.mjs';
import { share } from './attributes';
import { getMaxTrainingForLevel, getRemainingTrainingForLevel } from './balance';
import {
  createBossBrute,
  createStarterBrute,
  generateArenaOpponents,
  generateRivalBrute,
  getTrainingCost,
  LEGACY_HP_PER_POINT,
  LEVEL_UP_TUNING,
  makeTrainingChoice,
  planTraining,
  trainBruteStat,
  type TrainStat,
} from './bruteGenerator';
import { BUILD_CRAFT, BUILD_LIST, BUILD_POWER, getClassBuilds } from './builds';
import { BOSSES, GEAR, GEAR_LIST, WEAPON_LIST } from './catalog';
import { CombatSession } from './combatEngine';
import { computeFullCombatStats, describeStatGain } from './combatStats';
import { CHEST_DROP_RATES, CHEST_TIER_ORDER, secondLootTable } from './dailyChest';
import { getExpectedEloForLevel } from './elo';
import { compareGearItems, compareWeaponItems } from './itemCompare';
import { listProperties, PROPERTIES, PROPERTY_IDS } from './properties';
import { AdaptiveQuality } from './renderQuality';
import { inkQuality, setInkQuality } from './ink/core';
import { applyRespec, getRespecCost, getSpentPoints, statsWithPoints, suggestPoints, sumPoints } from './respec';
import { reservePower } from './spells';
import { getClassTalentTree, getOwnedTalentIds, getTalentSwapCost, swapTalent } from './talents';
import { THEME_AGES, THEME_LIST, themePieceId, UNIQUE_GEAR } from './themeGear';
import type { Brute, BuildClassId, GearId } from './types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const STATS: TrainStat[] = ['hp', 'strength', 'agility', 'speed', 'intelligence'];

/* ---------- caractéristiques ---------- */

test('entraînement : chaque caractéristique sert à chaque classe, dans chaque voie et à tout niveau', () => {
  for (const cls of CLASSES) {
    for (const [i, voie] of getClassBuilds(cls).entries()) {
      for (const level of [3, 25, 60]) {
        const b = generateRivalBrute(`Élève${i}`, level, 5, cls, voie.id);
        for (const stat of STATS) {
          const gains = describeStatGain(b, { [stat]: stat === 'hp' ? 40 : 10 });
          const ici = `${voie.id} niveau ${level} ${stat}`;
          assert.ok(gains.length >= (stat === 'hp' ? 1 : 3), `${ici} : ${gains.map((g) => g.key).join(', ') || 'aucun effet'}`);
          assert.ok(gains.every((g) => g.better), `${ici} fait baisser ${gains.filter((g) => !g.better).map((g) => g.label).join(', ')}`);
        }
      }
    }
  }
});

test('un seul point d’entraînement change déjà quelque chose, et se voit', () => {
  for (const cls of CLASSES) {
    const b = generateRivalBrute('Point', 45, 2, cls);
    for (const stat of STATS) {
      const gains = describeStatGain(b, { [stat]: stat === 'hp' ? LEVEL_UP_TUNING.trainHpPerPoint : 1 });
      assert.ok(gains.length > 0 && gains.every((g) => g.before !== g.after), `${cls} ${stat}`);
    }
  }
});

test('séances d’un coup : la même chose que séance par séance, dans la limite de l’or et du niveau', () => {
  const b: Brute = { ...createStarterBrute('Séances', 11, 'berserker'), level: 12, gold: 100000 };
  const dix = planTraining(b, 'agility', 10);
  let un: Brute = b;
  for (let i = 0; i < 10; i++) un = trainBruteStat(un, 'agility')!;
  assert.equal(dix.sessions, 10);
  assert.deepEqual(dix.brute, un);
  assert.equal(dix.cost, b.gold - un.gold);
  assert.equal(dix.gain, 10);

  const serre = planTraining({ ...b, gold: getTrainingCost('strength', b.stats.strength, 'berserker') }, 'strength', 10);
  assert.equal(serre.sessions, 1, 'l’or ne permet qu’une séance');
  const tout = planTraining(b, 'hp', 999);
  assert.equal(tout.sessions, getMaxTrainingForLevel(b.level));
  assert.equal(getRemainingTrainingForLevel(tout.brute), 0);
  assert.equal(planTraining(tout.brute, 'hp', 10).sessions, 0);
});

test('règle des points : chaque bonus compte, sans plafond, et jamais plus qu’une certitude', () => {
  assert.equal(share(0), 0);
  assert.equal(share(1), 0.5);
  for (let p = 0; p < 6; p += 0.05) assert.ok(share(p + 0.05) > share(p) && share(p + 0.05) < 1);
  // deux pièces à critique valent toujours mieux qu'une
  const b = generateRivalBrute('Points', 60, 1, 'assassin');
  const crit = GEAR_LIST.filter((g) => (g.critBonus ?? 0) > 0 && (!g.allowedClasses || g.allowedClasses.includes('assassin')));
  const porte = (l: typeof crit) => computeFullCombatStats({ ...b, equippedGear: Object.fromEntries(l.map((g) => [g.slot, g.id])), gearGems: {}, gearEnchants: {} }).critChance;
  const un = crit[0];
  const deux = crit.find((g) => g.slot !== un.slot)!;
  assert.ok(porte([un, deux]) > porte([un]) && porte([un]) > porte([]));
});

test('réserve : un sort lancé réserve pleine frappe plus fort qu’à sec', () => {
  assert.equal(reservePower(0), 0.8);
  assert.ok(Math.abs(reservePower(100) - 1.2) < 1e-9);
  assert.ok(reservePower(60) > reservePower(40));
});

/* ---------- voies ---------- */

test('voies : quatre par classe, chacune avec ses armes, ses ensembles, ses gemmes et ses propriétés', () => {
  for (const cls of CLASSES) {
    const voies = getClassBuilds(cls);
    assert.equal(voies.length, 4, cls);
    assert.equal(voies.filter((v) => v.standard).length, 1, cls);
    assert.equal(new Set(voies.map((v) => v.main.join(' puis '))).size, 4, `${cls} : quatre façons différentes de monter ses caractéristiques`);
  }
  for (const v of BUILD_LIST) {
    assert.ok(v.sets.length && v.sets.every((s) => THEME_LIST.some((t) => t.id === s)), v.id);
    assert.ok(v.props.length === 3 && v.props.every((p) => PROPERTIES[p]), v.id);
    assert.ok(BUILD_CRAFT[v.id], v.id);
    if (v.standard) continue;
    const armes = WEAPON_LIST.filter((w) => w.build === v.id);
    assert.equal(armes.length, 4, v.id);
    assert.equal(BUILD_POWER[v.id].length, 4, v.id);
    assert.ok(armes.every((w) => w.scaling && listProperties(w.props).length > 0), `${v.id} : affinité et propriété sur chaque arme`);
    const niveaux = armes.map((w) => w.minLevel ?? 1).sort((a, b) => a - b);
    assert.ok(niveaux[0] <= 10 && niveaux[3] >= 50, `${v.id} : ${niveaux.join(', ')}`);
  }
});

test('voie choisie : un point de plus dans ses deux caractéristiques, rien d’interdit ailleurs', () => {
  for (const v of BUILD_LIST) {
    for (const stat of STATS) {
      const avec = makeTrainingChoice(20, stat, v.classId, v.id).statDeltas[stat]!;
      const sans = makeTrainingChoice(20, stat).statDeltas[stat]!;
      const parPoint = stat === 'hp' ? LEVEL_UP_TUNING.trainHpPerPoint : 1;
      assert.equal(avec - sans, v.main.includes(stat) ? parPoint : 0, `${v.id} ${stat}`);
    }
  }
});

/* ---------- redistribution et talents ---------- */

test('redistribution : on replace tous ses points, sans en gagner ni en perdre ; la première est gratuite', () => {
  for (const cls of CLASSES) {
    const b: Brute = { ...generateRivalBrute('Refonte', 40, 3, cls), gold: 5000 };
    const total = sumPoints(getSpentPoints(b));
    assert.ok(total > 60, cls);
    assert.equal(getRespecCost(b), 0);
    for (const voie of getClassBuilds(cls)) {
      const plan = suggestPoints(b, voie.id, total);
      assert.equal(sumPoints(plan), total, voie.id);
      const apres = applyRespec(b, plan)!;
      assert.equal(sumPoints(getSpentPoints(apres)), total, voie.id);
      assert.equal(apres.gold, b.gold);
      assert.equal(getRespecCost(apres), 120 + 40 * 10, 'la suivante se paie');
      // et retour : on retombe exactement sur ses caractéristiques
      assert.deepEqual(statsWithPoints(apres, getSpentPoints(b)), b.stats);
    }
    assert.equal(applyRespec(b, { ...getSpentPoints(b), strength: getSpentPoints(b).strength + 1 }), null, 'un point de trop');
    assert.equal(applyRespec({ ...b, respecs: 1, gold: 0 }, getSpentPoints(b)), null, 'plus d’or');
  }
});

test('redistribution : les PV gagnés à l’ancien barème gardent leur valeur', () => {
  const neuf = createStarterBrute('Ancien', 21, 'gladiateur');
  const vieux: Brute = { ...neuf, level: 1, stats: { ...neuf.stats, hp: neuf.stats.hp + 10 * LEGACY_HP_PER_POINT, strength: neuf.stats.strength + 5 }, legacyHp: 10 * LEGACY_HP_PER_POINT };
  const pts = getSpentPoints(vieux);
  assert.deepEqual([pts.hp, pts.strength], [10, 5]);
  // déplacer de la Force ne touche pas aux PV
  const apres = applyRespec(vieux, { ...pts, strength: 0, speed: 5 })!;
  assert.equal(apres.stats.hp, vieux.stats.hp);
  assert.equal(apres.legacyHp, vieux.legacyHp);
  // sortir trois points des PV rend trois points, à leur ancienne valeur
  const moins = applyRespec(vieux, { ...pts, hp: 7, agility: 3 })!;
  assert.equal(moins.stats.hp, vieux.stats.hp - 3 * LEGACY_HP_PER_POINT);
  assert.equal(sumPoints(getSpentPoints(moins)), 15);
});

test('talents : un talent s’échange contre un autre du même palier, contre de l’or', () => {
  for (const cls of CLASSES) {
    const b: Brute = { ...generateRivalBrute('Talents', 60, 4, cls), gold: 1000 };
    const arbre = getClassTalentTree(cls);
    const pris = arbre.nodes.find((n) => getOwnedTalentIds(b).includes(n.id))!;
    const autre = arbre.nodes.find((n) => n.tier === pris.tier && n.id !== pris.id)!;
    const apres = swapTalent(b, autre.id)!;
    assert.ok(getOwnedTalentIds(apres).includes(autre.id) && !getOwnedTalentIds(apres).includes(pris.id));
    assert.equal(getOwnedTalentIds(apres).length, getOwnedTalentIds(b).length);
    assert.equal(apres.gold, 1000 - getTalentSwapCost(b));
    assert.equal(swapTalent({ ...b, gold: 0 }, autre.id), null);
    assert.equal(swapTalent({ ...b, talents: [], selectedTalents: undefined }, autre.id), null, 'un palier vide ne s’échange pas');
  }
});

/* ---------- objets ---------- */

test('objets : aucun nom en double, et chacun apporte quelque chose', () => {
  const noms = new Map<string, string>();
  for (const o of [...GEAR_LIST, ...WEAPON_LIST]) {
    assert.ok(!noms.has(o.name), `« ${o.name} » : ${noms.get(o.name)} et ${o.id}`);
    noms.set(o.name, o.id);
    assert.ok(Object.keys(o.props ?? {}).every((p) => PROPERTY_IDS.includes(p as never)), o.id);
  }
});

test('ensembles à thème : complets à chaque âge ; pièces uniques : une propriété au moins', () => {
  for (const t of THEME_LIST) {
    for (const a of THEME_AGES) {
      for (const slot of ['armor', 'helm', 'amulet', 'shoulders', 'gloves']) {
        const g = GEAR[themePieceId(t.id, slot, a.age) as GearId];
        assert.ok(g && !g.allowedClasses, `${t.id} ${slot} ${a.age} : porté par toutes les classes`);
        assert.ok(listProperties(g.props).length > 0, g.id);
      }
    }
  }
  for (const g of Object.values(UNIQUE_GEAR)) assert.ok(listProperties(g.props).length > 0 && !g.allowedClasses, g.id);
  // une pièce unique tous les deux niveaux, du niveau 24 au niveau 56
  assert.deepEqual(Object.values(UNIQUE_GEAR).map((g) => g.minLevel), Array.from({ length: 17 }, (_, i) => 24 + 2 * i));
});

test('propriétés : chacune se trouve en tenue, et celles qu’une voie conseille se portent à plusieurs endroits', () => {
  for (const id of PROPERTY_IDS) {
    assert.ok(GEAR_LIST.some((g) => g.props?.[id]), `${id} : aucune pièce de tenue`);
    assert.ok([...GEAR_LIST, ...WEAPON_LIST].filter((o) => o.props?.[id]).length >= 3, id);
  }
  for (const v of BUILD_LIST) {
    for (const p of v.props) {
      const n = [...GEAR_LIST, ...WEAPON_LIST].filter((o) => o.props?.[p] && (!o.allowedClasses || o.allowedClasses.includes(v.classId))).length;
      assert.ok(n >= 2, `${v.id} ${p} : ${n}`);
    }
  }
});

test('comparateur : les propriétés gagnées et perdues y figurent, avec les vrais dégâts du combattant', () => {
  const b = generateRivalBrute('Balance', 45, 6, 'gladiateur', 'gladiateur_duelliste');
  const [a, c] = WEAPON_LIST.filter((w) => w.build === 'gladiateur_duelliste').slice(-2);
  const r = compareWeaponItems(b, a, c);
  assert.equal(r.rows[0].key, 'yours');
  const attendu = new Set([...Object.keys(a.props ?? {}), ...Object.keys(c.props ?? {})].filter((p) => a.props?.[p as never] !== c.props?.[p as never]));
  assert.deepEqual(new Set(r.props.map((p) => p.id as string)), attendu);
  const [g1, g2] = GEAR_LIST.filter((g) => g.theme && g.slot === 'helm' && g.tier === 3).slice(0, 2);
  assert.ok(compareGearItems(b, g1, g2).props.length > 0);
});

test('coffres : la seconde pièce d’un coffre légendaire est tirée un cran plus bas', () => {
  assert.equal(secondLootTable('legendaire'), 'epique');
  for (const c of CHEST_TIER_ORDER) {
    const table = CHEST_DROP_RATES[secondLootTable(c)];
    assert.ok(Math.abs(Object.values(table).reduce((x, y) => x + y, 0) - 100) < 1e-6);
  }
});

/* ---------- combats ---------- */

test('barrière : le coup s’affiche en entier, avec ce qu’elle a encaissé', () => {
  let vus = 0;
  for (let seed = 1; seed <= 40 && vus < 5; seed++) {
    const s = new CombatSession(generateRivalBrute('Lame', 40, seed, 'berserker'), generateRivalBrute('Mage', 40, seed, 'arcaniste'), 'colosseum', seed);
    for (const e of s.runToCompletion()) {
      if (!e.absorbed) continue;
      vus++;
      assert.ok(e.absorbed > 0 && e.absorbed <= e.damage, `${e.type} : ${e.absorbed} sur ${e.damage}`);
    }
  }
  assert.ok(vus >= 5, `${vus} coups absorbés vus`);
});

test('barrière : une parade parfaite rend les PV perdus et la barrière, jamais davantage', () => {
  const avant = { pv: 0, barriere: 0 };
  let s!: CombatSession;
  let coup = null as ReturnType<CombatSession['advanceOrStep']>[number] | null;
  for (let graine = 4242; graine < 4252 && !coup; graine++) {
    s = new CombatSession(generateRivalBrute('Mage', 30, 1, 'arcaniste'), generateRivalBrute('Lame', 30, 1, 'gladiateur'), 'colosseum', graine);
    s.left.manaShieldHp = 60;
    for (let i = 0; i < 60 && !coup && !s.finished; i++) {
      avant.pv = s.left.hp;
      avant.barriere = s.left.manaShieldHp;
      const evs = s.advanceOrStep(false);
      coup = evs.length === 1 && evs[0].actor === 'right' && evs[0].damage > 20 && !evs[0].isDodged && !evs[0].heal && !evs[0].actorIsPet && !evs[0].reflectDamage ? evs[0] : null;
    }
  }
  assert.ok(coup, 'un coup reçu');
  const total = avant.pv + avant.barriere;
  s.registerPlayerPerfectParry(coup!);
  assert.ok(s.left.hp <= avant.pv && s.left.hp + s.left.manaShieldHp <= total, 'ni PV ni barrière en plus');
  assert.ok(s.left.hp + s.left.manaShieldHp >= total - Math.ceil(coup!.damage) - 1);
});

test('affichage : la réserve de départ est la bonne dès le premier tour', () => {
  for (const cls of CLASSES) {
    const s = new CombatSession(generateRivalBrute('A', 20, 1, cls), generateRivalBrute('B', 20, 2, 'gladiateur'), 'dojo', 7);
    assert.equal(s.snapshotStatus(s.left).resource, Math.round(s.left.resource));
    assert.ok(s.left.resource > 0, cls);
  }
});

test('Gorgon accueille les débutants : environ un combat sur deux, pour toutes les classes', () => {
  const boss = BOSSES.find((b) => b.id === 'boss_gorgon')!;
  const gorgon = createBossBrute(boss);
  let total = 0;
  const N = 60;
  for (const cls of CLASSES) {
    let w = 0;
    for (let k = 0; k < N; k++) {
      const s = new CombatSession(generateRivalBrute('Novice' + (k % 12), boss.level, 700 + k, cls), gorgon, boss.arenaId, 5000 + k);
      s.runToCompletion();
      if (s.winner === 'left') w++;
    }
    assert.ok(w / N >= 0.28, `${cls} : ${Math.round((100 * w) / N)} %`);
    total += w;
  }
  const taux = total / (N * CLASSES.length);
  assert.ok(taux >= 0.4 && taux <= 0.64, `${Math.round(100 * taux)} %`);
});

/* ---------- adversaires ---------- */

test('Arène : deux adversaires peu soigneux, trois ordinaires, un appliqué ; en moyenne, les points du niveau', () => {
  for (const level of [20, 45, 70]) {
    const ecarts: number[] = [];
    for (let t = 0; t < 24; t++) {
      const tableau = generateArenaOpponents(level, t);
      assert.equal(tableau.length, 6);
      for (const b of tableau) ecarts.push(b.elo! - getExpectedEloForLevel(b.level));
      const gemmes = tableau.map((b) => Object.keys(b.gearGems ?? {}).length);
      assert.ok(gemmes.filter((n) => n === 0).length >= 2 && Math.max(...gemmes) >= 1, `niveau ${level} : ${gemmes.join(' ')}`);
    }
    const moyenne = ecarts.reduce((a, b) => a + b, 0) / ecarts.length;
    assert.ok(Math.abs(moyenne) < 20, `niveau ${level} : ${moyenne.toFixed(1)} points d’écart en moyenne`);
  }
});

test('un adversaire est toujours le même, quel que soit l’ordre où on le demande', async () => {
  const autre = './bruteGenerator.ts?second';
  const neuf = (await import(autre)) as typeof import('./bruteGenerator');
  const cas = [[60, 'archer'], [12, 'archer'], [33, 'arcaniste'], [75, 'arcaniste'], [5, 'assassin']] as [number, BuildClassId][];
  const a = cas.map(([lv, c]) => generateRivalBrute('Ordre', lv, 1, c));
  const b = [...cas].reverse().map(([lv, c]) => neuf.generateRivalBrute('Ordre', lv, 1, c)).reverse();
  assert.deepEqual(a, b);
});

/* ---------- affichage ---------- */

test('fluidité : un téléphone bridé à 30 images par seconde garde un dessin net', () => {
  const g = globalThis as { window?: unknown };
  const avant = g.window;
  g.window = { devicePixelRatio: 2 };
  try {
    const regle = new AdaptiveQuality();
    let t = 1000;
    let baisse = false;
    for (let i = 0; i < 300; i++) baisse = regle.frame((t += 33.3), 1000 / 60, 6) || baisse;
    assert.equal(baisse, false, '30 images régulières et un calcul léger : économie d’énergie');
    assert.equal(regle.densite(), 2);

  } finally {
    g.window = avant;
  }
});

test('netteté : le dessin suit la densité de l’écran, s’allège sans devenir flou, et redevient net tout seul', async () => {
  const g = globalThis as { window?: unknown };
  const avant = g.window;
  g.window = { devicePixelRatio: 3 };
  const neuf = async (n: string) => (await import(`./renderQuality.ts?${n}`)) as typeof import('./renderQuality');
  const joue = (q: AdaptiveQuality, ms: number, calcul: number, images: number, t0: number) => {
    for (let i = 0; i < images; i++) q.frame((t0 += ms + (i % 3) * 4), 1000 / 60, calcul);
    return t0;
  };
  try {
    // le calcul est lourd : baisser la densité n'y changerait presque rien, on simplifie le trait d'abord
    const a = await neuf('calcul');
    const calculLourd = new a.AdaptiveQuality();
    assert.equal(calculLourd.densite(), 3, 'un téléphone récent est dessiné à sa vraie finesse');
    let t0 = joue(calculLourd, 45, 25, 50, 1000);
    assert.equal(calculLourd.densite(), 3, 'calcul lourd : le trait se simplifie, l’image reste nette');
    assert.equal(inkQuality(), 'low');
    t0 = joue(calculLourd, 60, 50, 1200, t0);
    assert.equal(calculLourd.densite(), 2, 'même au pire, on ne descend pas sous l’ancienne finesse');

    // ce sont les pixels : la densité baisse, mais jamais sous la moitié de celle de l'écran
    const b = await neuf('pixels');
    const pixelsLourds = new b.AdaptiveQuality();
    joue(pixelsLourds, 60, 4, 1200, 1000);
    assert.equal(pixelsLourds.densite(), 1.5);
    assert.equal(new b.AdaptiveQuality().densite(), 1.5, 'le combat suivant démarre à cette densité');
    assert.equal(b.screenDpr(), 2, 'les écrans calmes restent plus nets que les combats');

    // un ralentissement passager (chargement de la page) ne laisse pas le jeu flou
    const c = await neuf('passager');
    const passager = new c.AdaptiveQuality();
    let t = joue(passager, 60, 4, 60, 1000);
    assert.ok(passager.densite() < 3, 'la densité baisse pendant le ralentissement');
    for (let i = 0; i < 1500; i++) passager.frame((t += 16.7), 1000 / 60, 4);
    assert.equal(passager.densite(), 3, 'puis tout redevient net');
  } finally {
    g.window = avant;
    setInkQuality('high');
  }
});

test('typographie : un signe ou une unité ne part jamais seul à la ligne', () => {
  const nb = '\u00A0';
  assert.equal(insecable('Victoire !'), `Victoire${nb}!`);
  assert.equal(insecable('« Oui »'), `«${nb}Oui${nb}»`);
  assert.equal(insecable('+20 % de dégâts'), `+20${nb}% de dégâts`);
  assert.equal(insecable('il gagne 40 PV au niveau 35.'), `il gagne 40${nb}PV au niveau${nb}35.`);
  assert.equal(insecable('Niv. 12 : prêt'), `Niv.${nb}12${nb}: prêt`);
  assert.equal(insecable('deux mots'), 'deux mots');
});
