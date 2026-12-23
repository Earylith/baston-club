import React, { useMemo, useState } from 'react';
import { ScalingStat } from '../game/attributes';
import { WEAPONS } from '../game/catalog';
import { computeFullCombatStats, FullCombatStats, PointStat } from '../game/combatStats';
import { points } from '../game/points';
import { describeProperty, PROPERTIES } from '../game/properties';
import { MAX_MASTERY_RANK } from '../game/weaponMastery';
import { Brute } from '../game/types';
import { AffinityPills } from './Affinity';

interface FullCombatStatsPanelProps {
  brute: Brute;
  compact?: boolean;
}

interface StatCellItem {
  id: string;
  label: string;
  value: string;
  /** points cumulés derrière le pourcentage */
  pts?: number;
  color: string;
  detail: string;
}

const pct = (v: number) => `${Math.round(v * 100)} %`;
const plus = (v: number) => `+${Math.round(v * 100)} %`;
const dec = (v: number) => v.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const STAT_COLOR: Record<ScalingStat, string> = {
  hp: '#F87171',
  strength: '#FB923C',
  agility: '#4ADE80',
  speed: '#38BDF8',
  intelligence: '#C084FC',
};

/** Ce que chaque caractéristique apporte à CE combattant, chiffres compris. */
function coreDetails(full: FullCombatStats): Record<ScalingStat, string> {
  const a = full.attributes;
  return {
    hp: 'Vos PV en combat. Les soins, les barrières et la Masse se calculent dessus, et certaines armes en tirent leurs dégâts.',
    strength: `${plus(a.impact)} de dégâts à tous vos coups d’arme, ${plus(a.critDamage)} sur les critiques, ${plus(a.posture)} de dégâts de posture, et vos parades retiennent ${pct(a.guard)} de plus.`,
    agility: `+${points(a.crit)} Critique, +${points(a.dodge)} Esquive, +${points(a.counter)} Contre. Votre précision retire ${pct(a.precision)} de l’esquive et des résistances adverses.`,
    speed: `Vous jouez ${dec(full.turnsPerTen)} tours quand un combattant moyen en joue 10. +${points(a.combo)} Combo, et de l’avance sur le premier tour.`,
    intelligence: `${plus(a.spellPower)} aux sorts, techniques et spécial, ${plus(a.affliction)} aux brûlures, poisons et saignements, ${plus(a.healing)} aux soins et barrières, ${pct(a.controlResist)} de résistance aux contrôles.`,
  };
}

const RULE = '100 points donnent 50 %, 200 en donnent 67 %, 300 en donnent 75 % : chaque point compte, toujours un peu moins que le précédent.';

