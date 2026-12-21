import React, { useMemo, useState } from 'react';
import { Flame, Shield, Sparkles, Swords } from 'lucide-react';
import { computeFullCombatStats } from '../game/combatStats';
import { MAX_MASTERY_RANK } from '../game/weaponMastery';
import { Brute } from '../game/types';

interface FullCombatStatsPanelProps {
  brute: Brute;
  compact?: boolean;
}

interface StatCellItem {
  id: string;
  label: string;
  value: string;
  gearTag?: string;
  capped?: boolean;
  color: string;
  detail: string;
}

const pct = (v: number) => `${Math.round(v * 100)} %`;

export const FullCombatStatsPanel: React.FC<FullCombatStatsPanelProps> = ({
  brute,
  compact = false,
}) => {
  const full = useMemo(() => computeFullCombatStats(brute), [brute]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const defensiveStats: StatCellItem[] = [
    {
      id: 'dodge',
      label: 'Esquive',
      value: pct(full.dodgeChance),
      gearTag: full.gearContribution.dodgeBonus > 0 ? `+${pct(full.gearContribution.dodgeBonus)} stuff` : undefined,
      capped: full.dodgeCapped,
      color: '#4ADE80',
      detail: 'Chance d’esquiver une attaque à niveau égal (inclut classe, équipement, maîtrise et passifs ; plafond PvP 32 %, modulé par l’écart d’Agilité).',
    },
    {
      id: 'block',
      label: 'Parade',
      value: pct(full.blockChance),
      gearTag: full.gearContribution.blockBonus > 0 ? `+${pct(full.gearContribution.blockBonus)} stuff` : undefined,
      capped: full.blockCapped,
      color: '#38BDF8',
      detail: 'Chance passive de parer un coup et d’en réduire fortement les dégâts (bouclier, arme, classe, maîtrise ; plafond PvP 48 % hors Garde active).',
    },
    {
      id: 'counter',
      label: 'Contre',
      value: pct(full.counterChance),
      gearTag: full.gearContribution.counterBonus > 0 ? `+${pct(full.gearContribution.counterBonus)} stuff` : undefined,
      capped: full.counterCapped,
      color: '#F59E0B',
      detail: 'Chance de riposter immédiatement après une parade ou une esquive (arme, équipement, maîtrise, Sixième Sens ; plafond PvP 45 %).',
    },
    {
      id: 'dr',
      label: 'Réduc. dégâts',
      value: pct(full.damageReduction),
      gearTag: full.gearContribution.damageReduction > 0 ? `+${pct(full.gearContribution.damageReduction)} stuff` : undefined,
      capped: full.drCapped,
      color: '#94A3B8',
      detail: 'Réduction directe des dégâts physiques reçus grâce à l’armure, aux panoplies, aux runes et à Peau de Bronze (plafond PvP 36 %).',
    },
    {
      id: 'spellResist',
      label: 'Résist. sorts',
      value: pct(full.spellResist),
      color: '#A78BFA',
      detail: 'Réduction des dégâts des sorts et techniques adverses (Intelligence, classe, bouclier, armure, talents et panoplies ; plafond 50 %).',
    },
    {
      id: 'controlResist',
      label: 'Résist. contrôle',
      value: pct(full.controlResist),
      color: '#C084FC',
      detail: 'Chance de résister aux étourdissements, filets, silences et désarmements grâce à votre Intelligence.',
    },
  ];

  if (full.reflectRatio > 0) {
    defensiveStats.push({
      id: 'reflect',
      label: 'Renvoi épines',
      value: pct(full.reflectRatio),
      capped: full.reflectCapped,
      color: '#FB7185',
      detail: 'Part des dégâts de mêlée renvoyés à l’attaquant grâce à vos épines et enchantements (plafond PvP 25 %).',
    });
  }

  const offensiveStats: StatCellItem[] = [
    {
      id: 'crit',
      label: 'Critique',
      value: pct(full.critChance),
      gearTag: full.gearContribution.critBonus > 0 ? `+${pct(full.gearContribution.critBonus)} stuff` : undefined,
      capped: full.critCapped,
      color: '#FACC15',
      detail: 'Chance de coup critique (base + Agilité + équipement + maîtrise + classe + bonus Mains Libres ; plafond PvP 52 %).',
    },
    {
      id: 'critDmg',
      label: 'Dégâts crit.',
      value: `${Math.round(full.critDamageMult * 100)} %`,
      gearTag: full.gearContribution.critDamageBonus > 0 ? `+${pct(full.gearContribution.critDamageBonus)} stuff` : undefined,
      color: '#FB923C',
      detail: 'Multiplicateur total de vos coups critiques (base 150 % + bonus d’équipement, maîtrise, classe et passifs).',
    },
    {
      id: 'combo',
      label: 'Combo',
      value: pct(full.comboChance),
      color: '#F472B6',
      detail: 'Chance d’enchaîner 2 à 3 coups d’arme sur un même tour (arme équipée, classe, maîtrise et Mains Libres ; plafond 68 %).',
    },
    {
      id: 'lifesteal',
      label: 'Vol de vie',
      value: pct(full.lifestealRatio),
      gearTag: full.gearContribution.lifestealRatio > 0 ? `+${pct(full.gearContribution.lifestealRatio)} stuff` : undefined,
      capped: full.lifestealCapped,
      color: '#F87171',
      detail: 'Part des dégâts d’arme convertie en soin (équipement, arme, Vampirisme, Soif de Sang ; plafond PvP 35 %).',
    },
    {
      id: 'spellPower',
      label: 'Puiss. sorts',
      value: `+${Math.round((full.spellBoost + full.intSpellPower) * 100)} %`,
      gearTag: full.gearContribution.spellBoost > 0 ? `+${pct(full.gearContribution.spellBoost)} stuff` : undefined,
      color: '#C084FC',
      detail: `Bonus total sur les sorts et techniques : +${pct(full.intSpellPower)} via Intelligence et +${pct(full.spellBoost)} via équipement, maîtrise et passifs.`,
    },
  ];

  if (full.rangedDmgBonus > 0) {
    offensiveStats.push({
      id: 'ranged',
      label: 'Dég. distance',
      value: `+${pct(full.rangedDmgBonus)}`,
      color: '#34D399',
      detail: 'Bonus de dégâts sur les armes à distance (classe, panoplie et talents).',
    });
  }
  if (full.guardBreakBonus > 0) {
    offensiveStats.push({
      id: 'guardBreak',
      label: 'Brise-Garde',
      value: `+${pct(full.guardBreakBonus)}`,
      color: '#F97316',
      detail: 'Bonus de dégâts sur les coups Brise-Garde et contre les cibles en Garde.',
    });
  }

  const resourceStats: StatCellItem[] = [
    {
      id: 'posture',
      label: 'Posture max',
      value: `${full.maxPosture}`,
      gearTag: full.gearContribution.postureBonus > 0 ? `+${full.gearContribution.postureBonus} stuff` : undefined,
      color: '#E6D5BE',
      detail: 'Jauge de Posture : si elle tombe à 0, vous êtes étourdi et vulnérable (+35 % dégâts subis).',
    },
    {
      id: 'rage',
      label: 'Furie départ',
      value: `${full.startingRage} %`,
      gearTag: full.rageGainBonus > 0 ? `+${pct(full.rageGainBonus)} gain` : undefined,
      color: '#FB923C',
      detail: `Furie dès le début du combat (${full.startingRage} %)${full.rageGainBonus > 0 ? ` et +${pct(full.rageGainBonus)} vitesse de charge` : ''}.`,
    },
    {
      id: 'regen',
      label: full.resourceKind === 'mana' ? 'Régén. Mana' : 'Régén. Énergie',
      value: `+${Math.round(full.resourceRegen)}/t`,
      gearTag: full.gearContribution.resourceRegen > 0 ? `+${full.gearContribution.resourceRegen} stuff` : undefined,
      color: full.resourceKind === 'mana' ? '#60A5FA' : '#FACC15',
      detail: 'Ressource récupérée automatiquement à chaque tour pour lancer vos sorts et techniques.',
    },
    {
      id: 'mastery',
      label: `Maîtrise R.${full.masteryRank}`,
      value: `+${full.masteryDamagePct} %`,
      color: '#E8B54A',
      detail: `Rang de maîtrise ${full.masteryRank}/${MAX_MASTERY_RANK} : +${full.masteryDamagePct} % dégâts d’arme + bonus de paliers et de classe permanents.`,
    },
  ];

  const allStats = [...defensiveStats, ...offensiveStats, ...resourceStats];
  const selected = selectedId ? allStats.find((s) => s.id === selectedId) ?? null : null;

  const renderGroup = (title: string, icon: React.ReactNode, items: StatCellItem[]) => (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#A8957D]">
        {icon}
        <span>{title}</span>
      </div>
      <div className={`grid ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'} gap-1.5`}>
        {items.map((item) => {
          const isPicked = selectedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(isPicked ? null : item.id)}
              className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                isPicked
                  ? 'bg-[#2A1F18] border-[#E8B54A]/70'
                  : 'bg-[#16100C] border-[#33261D] hover:border-[#4E3B2B]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-semibold text-[#A8957D] truncate">{item.label}</span>
                {item.capped && (
                  <span className="rounded bg-[#FACC15]/20 px-1 py-0.5 text-[8px] font-extrabold text-[#FACC15] leading-none shrink-0">
                    CAP
                  </span>
                )}
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-1">
                <span className="font-mono-num text-sm font-extrabold" style={{ color: item.color }}>
                  {item.value}
                </span>
                {item.gearTag && (
                  <span className="text-[9px] font-semibold text-[#7A6753] truncate">{item.gearTag}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-3" data-testid="full-combat-stats-panel">
      {/* Récapitulatif des bonus actifs (Base + Stuff / Mains libres) */}
      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
        <span className="rounded-full border border-[#3E2C1F] bg-[#16100C] px-2 py-0.5 text-[#C8B092]">
          {full.equippedGearCount}/6 pièces
        </span>
        {full.activeSetsCount > 0 && (
          <span className="rounded-full border border-[#FACC15]/40 bg-[#2A1D14] px-2 py-0.5 text-[#FEF08A]">
            {full.activeSetsCount} panoplie{full.activeSetsCount > 1 ? 's' : ''}
          </span>
        )}
        {full.gemsCount > 0 && (
          <span className="rounded-full border border-[#38BDF8]/35 bg-[#12202E] px-2 py-0.5 text-[#7DD3FC]">
            ◆ {full.gemsCount} gemme{full.gemsCount > 1 ? 's' : ''}
          </span>
        )}
        {full.enchantsCount > 0 && (
          <span className="rounded-full border border-[#C084FC]/35 bg-[#221530] px-2 py-0.5 text-[#E9D5FF]">
            ✦ {full.enchantsCount} rune{full.enchantsCount > 1 ? 's' : ''}
          </span>
        )}
        {full.noShieldActive && (
          <span className="rounded-full border border-[#FB923C]/45 bg-[#2B1910] px-2 py-0.5 text-[#FDBA74]">
            Mains Libres (+22 % dég · +8 % crit/combo)
          </span>
        )}
        {full.championSeals.unlockedCount > 0 && (
          <span className="rounded-full border border-[#FACC15]/55 bg-[#2B1F0F] px-2 py-0.5 text-[#FEF08A]">
            👑 {full.championSeals.unlockedCount}/9 Sceaux PvE
            {full.championSeals.awakenedCount > 0 ? ` (${full.championSeals.awakenedCount} ★)` : ''}
          </span>
        )}
      </div>

      {/* Détail des 5 stats de base vs bonus stuff */}
      <div className="grid grid-cols-5 gap-1 text-center">
        {(
          [
            { k: 'PV', s: full.core.hp, c: '#F87171' },
            { k: 'FOR', s: full.core.strength, c: '#FB923C' },
            { k: 'AGI', s: full.core.agility, c: '#4ADE80' },
            { k: 'VIT', s: full.core.speed, c: '#38BDF8' },
            { k: 'INT', s: full.core.intelligence, c: '#C084FC' },
          ] as const
        ).map((row) => (
          <div
            key={row.k}
            className="rounded-lg border border-[#33261D] bg-[#140E0B] px-1 py-1.5"
          >
            <div className="text-[9px] font-bold text-[#9A8670]">{row.k}</div>
            <div className="font-mono-num text-xs font-extrabold" style={{ color: row.c }}>
              {row.s.total}
            </div>
            {row.s.bonus > 0 ? (
              <div className="font-mono-num text-[9px] text-[#4ADE80] leading-tight">
                +{row.s.bonus}
              </div>
            ) : (
              <div className="font-mono-num text-[9px] text-[#5D4C3D] leading-tight">base</div>
            )}
          </div>
        ))}
      </div>

      {renderGroup('Défense & Survie', <Shield className="w-3.5 h-3.5 text-[#38BDF8]" />, defensiveStats)}
      {renderGroup('Attaque & Dégâts', <Swords className="w-3.5 h-3.5 text-[#FB923C]" />, offensiveStats)}
      {renderGroup('Ressources & Maîtrise', <Flame className="w-3.5 h-3.5 text-[#E8B54A]" />, resourceStats)}

      {full.championSeals.activeSeals.length > 0 && (
        <div className="rounded-lg border border-[#E8B54A]/35 bg-[#1B130D] p-2.5 space-y-1.5">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FACC15]">
            Sceaux de Champion PvE actifs ({full.championSeals.unlockedCount}/9)
          </div>
          <div className="flex flex-wrap gap-1">
            {full.championSeals.activeSeals.map((s) => (
              <span
                key={s.bossId}
                className="rounded-md border px-1.5 py-0.5 text-[10px] font-bold"
                style={{
                  borderColor: `${s.color}55`,
                  backgroundColor: `${s.color}18`,
                  color: s.color,
                }}
              >
                {s.awakened ? '★ ' : '◆ '}
                {s.name} · <span className="text-[#FAF1E2]">{s.desc}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {selected ? (
        <div className="rounded-lg border border-[#E8B54A]/45 bg-[#1B130D] px-3 py-2 text-xs text-[#E6D5BE] leading-relaxed flex items-start gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[#E8B54A] shrink-0 mt-0.5" />
          <p>
            <strong style={{ color: selected.color }}>{selected.label} ({selected.value}) :</strong>{' '}
            {selected.detail}
          </p>
        </div>
      ) : (
        <p className="text-[10px] text-[#7A6753] text-center">
          Touchez une statistique pour voir comment elle est calculée en combat.
        </p>
      )}
    </div>
  );
};
