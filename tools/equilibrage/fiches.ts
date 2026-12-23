// Les tableaux de EQUILIBRAGE.md, écrits en Markdown depuis le code du jeu : ils ne peuvent donc pas être faux.
//   npx tsx tools/equilibrage/fiches.ts                 (tout)
//   npx tsx tools/equilibrage/fiches.ts voies,armes     (une partie)
//   npx tsx tools/equilibrage/fiches.ts note            (les recopie toutes à leur place dans EQUILIBRAGE.md)
// Dans la note, une table se place entre <!-- table : nom --> et <!-- fin -->.
import { readFileSync, writeFileSync } from 'node:fs';
import { scalingList, share } from '../../src/game/attributes';
import {
  CLASS_POWER_CURVE, CLASS_POWER_LEVELS, CLASS_TOUGHNESS_CURVE, CLASS_TOUGHNESS_LEVELS, COMBAT_CLASSES, DAMAGE_PACE, DAMAGE_PACE_LEVELS, getItemMinLevel, WEAPON_QUALITY_ALL,
} from '../../src/game/balance';
import { createBossBrute, generateRivalBrute, getXpForNextLevel } from '../../src/game/bruteGenerator';
import { getClassBuilds, standardBuild } from '../../src/game/builds';
import { BOSSES, SKILL_LIST, STARTER_ORIGINS, WEAPONS } from '../../src/game/catalog';
import { CHAMPION_PROFILES } from '../../src/game/champions';
import { describeCraft, ENCHANT_LIST, GEM_LIST } from '../../src/game/crafting';
import { ELO_TUNING, getExpectedEloForLevel } from '../../src/game/elo';
import { describeSetTier, GEAR_SET_LIST } from '../../src/game/gearSets';
import { describePropertyFull, listProperties, PROPERTIES, PROPERTY_IDS } from '../../src/game/properties';
import { spellHint, SPELL_SPECS } from '../../src/game/spells';
import { CLASS_TALENT_TREES, TALENT_TIER_LEVELS, TALENT_TIERS } from '../../src/game/talents';
import { UNIQUE_GEAR } from '../../src/game/themeGear';
import type { BuildClassId, WeaponDef } from '../../src/game/types';

const CLASSES: BuildClassId[] = ['gladiateur', 'berserker', 'archer', 'arcaniste', 'assassin'];
const NOM: Record<BuildClassId, string> = {
  gladiateur: 'Gladiateur', berserker: 'Berserker', archer: 'Rôdeur', arcaniste: 'Arcaniste', assassin: 'Assassin',
};
const nb = (v: number, d = 2) => v.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: d });
const ligne = (c: (string | number)[]) => `| ${c.join(' | ')} |`;
const table = (tete: string[], rangs: (string | number)[][]) =>
  [ligne(tete), ligne(tete.map(() => '---')), ...rangs.map(ligne)].join('\n');
const armes = Object.values(WEAPONS) as (WeaponDef & { build?: string })[];
const affinite = (w: WeaponDef) => scalingList(w).map((x) => `${x.label} ${x.grade}`).join(', ');

