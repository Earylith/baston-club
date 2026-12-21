import React, { useMemo, useState } from 'react';
import { Check, Plus, Scale, X } from 'lucide-react';
import {
  canClassUseItem,
  COMBAT_CAPS,
  computePowerRating,
  getBruteCombatClass,
  getGearUpgradeCost,
  getItemMinLevel,
  getWeaponQuality,
  getWeaponQualityInfo,
  RARITY_META,
} from '../game/balance';
import { getEquippedActiveSpells, MAX_EQUIPPED_SPELLS } from '../game/bruteGenerator';
import { GEAR, getWeaponUpgradeCost, SKILLS, WEAPONS } from '../game/catalog';
import { describeGearBonuses, describeWeaponDamage, slotLabel } from '../game/describe';
import { computeActiveGearSets, getGearSetForItem } from '../game/gearSets';
import { describeSpell, getSpellSpec } from '../game/spells';
import { soundEngine } from '../game/soundEngine';
import { Brute, GearDef, GearSlot, SkillId, WeaponId } from '../game/types';
import { GearIconSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { ComparableItem, InlineCompareCard, ItemCompareModal } from './ItemComparePanel';
import { canCompareItems } from '../game/itemCompare';
import { Btn, Chip, DetailPane, ItemTile, PanelTitle, RarityDot, Row, SpellGlyph, TileGrid, useIsDesktop } from './kit';

const SLOTS: GearSlot[] = ['helm', 'shoulders', 'armor', 'gloves', 'amulet', 'shield'];
const SLOT_NAME: Record<GearSlot, string> = {
  helm: 'Casque',
  shoulders: 'Épaulières',
  armor: 'Plastron',
  gloves: 'Gantelets',
  amulet: 'Amulette',
  shield: 'Bouclier',
};

const SLOT_SHORT: Record<GearSlot, string> = { helm: 'Tête', shoulders: 'Épaules', armor: 'Torse', gloves: 'Mains', amulet: 'Cou', shield: 'Bouclier' };

type Bag = 'gear' | 'weapons' | 'spells';
type Sel = { kind: 'gear'; id: string } | { kind: 'weapon'; id: WeaponId } | { kind: 'spell'; id: SkillId } | null;

/**
 * Onglet Équipement de l'Atelier : ce que porte le combattant, son inventaire en tuiles,
 * et la fiche de l'objet choisi (équiper, renforcer, emporter un sort).
 */
export const EquipmentTab: React.FC<{
  brute: Brute;
  onUpdateBrute: (b: Brute) => void;
  onPreviewWeapon?: (w: WeaponId) => void;
  onGoShop: () => void;
}> = ({ brute, onUpdateBrute, onPreviewWeapon, onGoShop }) => {
  const desktop = useIsDesktop();
  const cls = useMemo(() => getBruteCombatClass(brute), [brute]);
  const power = useMemo(() => computePowerRating(brute), [brute]);
  const [bag, setBag] = useState<Bag>('gear');
  const [slot, setSlot] = useState<'all' | GearSlot>('all');
  const [picked, setSel] = useState<Sel>(null);
  const [pinnedCompare, setPinnedCompare] = useState<ComparableItem | null>(null);
  const [comparePair, setComparePair] = useState<{ left: ComparableItem; right: ComparableItem; leftTag: string; rightTag: string } | null>(null);

  const equipped = brute.equippedGear ?? {};
  const owned = brute.ownedGear ?? [];
  const gUp = brute.gearUpgrades ?? {};
  const wUp = brute.weaponUpgrades ?? {};
  const spells = getEquippedActiveSpells(brute);
  const inHand = brute.favoriteWeapon ?? brute.weapons[0] ?? null;
  // Sur ordinateur, le panneau de droite n’est jamais vide : l’arme en main par défaut.
  const sel: Sel = picked ?? (desktop && inHand ? { kind: 'weapon', id: inHand } : null);
  const activeSkills = brute.skills.filter((id) => SKILLS[id]?.kind === 'active');
  const passives = brute.skills.filter((id) => SKILLS[id]?.kind === 'passive');
  const sets = computeActiveGearSets(brute).filter((s) => s.activeTiers.length > 0);

  const bagGear = owned
    .map((id) => GEAR[id])
    .filter((g): g is GearDef => !!g && (slot === 'all' || g.slot === slot))
    .sort((a, b) => getItemMinLevel(b) - getItemMinLevel(a));
  const bagWeapons = [...brute.weapons].sort((a, b) => getItemMinLevel(WEAPONS[b]) - getItemMinLevel(WEAPONS[a]));

  const pinItemForCompare = (item: ComparableItem) => {
    setPinnedCompare((prev) => {
      if (prev && prev.kind === item.kind && prev.item.id === item.item.id) return null;
      return item;
    });
    if (item.kind === 'gear') {
      setBag('gear');
      setSlot(item.item.slot);
    } else {
      setBag('weapons');
    }
    if (!desktop) setSel(null);
  };

  const pickGear = (id: string) => {
    soundEngine.playClick();
    const g = GEAR[id as keyof typeof GEAR];
    if (pinnedCompare && g && canCompareItems(pinnedCompare, { kind: 'gear', item: g })) {
      setComparePair({
        left: pinnedCompare,
        right: { kind: 'gear', item: g },
        leftTag: 'Épinglé',
        rightTag: 'Comparé',
      });
      setPinnedCompare(null);
      return;
    }
    setSel({ kind: 'gear', id });
  };

  const pickWeapon = (id: WeaponId) => {
    soundEngine.playClick();
    onPreviewWeapon?.(id);
    const w = WEAPONS[id];
    if (pinnedCompare && w && canCompareItems(pinnedCompare, { kind: 'weapon', item: w })) {
      setComparePair({
        left: pinnedCompare,
        right: { kind: 'weapon', item: w },
        leftTag: 'Épinglé',
        rightTag: 'Comparé',
      });
      setPinnedCompare(null);
      return;
    }
    setSel({ kind: 'weapon', id });
  };

  /* ---------- actions ---------- */
  const toggleGear = (g: GearDef) => {
    if (!canClassUseItem(g, cls.id)) return;
    soundEngine.playClick();
    const on = equipped[g.slot] === g.id;
    onUpdateBrute({ ...brute, equippedGear: { ...equipped, [g.slot]: on ? null : g.id } });
  };
  const upGear = (g: GearDef) => {
    const t = gUp[g.id] ?? 0;
    const cost = getGearUpgradeCost(g.id, t);
    if (t >= COMBAT_CAPS.maxUpgradeTier || brute.gold < cost) return;
    soundEngine.playParryPerfect();
    onUpdateBrute({ ...brute, gold: brute.gold - cost, gearUpgrades: { ...gUp, [g.id]: t + 1 } });
  };
  const takeWeapon = (w: WeaponId) => {
    soundEngine.playWhoosh(false);
    onPreviewWeapon?.(w);
    onUpdateBrute({ ...brute, favoriteWeapon: w });
  };
  const upWeapon = (w: WeaponId) => {
    const t = wUp[w] ?? 0;
    const cost = getWeaponUpgradeCost(w, t);
    if (t >= COMBAT_CAPS.maxUpgradeTier || brute.gold < cost) return;
    soundEngine.playParryPerfect();
    onPreviewWeapon?.(w);
    onUpdateBrute({ ...brute, gold: brute.gold - cost, weaponUpgrades: { ...wUp, [w]: t + 1 } });
  };
  const toggleSpell = (id: SkillId) => {
    soundEngine.playClick();
    const cur = [...spells];
    const i = cur.indexOf(id);
    if (i >= 0) cur.splice(i, 1);
    else {
      if (cur.length >= MAX_EQUIPPED_SPELLS) cur.shift();
      cur.push(id);
    }
    onUpdateBrute({ ...brute, equippedSpells: cur });
  };

  /* ---------- fiche ---------- */
  const upgradeBtn = (tier: number, cost: number, onUp: () => void) =>
    tier >= COMBAT_CAPS.maxUpgradeTier ? (
      <Btn kind="ghost" block disabled>
        Renfort maximal
      </Btn>
    ) : (
      <Btn kind="ghost" block disabled={brute.gold < cost} onClick={onUp}>
        Renforcer +{tier + 1} · {cost.toLocaleString('fr-FR')} or
      </Btn>
    );

  const detail = (() => {
    if (!sel) return null;
    let head: React.ReactNode;
    let body: React.ReactNode;
    let actions: React.ReactNode;
    if (sel.kind === 'gear') {
      const g = GEAR[sel.id as keyof typeof GEAR];
      if (!g) return null;
      const t = gUp[g.id] ?? 0;
      const on = equipped[g.slot] === g.id;
      const curGear = equipped[g.slot] ? GEAR[equipped[g.slot] as keyof typeof GEAR] ?? null : null;
      const set = getGearSetForItem(g.id);
      const cnt = set ? computeActiveGearSets(brute).find((s) => s.set.id === set.id)?.equippedCount ?? 0 : 0;
      const candidateItem: ComparableItem = { kind: 'gear', item: g };
      const currentItem: ComparableItem | null = curGear ? { kind: 'gear', item: curGear } : null;
      head = <Head icon={<GearIconSvg slot={g.slot} gearId={g.id} size={40} />} name={`${g.name}${t ? ` +${t}` : ''}`} rarity={g.rarity} sub={slotLabel(g.slot, cls.id, g)} />;
      body = (
        <>
          <Chips lines={describeGearBonuses(g, t, cls.id)} />
          {!on ? (
            <InlineCompareCard
              brute={brute}
              current={currentItem}
              candidate={candidateItem}
              isPinnedForCompare={pinnedCompare?.kind === 'gear' && pinnedCompare.item.id === g.id}
              onPinForCompare={() => pinItemForCompare(candidateItem)}
              onOpenFullCompare={
                currentItem
                  ? () =>
                      setComparePair({
                        left: currentItem,
                        right: candidateItem,
                        leftTag: 'Porté',
                        rightTag: 'En sac',
                      })
                  : undefined
              }
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                pinItemForCompare(candidateItem);
              }}
              className="mt-2.5 w-full min-h-[34px] rounded-lg border border-[#3E2E22] bg-[#16100C] hover:border-[#E8B54A] px-3 text-xs font-bold text-[#FEF08A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              Comparer à un autre {slotLabel(g.slot, cls.id, g)}
            </button>
          )}
          {set && (
            <div className="pt-2 space-y-1">
              <PanelTitle>Panoplie {set.shortName}</PanelTitle>
              {set.bonuses.map((b) => (
                <p key={b.requiredPieces} className={`text-xs leading-snug ${cnt >= b.requiredPieces ? 'text-[#4ADE80]' : 'text-[#7A6753]'}`}>
                  <span className="font-mono-num font-bold">{b.requiredPieces} p.</span> {b.passiveTitle ? `${b.passiveTitle} : ` : ''}
                  {b.label}
                </p>
              ))}
            </div>
          )}
        </>
      );
      actions = (
        <>
          <Btn kind={on ? 'ghost' : 'gold'} block size="lg" onClick={() => toggleGear(g)}>
            {on ? 'Retirer' : 'Équiper'}
          </Btn>
          {upgradeBtn(t, getGearUpgradeCost(g.id, t), () => upGear(g))}
        </>
      );
    } else if (sel.kind === 'weapon') {
      const w = WEAPONS[sel.id];
      const t = wUp[w.id] ?? 0;
      const q = getWeaponQuality(brute, w.id);
      const curWep = inHand ? WEAPONS[inHand] ?? null : null;
      const candidateItem: ComparableItem = { kind: 'weapon', item: w };
      const currentItem: ComparableItem | null = curWep ? { kind: 'weapon', item: curWep } : null;
      head = <Head icon={<WeaponIconSvg weaponId={w.id} size={40} />} name={`${w.name}${t ? ` +${t}` : ''}`} rarity={w.rarity} sub="Arme" />;
      body = (
        <>
          <Row label="Dégâts" value={describeWeaponDamage(w, q)} />
          {t > 0 && <Row label="Renfort" value={`+${Math.round(t * COMBAT_CAPS.weaponDamageBonusPerTier * 100)} % dégâts`} tone="up" />}
          <Row
            label="Qualité"
            value={
              <span style={{ color: getWeaponQualityInfo(q).color }}>
                {getWeaponQualityInfo(q).label}
                {q !== 0 ? ` (${Math.round((getWeaponQualityInfo(q).mult - 1) * 100) > 0 ? '+' : ''}${Math.round((getWeaponQualityInfo(q).mult - 1) * 100)} %)` : ''}
              </span>
            }
          />
          {inHand !== w.id ? (
            <InlineCompareCard
              brute={brute}
              current={currentItem}
              candidate={candidateItem}
              isPinnedForCompare={pinnedCompare?.kind === 'weapon' && pinnedCompare.item.id === w.id}
              onPinForCompare={() => pinItemForCompare(candidateItem)}
              onOpenFullCompare={
                currentItem
                  ? () =>
                      setComparePair({
                        left: currentItem,
                        right: candidateItem,
                        leftTag: 'En main',
                        rightTag: 'Arsenal',
                      })
                  : undefined
              }
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                pinItemForCompare(candidateItem);
              }}
              className="mt-2.5 w-full min-h-[34px] rounded-lg border border-[#3E2E22] bg-[#16100C] hover:border-[#E8B54A] px-3 text-xs font-bold text-[#FEF08A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              Comparer à une autre arme
            </button>
          )}
          <p className="pt-2 text-xs text-[#7A6753] leading-relaxed">{w.description}</p>
        </>
      );
      actions = (
        <>
          <Btn kind={inHand === w.id ? 'ghost' : 'gold'} block size="lg" disabled={inHand === w.id} onClick={() => takeWeapon(w.id)}>
            {inHand === w.id ? 'En main' : 'Prendre en main'}
          </Btn>
          {upgradeBtn(t, getWeaponUpgradeCost(w.id, t), () => upWeapon(w.id))}
        </>
      );
    } else {
      const s = SKILLS[sel.id];
      const spec = getSpellSpec(s.id);
      const on = spells.includes(s.id);
      head = <Head icon={<SpellGlyph skill={s} size={40} />} name={s.name} rarity={s.rarity} sub={s.kind === 'active' ? (cls.id === 'arcaniste' ? 'Sort' : 'Technique') : 'Passif, toujours actif'} />;
      body = <p className="text-sm text-[#E6D5BE] leading-relaxed">{spec ? describeSpell(spec) : s.description}</p>;
      actions =
        s.kind === 'active' ? (
          <Btn kind={on ? 'ghost' : 'gold'} block size="lg" onClick={() => toggleSpell(s.id)}>
            {on ? 'Laisser au camp' : `Emporter au combat (${spells.length}/${MAX_EQUIPPED_SPELLS})`}
          </Btn>
        ) : null;
    }
    return (
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
          {head}
          {body}
        </div>
        {actions && <div className="shrink-0 p-3 border-t border-[#33261D] space-y-2">{actions}</div>}
      </div>
    );
  })();

  /* ---------- rendu ---------- */
  const slotTile = (s: GearSlot) => {
    const id = equipped[s];
    const g = id ? GEAR[id] : null;
    return (
      <button
        key={s}
        type="button"
        data-testid={`slot-${s}`}
        onClick={() => {
          soundEngine.playClick();
          if (g) pickGear(g.id);
          else {
            setBag('gear');
            setSlot(s);
          }
        }}
        title={g ? g.name : `${s === 'shield' ? slotLabel('shield', cls.id) : SLOT_NAME[s]} : vide`}
        className={`rounded-lg bg-[#18120E] border p-1.5 flex flex-col items-center gap-1 cursor-pointer ${
          sel?.kind === 'gear' && g && sel.id === g.id ? 'border-[#F3E9D8]' : 'border-[#33261D] hover:border-[#5A4535]'
        }`}
      >
        <span className="relative w-full aspect-square rounded-md flex items-center justify-center">
          <GearIconSvg slot={s} gearId={g ? g.id : null} size={30} />
          {g && <span className="absolute inset-x-1 bottom-0 h-[3px] rounded" style={{ backgroundColor: RARITY_META[g.rarity].hex }} />}
          {g && (gUp[g.id] ?? 0) > 0 && <span className="absolute top-0 right-0.5 text-[10px] font-bold text-[#E8B54A]">+{gUp[g.id]}</span>}
        </span>
        <span className="hidden @lg:block text-[10px] text-[#A8957D] truncate w-full text-center">{s === 'shield' ? slotLabel('shield', cls.id) : SLOT_SHORT[s]}</span>
      </button>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex gap-4">
      <div className="flex-1 min-w-0 min-h-0 lg:overflow-y-auto lg:pr-1 space-y-4 pb-2" data-testid="equipment-tab">
        {pinnedCompare && (
          <div
            data-testid="bag-compare-pin-banner"
            className="rounded-xl border border-[#FACC15]/60 bg-[#2E200E] px-3 py-2 text-xs text-[#FEF08A] flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-1.5 min-w-0">
              <Scale className="w-4 h-4 shrink-0 text-[#FACC15]" />
              <span className="truncate">
                Comparaison ({pinnedCompare.kind === 'gear' ? slotLabel(pinnedCompare.item.slot, cls.id, pinnedCompare.item) : 'Arme'}) :{' '}
                <strong>{pinnedCompare.item.name}</strong> · Touchez un autre{' '}
                {pinnedCompare.kind === 'gear' ? slotLabel(pinnedCompare.item.slot, cls.id, pinnedCompare.item) : 'modèle d’arme'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setPinnedCompare(null)}
              className="shrink-0 p-1 rounded hover:bg-black/25 cursor-pointer"
              aria-label="Annuler la comparaison"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        <div className="space-y-2 @container">
          <PanelTitle right={<span className="text-xs font-mono-num text-[#A8957D]">IP {power}</span>}>Porté</PanelTitle>
          <div className="grid grid-cols-4 @xs:grid-cols-7 gap-1.5 @md:gap-2">
            {inHand && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setSel({ kind: 'weapon', id: inHand });
                }}
                title={WEAPONS[inHand].name}
                className={`rounded-lg bg-[#18120E] border p-1.5 flex flex-col items-center gap-1 cursor-pointer ${
                  sel?.kind === 'weapon' && sel.id === inHand ? 'border-[#F3E9D8]' : 'border-[#33261D] hover:border-[#5A4535]'
                }`}
              >
                <span className="relative w-full aspect-square flex items-center justify-center">
                  <WeaponIconSvg weaponId={inHand} size={30} />
                  <span className="absolute inset-x-1 bottom-0 h-[3px] rounded" style={{ backgroundColor: RARITY_META[WEAPONS[inHand].rarity].hex }} />
                </span>
                <span className="hidden @lg:block text-[10px] text-[#A8957D]">Arme</span>
              </button>
            )}
            {SLOTS.map(slotTile)}
          </div>
          {sets.length > 0 && (
            <p className="text-xs text-[#4ADE80]">
              {sets.map((s) => `Panoplie ${s.set.shortName} : ${s.equippedCount} pièces`).join(' · ')}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <Chip active={bag === 'gear'} onClick={() => setBag('gear')}>
                Pièces · {owned.length}
              </Chip>
              <Chip active={bag === 'weapons'} onClick={() => setBag('weapons')}>
                Armes · {brute.weapons.length}
              </Chip>
              <Chip active={bag === 'spells'} onClick={() => setBag('spells')}>
                {cls.id === 'arcaniste' ? 'Sorts' : 'Techniques'} · {spells.length}/{MAX_EQUIPPED_SPELLS}
              </Chip>
            </div>
            <Btn kind="quiet" size="sm" onClick={onGoShop}>
              <Plus className="w-4 h-4" />
              Boutique
            </Btn>
          </div>

          {bag === 'gear' && (
            <>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                <Chip active={slot === 'all'} onClick={() => setSlot('all')}>
                  Tout
                </Chip>
                {SLOTS.map((s) => (
                  <Chip key={s} active={slot === s} onClick={() => setSlot(s)}>
                    {s === 'shield' ? slotLabel('shield', cls.id) : SLOT_NAME[s]}
                  </Chip>
                ))}
              </div>
              {bagGear.length === 0 ? (
                <p className="text-sm text-[#6B5A48] py-6">Rien pour cet emplacement. La Boutique et les coffres en donnent.</p>
              ) : (
                <TileGrid min={88}>
                  {bagGear.map((g) => (
                    <ItemTile
                      key={g.id}
                      icon={<GearIconSvg slot={g.slot} gearId={g.id} size={40} />}
                      rarity={g.rarity}
                      name={g.name}
                      selected={sel?.kind === 'gear' && sel.id === g.id}
                      state={equipped[g.slot] === g.id ? 'equipped' : 'owned'}
                      corner={(gUp[g.id] ?? 0) > 0 ? <span className="text-[10px] font-bold text-[#E8B54A]">+{gUp[g.id]}</span> : undefined}
                      onClick={() => pickGear(g.id)}
                    />
                  ))}
                </TileGrid>
              )}
            </>
          )}

          {bag === 'weapons' && (
            <TileGrid min={88}>
              {bagWeapons.map((w) => (
                <ItemTile
                  key={w}
                  icon={<WeaponIconSvg weaponId={w} size={40} />}
                  rarity={WEAPONS[w].rarity}
                  name={WEAPONS[w].name}
                  selected={sel?.kind === 'weapon' && sel.id === w}
                  state={inHand === w ? 'equipped' : 'owned'}
                  corner={(wUp[w] ?? 0) > 0 ? <span className="text-[10px] font-bold text-[#E8B54A]">+{wUp[w]}</span> : undefined}
                  onClick={() => pickWeapon(w)}
                />
              ))}
            </TileGrid>
          )}

          {bag === 'spells' && (
            <div className="space-y-4">
              <TileGrid min={88}>
                {activeSkills.map((id) => {
                  const s = SKILLS[id];
                  const on = spells.includes(id);
                  return (
                    <ItemTile
                      key={id}
                      icon={<SpellGlyph skill={s} size={40} />}
                      rarity={s.rarity}
                      name={s.name}
                      selected={sel?.kind === 'spell' && sel.id === id}
                      state="owned"
                      corner={on ? <Check className="w-4 h-4 text-[#4ADE80]" /> : undefined}
                      footer={on ? <span className="text-[#4ADE80]">Emporté</span> : <span className="text-[#6B5A48]">Au camp</span>}
                      onClick={() => {
                        soundEngine.playClick();
                        setSel({ kind: 'spell', id });
                      }}
                    />
                  );
                })}
              </TileGrid>
              {passives.length > 0 && (
                <div className="space-y-2">
                  <PanelTitle>Passifs · toujours actifs</PanelTitle>
                  <TileGrid min={88}>
                    {passives.map((id) => (
                      <ItemTile
                        key={id}
                        icon={<SpellGlyph skill={SKILLS[id]} size={40} />}
                        rarity={SKILLS[id].rarity}
                        name={SKILLS[id].name}
                        selected={sel?.kind === 'spell' && sel.id === id}
                        state="owned"
                        onClick={() => setSel({ kind: 'spell', id })}
                      />
                    ))}
                  </TileGrid>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <DetailPane desktop={desktop} open={!!sel} onClose={() => setSel(null)} empty="Choisissez une pièce, une arme ou un sort.">
        {detail}
      </DetailPane>
      {comparePair && (
        <ItemCompareModal
          brute={brute}
          left={comparePair.left}
          right={comparePair.right}
          leftTag={comparePair.leftTag}
          rightTag={comparePair.rightTag}
          leftActionLabel={
            comparePair.left.kind === 'gear'
              ? equipped[comparePair.left.item.slot] === comparePair.left.item.id
                ? undefined
                : 'Équiper A'
              : inHand === comparePair.left.item.id
              ? undefined
              : 'Prendre A'
          }
          rightActionLabel={
            comparePair.right.kind === 'gear'
              ? equipped[comparePair.right.item.slot] === comparePair.right.item.id
                ? undefined
                : 'Équiper B'
              : inHand === comparePair.right.item.id
              ? undefined
              : 'Prendre B'
          }
          onSelectLeft={
            comparePair.left.kind === 'gear'
              ? equipped[comparePair.left.item.slot] === comparePair.left.item.id
                ? undefined
                : () => toggleGear(comparePair.left.item as GearDef)
              : inHand === comparePair.left.item.id
              ? undefined
              : () => takeWeapon(comparePair.left.item.id as WeaponId)
          }
          onSelectRight={
            comparePair.right.kind === 'gear'
              ? equipped[comparePair.right.item.slot] === comparePair.right.item.id
                ? undefined
                : () => toggleGear(comparePair.right.item as GearDef)
              : inHand === comparePair.right.item.id
              ? undefined
              : () => takeWeapon(comparePair.right.item.id as WeaponId)
          }
          onSwap={() =>
            setComparePair((prev) =>
              prev
                ? {
                    left: prev.right,
                    right: prev.left,
                    leftTag: prev.rightTag,
                    rightTag: prev.leftTag,
                  }
                : null
            )
          }
          onClose={() => setComparePair(null)}
        />
      )}
    </div>
  );
};

const Head: React.FC<{ icon: React.ReactNode; name: string; rarity: GearDef['rarity']; sub: string }> = ({ icon, name, rarity, sub }) => (
  <div className="flex items-center gap-3 pr-8 lg:pr-0">
    <span className="w-14 h-14 rounded-lg bg-[#18120E] border border-[#33261D] flex items-center justify-center shrink-0">{icon}</span>
    <div className="min-w-0">
      <h2 className="font-display text-lg font-bold text-[#F3E9D8] leading-tight">{name}</h2>
      <p className="text-xs text-[#A8957D] mt-0.5 flex items-center gap-2 flex-wrap">
        <RarityDot rarity={rarity} withLabel />
        <span>{sub}</span>
      </p>
    </div>
  </div>
);

const Chips: React.FC<{ lines: string[] }> = ({ lines }) => (
  <ul className="flex flex-wrap gap-1.5">
    {lines.map((l) => (
      <li key={l} className="px-2 h-7 rounded-md bg-[#2A1F18] text-xs font-semibold text-[#E6D5BE] inline-flex items-center">
        {l}
      </li>
    ))}
  </ul>
);