export const FullCombatStatsPanel: React.FC<FullCombatStatsPanelProps> = ({ brute }) => {
  const full = useMemo(() => computeFullCombatStats(brute), [brute]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const p = (k: PointStat) => Math.round(full.points[k] * 100);
  const details = coreDetails(full);
  const weapon = full.activeWeaponId ? WEAPONS[full.activeWeaponId] : null;

  const attack: StatCellItem[] = [
    { id: 'crit', label: 'Critique', value: pct(full.critChance), pts: p('crit'), color: '#FACC15',
      detail: `Chance de coup critique, armes et sorts. Agilité, équipement, classe, maîtrise et passifs s’additionnent. ${RULE}` },
    { id: 'critDmg', label: 'Dégâts critiques', value: `× ${full.critDamageMult.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}`, pts: p('critDamage'), color: '#FB923C',
      detail: 'Un critique multiplie les dégâts par cette valeur : 1,5 au départ, plus la Force et vos points de Dégâts critiques.' },
    { id: 'combo', label: 'Combo', value: pct(full.comboChance), pts: p('combo'), color: '#F472B6',
      detail: `Chance de frapper une deuxième fois dans le même tour, parfois une troisième. Les armes doubles ont le deuxième coup d’office. ${RULE}` },
    { id: 'lifesteal', label: 'Vol de vie', value: pct(full.lifestealRatio), pts: p('lifesteal'), color: '#F87171',
      detail: 'Part des dégâts de vos coups d’arme rendue en PV.' },
    { id: 'spellPower', label: 'Sorts et techniques', value: plus((1 + full.intSpellPower) * (1 + full.spellBoost) - 1), pts: p('spellBoost'), color: '#C084FC',
      detail: `${plus(full.intSpellPower)} grâce à l’Intelligence et ${plus(full.spellBoost)} grâce aux points de Puissance des sorts. Réserve pleine, un sort frappe 20 % plus fort ; réserve vide, 20 % moins fort.` },
    { id: 'posture', label: 'Dégâts de posture', value: plus(full.postureDmgMult - 1), color: '#D79A55',
      detail: 'Vos coups usent la posture adverse. À zéro, la cible perd son tour et encaisse 35 % de dégâts en plus.' },
    { id: 'dot', label: 'Brûlures, poisons', value: plus(full.afflictionMult - 1), color: '#A3C552',
      detail: 'Bonus aux brûlures, poisons et saignements que vous infligez : Intelligence, talents et propriété Contagion.' },
  ];
  if (full.rangedDmgBonus > 0) attack.push({ id: 'ranged', label: 'Dégâts à distance', value: plus(full.rangedDmgBonus), color: '#34D399', detail: 'Bonus aux armes à distance : classe, panoplie et talents.' });
  if (full.guardBreakBonus > 0) attack.push({ id: 'guardBreak', label: 'Brise-Garde', value: plus(full.guardBreakBonus), color: '#F97316', detail: 'Bonus aux coups lourds et contre une cible en Garde.' });

  const defense: StatCellItem[] = [
    { id: 'dodge', label: 'Esquive', value: pct(full.dodgeChance), pts: p('dodge'), color: '#4ADE80',
      detail: `Chance d’éviter un coup d’arme, avant la précision de l’adversaire. ${RULE}` },
    { id: 'block', label: 'Parade', value: pct(full.blockChance), pts: p('block'), color: '#38BDF8',
      detail: `Chance de parer un coup. Un coup paré ne fait plus que ${pct(full.blockedShare)} de ses dégâts (la Force resserre la garde).` },
    { id: 'counter', label: 'Contre', value: pct(full.counterChance), pts: p('counter'), color: '#F59E0B',
      detail: 'Chance de riposter tout de suite après une attaque adverse.' },
    { id: 'dr', label: 'Armure', value: pct(full.damageReduction), pts: p('damageReduction'), color: '#94A3B8',
      detail: 'Part des dégâts d’arme arrêtée par vos pièces. Une partie sert aussi contre les sorts.' },
    { id: 'spellResist', label: 'Résistance aux sorts', value: pct(full.spellResist), color: '#A78BFA',
      detail: 'Part des dégâts de sorts et de techniques arrêtée : armure, bouclier, classe, panoplies et Intelligence. 50 % au plus.' },
    { id: 'controlResist', label: 'Résistance aux contrôles', value: pct(full.controlResist), color: '#C084FC',
      detail: 'Chance d’ignorer un étourdissement, un filet, un silence ou un désarmement : Intelligence et propriété Ténacité. 60 % au plus.' },
    { id: 'healing', label: 'Soins et barrières', value: plus(full.healingMult - 1), color: '#58B368',
      detail: 'Vos soins et vos barrières gagnent cette part grâce à l’Intelligence.' },
  ];
  if (full.reflectRatio > 0) defense.push({ id: 'reflect', label: 'Renvoi', value: pct(full.reflectRatio), pts: p('reflect'), color: '#FB7185', detail: 'Part des dégâts de mêlée rendue à celui qui vous frappe.' });

  const rhythm: StatCellItem[] = [
    { id: 'turns', label: 'Tours joués pour 10', value: dec(full.turnsPerTen), color: '#7FB6F2',
      detail: 'Votre rythme face à un combattant moyen de votre niveau. Seule la Rapidité le fait monter.' },
    { id: 'maxPosture', label: 'Posture max', value: `${full.maxPosture}`, color: '#E6D5BE',
      detail: 'À zéro, vous perdez votre tour et encaissez 35 % de dégâts en plus.' },
    { id: 'rage', label: 'Furie au départ', value: `${full.startingRage} %`, color: '#FB923C',
      detail: `Votre jauge de Furie au début du combat${full.rageGainBonus > 0 ? `. Elle monte aussi ${pct(full.rageGainBonus)} plus vite` : ''}. La Furie est toujours critique et suit votre meilleure caractéristique.` },
    { id: 'regen', label: full.resourceKind === 'mana' ? 'Mana par tour' : 'Énergie par tour', value: `+${Math.round(full.resourceRegen)}`, color: full.resourceKind === 'mana' ? '#60A5FA' : '#FACC15',
      detail: 'Ce que vous récupérez à chaque tour pour payer sorts et techniques. Une réserve pleine les rend plus forts.' },
    { id: 'mastery', label: `Maîtrise, rang ${full.masteryRank}`, value: `+${full.masteryDamagePct} %`, color: '#E8B54A',
      detail: `Rang ${full.masteryRank} sur ${MAX_MASTERY_RANK} : +${full.masteryDamagePct} % de dégâts d’arme, et un bonus de classe à chaque rang.` },
  ];

  const core = (['hp', 'strength', 'agility', 'speed', 'intelligence'] as const).map((k) => ({
    k,
    label: { hp: 'PV', strength: 'Force', agility: 'Agilité', speed: 'Rapidité', intelligence: 'Intelligence' }[k],
    s: full.core[k],
  }));
  const all = [...attack, ...defense, ...rhythm];
  const selected = selectedId ? all.find((s) => s.id === selectedId) ?? null : null;
  const selectedCore = selectedId ? core.find((c) => c.k === selectedId) ?? null : null;
  const pick = (id: string) => setSelectedId(selectedId === id ? null : id);

  const renderGroup = (title: string, items: StatCellItem[]) => (
    <div className="space-y-1.5">
      <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#A8957D]">{title}</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {items.map((item) => {
          const picked = selectedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={picked}
              onClick={() => pick(item.id)}
              className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                picked ? 'bg-[#2A1F18] border-[#E8B54A]' : 'bg-[#16100C] border-[#33261D] hover:border-[#4E3B2B]'
              }`}
            >
              <span className="block text-[11px] font-semibold text-[#A8957D] leading-snug">{item.label}</span>
              <span className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="font-mono-num text-sm font-extrabold" style={{ color: item.color }}>{item.value}</span>
                {item.pts !== undefined && <span className="font-mono-num text-[11px] text-[#958169]">{item.pts} pts</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-3.5" data-testid="full-combat-stats-panel">
      <div className="grid grid-cols-5 gap-1 text-center">
        {core.map(({ k, label, s }) => (
          <button
            key={k}
            type="button"
            aria-pressed={selectedId === k}
            onClick={() => pick(k)}
            className={`rounded-lg border px-0.5 py-1.5 cursor-pointer transition-colors ${
              selectedId === k ? 'bg-[#2A1F18] border-[#E8B54A]' : 'bg-[#140E0B] border-[#33261D] hover:border-[#4E3B2B]'
            }`}
          >
            <span className="block text-[10px] font-semibold text-[#A8957D] tracking-tight">{label}</span>
            <span className="block font-mono-num text-sm font-extrabold" style={{ color: STAT_COLOR[k] }}>{s.total}</span>
            <span className="block font-mono-num text-[10px] leading-tight text-[#958169]">{s.bonus > 0 ? `dont ${s.bonus}` : 'sans bonus'}</span>
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-[#33261D] bg-[#16100C] px-3 py-2.5 space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-[13px] font-bold text-[#F3E9D8]">{weapon ? weapon.name : 'Poings'}</span>
          <span className="font-mono-num text-sm font-extrabold text-[#F3E9D8]">
            {full.hitDmg.min} à {full.hitDmg.max} <span className="text-[11px] font-semibold text-[#A8957D]">par coup</span>
          </span>
        </div>
        <AffinityPills scaling={full.scaling} />
        <p className="text-[11px] leading-snug text-[#A8957D]">
          {pct(full.hitStatShare)} de ces dégâts viennent de vos caractéristiques, selon l’affinité de l’arme.
        </p>
      </div>

      {renderGroup('Attaque', attack)}
      {renderGroup('Défense', defense)}
      {renderGroup('Rythme et ressources', rhythm)}

      <div className="space-y-1.5">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#A8957D]">Propriétés actives</h3>
        {full.properties.length === 0 ? (
          <p className="text-xs text-[#A8957D] leading-snug">
            Aucune pour l’instant. Les ensembles à thème, les pièces uniques, les gemmes et certaines armes en portent.
          </p>
        ) : (
          <ul className="space-y-1">
            {full.properties.map(({ id, value, capped }) => (
              <li key={id} className="rounded-lg border border-[#33261D] bg-[#16100C] px-2.5 py-1.5 text-xs leading-snug text-[#E6D5BE]">
                <strong style={{ color: PROPERTIES[id].color }}>{PROPERTIES[id].name}</strong> : {describeProperty(id, value)}
                {capped && <span className="text-[#E8B54A]"> (au maximum)</span>}
              </li>
            ))}
          </ul>
        )}
      </div>

      {full.championSeals.activeSeals.length > 0 && (
        <div className="space-y-1.5">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#A8957D]">
            Sceaux de champion, {full.championSeals.unlockedCount} sur 9
          </h3>
          <ul className="flex flex-wrap gap-1">
            {full.championSeals.activeSeals.map((s) => (
              <li key={s.bossId} className="rounded-md border border-[#33261D] bg-[#16100C] px-2 py-1 text-[11px] text-[#E6D5BE]">
                <strong style={{ color: s.color }}>{s.name}</strong> : {s.desc}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div aria-live="polite" className="rounded-lg border border-[#33261D] bg-[#1B130D] px-3 py-2 text-xs text-[#E6D5BE] leading-relaxed">
        {selected ? (
          <p>
            <strong style={{ color: selected.color }}>{selected.label}, {selected.value}{selected.pts !== undefined ? ` (${selected.pts} points)` : ''}.</strong> {selected.detail}
          </p>
        ) : selectedCore ? (
          <p>
            <strong style={{ color: STAT_COLOR[selectedCore.k] }}>{selectedCore.label}, {selectedCore.s.total}.</strong> {details[selectedCore.k]}
          </p>
        ) : (
          <p className="text-[#A8957D]">Touchez une valeur pour voir ce qu’elle fait en combat.{full.noShieldActive ? ` Sans bouclier : +22 % de dégâts, +14 Critique, +12 Combo.` : ''}</p>
        )}
      </div>
    </div>
  );
};