const PARTIES: Record<string, () => string> = {
  voies: () =>
    table(
      ['Classe', 'Voie', 'Mise sur', 'Ses armes (niveau)', 'Ensembles conseillés', 'Propriétés à chercher'],
      CLASSES.flatMap((c) =>
        getClassBuilds(c).map((v) => {
          const l = armes.filter((w) => w.build === v.id).sort((a, b) => getItemMinLevel(a) - getItemMinLevel(b));
          return [
            NOM[c], `**${v.name}**`, v.tagline,
            l.length ? l.map((w) => `${w.name} ${getItemMinLevel(w)}`).join(', ') : 'celles de la classe',
            v.sets.map((s) => GEAR_SET_LIST.find((g) => g.theme === s)?.shortName.replace(/ I+V?$/, '') ?? s).join(', '),
            v.props.map((p) => PROPERTIES[p].name).join(', '),
          ];
        })
      )
    ),
  armes: () =>
    table(
      ['Classe', 'Armes de la classe (niveau d’accès)'],
      CLASSES.map((c) => [
        NOM[c],
        armes
          .filter((w) => !w.build && w.allowedClasses?.includes(c))
          .sort((a, b) => getItemMinLevel(a) - getItemMinLevel(b))
          .map((w) => `${w.name} ${getItemMinLevel(w)}`)
          .join(', '),
      ])
    ) + `\n\nTotal : ${armes.length} armes, dont ${armes.filter((w) => w.build).length} armes de voie.`,
  affinites: () =>
    table(
      ['Classe', 'Voie', 'Affinités de ses armes, de la première à la dernière'],
      CLASSES.flatMap((c) =>
        getClassBuilds(c).filter((v) => !v.standard).map((v) => [
          NOM[c], v.name,
          armes.filter((w) => w.build === v.id).sort((a, b) => getItemMinLevel(a) - getItemMinLevel(b)).map(affinite).join(' · '),
        ])
      )
    ),
  talents: () =>
    CLASSES.map((c) => {
      const t = CLASS_TALENT_TREES[c];
      return table(
        [`**${NOM[c]}**`, t.branches[0].name, t.branches[1].name],
        TALENT_TIERS.map((n) => [
          `Niveau ${TALENT_TIER_LEVELS[n]}`,
          ...[0, 1].map((b) => {
            const x = t.nodes.find((k) => k.tier === n && k.branchIndex === b);
            return x ? `${x.name} : ${x.effectLabel}` : '';
          }),
        ])
      );
    }).join('\n\n'),
  classes: () =>
    table(
      ['Classe', 'Passif', 'Jauge', 'Spécial'],
      CLASSES.map((c) => {
        const d = COMBAT_CLASSES[c];
        return [`**${d.name}**`, `${d.passiveName} : ${d.passiveDesc}`, `${d.resourceName}, ${d.maxCharges} au plus`, `${d.specialName}, dès ${d.specialThreshold} : ${d.specialDesc}`];
      })
    ),
  sorts: () =>
    table(
      ['Classe', 'Technique', 'Niveau', 'Coût', 'Recharge', 'Puissance', 'Effets'],
      CLASSES.flatMap((c) =>
        SKILL_LIST.filter((s) => SPELL_SPECS[s.id]?.classId === c)
          .sort((a, b) => getItemMinLevel(a) - getItemMinLevel(b))
          .map((s, k) => {
            const x = SPELL_SPECS[s.id];
            return [k ? '' : `**${NOM[c]}**`, s.name, getItemMinLevel(s), x.cost, x.once ? '1 fois' : x.cooldown ? `${x.cooldown} tours` : '', x.dmg ? `×${nb(x.power ?? 1)}` : '', spellHint(x)];
          })
      )
    ),
  passifs: () =>
    table(
      ['Classe', 'Passifs à apprendre (niveau)'],
      CLASSES.map((c) => [
        NOM[c],
        SKILL_LIST.filter((s) => s.kind === 'passive' && s.allowedClasses?.includes(c))
          .sort((a, b) => getItemMinLevel(a) - getItemMinLevel(b))
          .map((s) => `${s.name} ${getItemMinLevel(s)}`)
          .join(', '),
      ])
    ),
  proprietes: () =>
    table(
      ['Propriété', 'Effet', 'Plafond', 'Pour qui'],
      PROPERTY_IDS.map((id) => {
        const p = PROPERTIES[id];
        const v = p.unit === '%' ? `${nb(p.cap * 100, 1)} %` : nb(p.cap, 1);
        return [`**${p.name}**`, p.text('X').replace(/^[^X]/, (l) => l.toLowerCase()), v, p.tip];
      })
    ),
  ensembles: () => {
    const theme = GEAR_SET_LIST.filter((s) => s.theme);
    const classe = GEAR_SET_LIST.filter((s) => s.classId);
    const paliers = (s: (typeof GEAR_SET_LIST)[number]) =>
      s.bonuses.map((b) => `**${b.requiredPieces}** : ${describeSetTier(b, s.classId)}`).join('<br>');
    const themes = [...new Set(theme.map((s) => s.theme!))].map((t) => theme.filter((s) => s.theme === t).sort((a, b) => (a.age ?? 0) - (b.age ?? 0)));
    const court = (n: string) => n.replace(/^Ensemble (de la|de l’|du|des) ?/, '');
    return [
      `Ensembles à thème (${theme.length}) :`,
      table(
        ['Les quatre âges (niveaux des pièces)', 'Bonus du premier âge', 'Bonus du dernier âge'],
        themes.map((l) => [l.map((s) => `${court(s.name)} (${s.levelRange.join(' à ')})`).join(', '), paliers(l[0]), paliers(l[l.length - 1])])
      ),
      `Panoplies de classe (${classe.length}) :`,
      table(['Panoplie', 'Classe', 'Niveaux', 'Bonus par nombre de pièces'], classe.map((s) => [s.name, NOM[s.classId!], s.levelRange.join(' à '), paliers(s)])),
    ].join('\n\n');
  },
  uniques: () =>
    table(
      ['Pièce unique', 'Niveau', 'Effet'],
      Object.values(UNIQUE_GEAR)
        .sort((a, b) => getItemMinLevel(a) - getItemMinLevel(b))
        .map((g) => [`**${g.name}**`, getItemMinLevel(g), listProperties(g.props).map((x) => describePropertyFull(x.id, x.value)).join('<br>')])
    ),
  gemmes: () =>
    table(
      ['Gemme ou rune', 'Prix', 'Effet au niveau 10', 'Effet au niveau 75'],
      [...GEM_LIST, ...ENCHANT_LIST].map((g) => [
        g.name, `${g.shardCost} éclats${'goldCost' in g ? `, ${g.goldCost} or` : ''}`, describeCraft(g, 10), describeCraft(g, 75),
      ])
    ),
  courbe: () => {
    const lv = [1, 5, 10, 14, 20, 30, 40, 50, 60, 70, 75].filter((l) => CLASS_POWER_LEVELS.includes(l));
    return table(['Classe', ...lv.map(String)], CLASSES.map((c) => [NOM[c], ...lv.map((l) => nb(CLASS_POWER_CURVE[c][CLASS_POWER_LEVELS.indexOf(l)]))]));
  },
  resistance: () => table(['Classe', ...CLASS_TOUGHNESS_LEVELS.map(String)], CLASSES.map((c) => [NOM[c], ...CLASS_TOUGHNESS_CURVE[c].map((v) => nb(v))])),
  rythme: () => table(['Niveau', ...DAMAGE_PACE_LEVELS.map(String)], [['Dégâts', ...DAMAGE_PACE.map((v) => `×${nb(v, 3)}`)]]),
  champions: () =>
    table(
      ['Champion', 'Niveau', 'Classe', 'Puissance', 'PV', 'Première victoire', 'Sceau'],
      BOSSES.map((b) => {
        const p = CHAMPION_PROFILES[b.id];
        return [
          b.name, b.level, NOM[createBossBrute(b).originId as BuildClassId], p.novice ? 'champion d’accueil' : `×${nb(p.powerMult)}`,
          `×${nb(p.hpMult)}`, `${b.rewardXp} XP, ${nb(b.rewardGold, 0)} or, ${p.firstClearShards} éclats`, `${p.sealName} : ${p.sealDesc}`,
        ];
      })
    ),
  depart: () =>
    table(['Classe', 'PV', 'FOR', 'AGI', 'RAP', 'INT'], CLASSES.map((c) => {
      const s = STARTER_ORIGINS.find((o) => o.id === c)!.stats;
      return [NOM[c], s.hp, s.strength, s.agility, s.speed, s.intelligence];
    })),
  niveau70: () => {
    const moyenne = (c: BuildClassId, niv: number) => {
      const l = Array.from({ length: 40 }, (_, k) => generateRivalBrute(`F${k}`, niv, 300 + k, c, standardBuild(c).id).stats);
      return (['hp', 'strength', 'agility', 'speed', 'intelligence'] as const).map((k) => Math.round(l.reduce((t, s) => t + (s[k] ?? 0), 0) / l.length));
    };
    return table(['Classe', 'PV', 'FOR', 'AGI', 'RAP', 'INT'], CLASSES.map((c) => [NOM[c], ...moyenne(c, 70)]));
  },
  xp: () => {
    const l = [1, 5, 10, 20, 30, 40, 50, 60, 70, 74];
    return table(['Niveau', ...l.map(String)], [['XP', ...l.map((x) => nb(getXpForNextLevel(x), 0))]]);
  },
  points: () => {
    const l = [25, 50, 100, 150, 200, 300];
    return table(['Points', ...l.map(String)], [['Donnent', ...l.map((p) => `${Math.round(share(p / 100) * 100)} %`)]]);
  },
  qualites: () => {
    const tous = WEAPON_QUALITY_ALL.reduce((t, x) => t + x.weight, 0);
    return table(['Qualité', ...WEAPON_QUALITY_ALL.map((q) => q.label)], [
      ['Dégâts', ...WEAPON_QUALITY_ALL.map((q) => `×${nb(q.mult)}`)],
      ['Chance', ...WEAPON_QUALITY_ALL.map((q) => `${Math.round((100 * q.weight) / tous)} %`)],
    ]);
  },
  elo: () =>
    table(['Niveau', '1', '10', '20', '30', '40', '50', '60', '70', '75'], [['Points', ...[1, 10, 20, 30, 40, 50, 60, 70, 75].map((l) => nb(getExpectedEloForLevel(l), 0))]]) +
    `\n\nSoin : ${ELO_TUNING.careElo.join(' / ')} points.`,
};

if (process.argv[2] === 'note') {
  const chemin = new URL('../../EQUILIBRAGE.md', import.meta.url);
  let nombre = 0;
  const note = readFileSync(chemin, 'utf8').replace(/<!-- table : (\w+) -->[\s\S]*?<!-- fin -->/g, (_, nom: string) => {
    if (!PARTIES[nom]) throw new Error(`table inconnue dans la note : ${nom}`);
    nombre++;
    return `<!-- table : ${nom} -->\n${PARTIES[nom]()}\n<!-- fin -->`;
  });
  writeFileSync(chemin, note);
  console.log(`${nombre} tables mises à jour dans EQUILIBRAGE.md`);
  process.exit(0);
}

const demandees = (process.argv[2] ?? Object.keys(PARTIES).join(',')).split(',');
for (const p of demandees) {
  if (!PARTIES[p]) {
    console.log(`Partie inconnue : ${p}. Choix : ${Object.keys(PARTIES).join(', ')}`);
    process.exit(1);
  }
  console.log(`\n## ${p}\n\n${PARTIES[p]()}`);
}
