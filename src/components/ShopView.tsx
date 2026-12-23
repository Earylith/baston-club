import React, { useEffect, useMemo, useState } from 'react';
import { Check, Flame, Gift, Scale, X } from 'lucide-react';
import { CONSUMABLE_LIST, GEAR_LIST, PET_LIST, SKILL_LIST, WEAPON_LIST } from '../game/catalog';
import {
  canClassUseItem,
  getBruteCombatClass,
  getItemMinLevel,
  getMinLevelForPet,
  getWeaponQuality,
  getWeaponQualityInfo,
  RARITY_META,
  WEAPON_QUALITY_ALL,
} from '../game/balance';
import { deNom, slotLabel } from '../game/describe';
import {
  CHEST_DROP_RATES,
  CHEST_TIER_ORDER,
  CHEST_TIERS,
  CHEST_UPGRADE_CHANCE,
  getChestShopPrice,
  MYTHIC_PITY_EVERY,
  secondLootTable,
} from '../game/dailyChest';
import { FUREUR_SHOP_PACKS, FureurShopPack, getGoldFureurPackPrice } from '../game/fureur';
import { computeActiveGearSets, getGearSetForItem } from '../game/gearSets';
import { describeSpell, getSpellSpec } from '../game/spells';
import { soundEngine } from '../game/soundEngine';
import { Brute, ConsumableDef, FureurState, GearDef, GearSlot, PetDef, Rarity, SkillDef, WeaponDef } from '../game/types';
import { FlaskIcon, GearIconSvg, PetIconSvg, WeaponIconSvg } from './BrutePortraitSvg';
import { FureurBadge } from './FureurBadge';
import { ComparableItem, InlineCompareCard, ItemCompareModal } from './ItemComparePanel';
import { canCompareItems } from '../game/itemCompare';
import { gearFitsBuild, weaponFitsBuild } from '../game/buildFit';
import { BUILDS, buildOf, getClassBuilds } from '../game/builds';
import { PROPERTIES, PROPERTY_IDS, PropertyId } from '../game/properties';
import { THEME_LIST } from '../game/themeGear';
import { mainPropertyTag } from './Affinity';
import { GearFacts, SetFacts, WeaponFacts } from './ItemFacts';
import {
  Btn,
  Chip,
  DetailPane,
  FighterPreview,
  FilterSelect,
  Gold,
  ItemTile,
  PanelTitle,
  RarityDot,
  Row,
  Screen,
  ScreenHeader,
  SpellGlyph,
  Tabs,
  TileGrid,
  useIsDesktop,
  Toast,
} from './kit';

interface ShopViewProps {
  brute: Brute;
  fureur?: FureurState;
  nowTick?: number;
  onUpdateBrute: (updated: Brute) => void;
  onBuyColoredChest?: (rarity: Rarity) => void;
  onBuyFureurGold?: (amount: number, goldCost: number) => void;
  onGoArena: () => void;
  onGoAtelier: () => void;
}

type ShopTab = 'gear' | 'weapons' | 'skills' | 'pets' | 'chests' | 'potions' | 'fureur';
type Pick =
  | { kind: 'gear'; item: GearDef }
  | { kind: 'weapon'; item: WeaponDef }
  | { kind: 'skill'; item: SkillDef }
  | { kind: 'pet'; item: PetDef }
  | { kind: 'chest'; rarity: Rarity }
  | { kind: 'potion'; item: ConsumableDef }
  | { kind: 'fureur'; pack: FureurShopPack };

const SLOTS: GearSlot[] = ['helm', 'shoulders', 'armor', 'gloves', 'amulet', 'shield'];
export const SLOT_NAME: Record<GearSlot, string> = {
  helm: 'Casque',
  shoulders: 'Épaulières',
  armor: 'Plastron',
  gloves: 'Gantelets',
  amulet: 'Amulette',
  shield: 'Bouclier',
};
const SOON = 10;
/** L'image remplit la tuile : c'est elle qu'on vient regarder. */
const TILE_ICON = 64;

/** Trois groupes : ce qu'on peut prendre maintenant (le meilleur d'abord), ce qui arrive bientôt, le reste. */
function bands<T>(list: T[], level: number, lvlOf: (x: T) => number) {
  const now = list.filter((x) => lvlOf(x) <= level).sort((a, b) => lvlOf(b) - lvlOf(a));
  const soon = list.filter((x) => lvlOf(x) > level && lvlOf(x) <= level + SOON).sort((a, b) => lvlOf(a) - lvlOf(b));
  const later = list.filter((x) => lvlOf(x) > level + SOON).sort((a, b) => lvlOf(a) - lvlOf(b));
  return { now, soon, later };
}

export const ShopView: React.FC<ShopViewProps> = ({
  brute,
  fureur,
  nowTick = Date.now(),
  onUpdateBrute,
  onBuyColoredChest,
  onBuyFureurGold,
}) => {
  const desktop = useIsDesktop();
  const cls = useMemo(() => getBruteCombatClass(brute), [brute]);
  const [tab, setTab] = useState<ShopTab>('gear');
  const [slot, setSlot] = useState<'all' | GearSlot>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity>('all');
  const [effect, setEffect] = useState<'all' | PropertyId>('all');
  /** ensemble : tous, ceux de la classe, les pièces uniques, ou un thème */
  const [family, setFamily] = useState('all');
  /** armes : toutes, celles de la classe, ou une voie */
  const [way, setWay] = useState('all');
  const [forMe, setForMe] = useState(false);
  const voie = buildOf(cls.id, brute.build);
  const [showLater, setShowLater] = useState(false);
  const [pick, setPick] = useState<Pick | null>(null);
  const [pinnedCompare, setPinnedCompare] = useState<ComparableItem | null>(null);
  const [comparePair, setComparePair] = useState<{ left: ComparableItem; right: ComparableItem; leftTag: string; rightTag: string } | null>(null);
  const [flex, setFlex] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  /** sur téléphone, les listes de filtres ne s'ouvrent qu'à la demande */
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  const ownedGear = brute.ownedGear ?? [];
  const equipped = brute.equippedGear ?? {};
  const consumables = brute.consumables ?? {};

  const gear = useMemo(
    () =>
      GEAR_LIST.filter(
        (g) =>
          canClassUseItem(g, cls.id) &&
          (slot === 'all' || g.slot === slot) &&
          (rarityFilter === 'all' || g.rarity === rarityFilter) &&
          (effect === 'all' || !!g.props?.[effect]) &&
          (family === 'all' || (family === 'class' ? !g.theme && !g.unique : family === 'unique' ? !!g.unique : g.theme === family)) &&
          (!forMe || gearFitsBuild(g, voie))
      ),
    [cls.id, slot, rarityFilter, effect, family, forMe, voie]
  );
  const weapons = useMemo(
    () =>
      WEAPON_LIST.filter(
        (w) =>
          canClassUseItem(w, cls.id) &&
          (rarityFilter === 'all' || w.rarity === rarityFilter) &&
          (effect === 'all' || !!w.props?.[effect]) &&
          (way === 'all' || (way === 'class' ? !w.build : w.build === way)) &&
          (!forMe || weaponFitsBuild(w, voie))
      ),
    [cls.id, rarityFilter, effect, way, forMe, voie]
  );
  /** les effets que porte au moins un objet de l'onglet, pour ne jamais proposer un filtre vide */
  const effects = useMemo(() => {
    const pool = tab === 'weapons' ? WEAPON_LIST.filter((w) => canClassUseItem(w, cls.id)) : GEAR_LIST.filter((g) => canClassUseItem(g, cls.id));
    return PROPERTY_IDS.filter((id) => pool.some((x) => !!x.props?.[id])).sort((a, b) => PROPERTIES[a].name.localeCompare(PROPERTIES[b].name, 'fr'));
  }, [tab, cls.id]);
  const filtered = rarityFilter !== 'all' || effect !== 'all' || forMe || (tab === 'weapons' ? way !== 'all' : family !== 'all' || slot !== 'all');
  const picked = [rarityFilter, effect, tab === 'weapons' ? way : family].filter((v) => v !== 'all').length;
  const clearFilters = () => {
    setRarityFilter('all');
    setEffect('all');
    setFamily('all');
    setWay('all');
    setForMe(false);
    setSlot('all');
  };
  const skills = useMemo(() => SKILL_LIST.filter((s) => canClassUseItem(s, cls.id)), [cls.id]);

  const changeTab = (t: ShopTab) => {
    soundEngine.playClick();
    setTab(t);
    clearFilters();
    setShowLater(false);
    setPick(null);
    setPinnedCompare(null);
  };
  const choose = (p: Pick) => {
    soundEngine.playClick();
    if (
      pinnedCompare &&
      (p.kind === 'gear' || p.kind === 'weapon') &&
      canCompareItems(pinnedCompare, p)
    ) {
      setComparePair({
        left: pinnedCompare,
        right: p,
        leftTag: 'Épinglé',
        rightTag: 'Comparé',
      });
      setPinnedCompare(null);
      return;
    }
    setPick(p);
  };

  const pinItemForCompare = (item: ComparableItem) => {
    setPinnedCompare((prev) => {
      if (prev && prev.kind === item.kind && prev.item.id === item.item.id) return null;
      return item;
    });
    if (item.kind === 'gear') {
      setSlot(item.item.slot);
    }
    if (!desktop) setPick(null);
  };

  /* ---------- actions ---------- */
  const say = (m: string) => setToast(m);
  const gearAction = (g: GearDef) => {
    soundEngine.unlock();
    if (equipped[g.slot] === g.id) {
      soundEngine.playClick();
      onUpdateBrute({ ...brute, equippedGear: { ...equipped, [g.slot]: null } });
      return say(`${g.name} retiré`);
    }
    const owned = ownedGear.includes(g.id);
    if (!owned && (brute.level < getItemMinLevel(g) || brute.gold < g.price)) return;
    const next: Brute = {
      ...brute,
      gold: owned ? brute.gold : brute.gold - g.price,
      ownedGear: owned ? ownedGear : [...ownedGear, g.id],
      equippedGear: { ...equipped, [g.slot]: g.id },
    };
    const set = getGearSetForItem(g.id);
    const before = set ? computeActiveGearSets(brute).find((s) => s.set.id === set.id)?.equippedCount ?? 0 : 0;
    const after = set ? computeActiveGearSets(next).find((s) => s.set.id === set.id)?.equippedCount ?? 0 : 0;
    const tier = set?.bonuses.find((t) => t.requiredPieces > before && t.requiredPieces <= after);
    if (owned) soundEngine.playClick();
    else soundEngine.playQuestClaim();
    setFlex((f) => f + 1);
    onUpdateBrute(next);
    say(tier ? `Panoplie ${set!.shortName} : bonus à ${tier.requiredPieces} pièces activé` : owned ? `${g.name} équipé` : `${g.name} acheté et équipé`);
  };
  const weaponAction = (w: WeaponDef) => {
    soundEngine.unlock();
    if (brute.weapons.includes(w.id)) {
      soundEngine.playClick();
      setFlex((f) => f + 1);
      onUpdateBrute({ ...brute, favoriteWeapon: w.id });
      return say(`${w.name} en main`);
    }
    if (brute.level < getItemMinLevel(w) || brute.gold < w.price) return;
    soundEngine.playQuestClaim();
    setFlex((f) => f + 1);
    onUpdateBrute({ ...brute, gold: brute.gold - w.price, weapons: [...brute.weapons, w.id], favoriteWeapon: w.id });
    say(`${w.name} achetée`);
  };
  const skillAction = (s: SkillDef) => {
    if (brute.skills.includes(s.id) || brute.level < getItemMinLevel(s) || brute.gold < s.price) return;
    soundEngine.unlock();
    soundEngine.playQuestClaim();
    onUpdateBrute({ ...brute, gold: brute.gold - s.price, skills: [...brute.skills, s.id] });
    say(`${s.name} appris`);
  };
  const petAction = (p: PetDef) => {
    if (brute.pets.includes(p.id) || brute.level < getMinLevelForPet(p.id) || brute.gold < p.price) return;
    soundEngine.unlock();
    soundEngine.playQuestClaim();
    onUpdateBrute({ ...brute, gold: brute.gold - p.price, pets: [...brute.pets, p.id] });
    say(`${p.name} vous rejoint`);
  };
  const potionAction = (c: ConsumableDef) => {
    const q = consumables[c.id] ?? 0;
    if (q >= 5 || brute.gold < c.price) return;
    soundEngine.unlock();
    soundEngine.playRelicPickup();
    onUpdateBrute({ ...brute, gold: brute.gold - c.price, consumables: { ...consumables, [c.id]: q + 1 } });
    say(`${c.name} : ${q + 1}/5 dans la sacoche`);
  };

  /* ---------- tuiles ---------- */
  const priceFoot = (price: number, lvl: number, owned: boolean, label = 'Possédé') =>
    owned ? (
      <span className="text-[#958169]">{label}</span>
    ) : brute.level < lvl ? (
      <span className="text-[#958169]">Niveau {lvl}</span>
    ) : (
      <span className={brute.gold >= price ? 'text-[#E8B54A]' : 'text-[#8A5A4A]'}>{price.toLocaleString('fr-FR')} or</span>
    );

  const gearTile = (g: GearDef) => {
    const lvl = getItemMinLevel(g);
    const owned = ownedGear.includes(g.id);
    const isEq = equipped[g.slot] === g.id;
    return (
      <ItemTile
        key={g.id}
        testId={`shop-gear-${g.id}`}
        icon={<GearIconSvg slot={g.slot} gearId={g.id} size={TILE_ICON} />}
        rarity={g.rarity}
        name={g.name}
        tag={mainPropertyTag(g.props)}
        selected={pick?.kind === 'gear' && pick.item.id === g.id}
        state={isEq ? 'equipped' : owned ? 'owned' : brute.level < lvl ? 'locked' : 'buy'}
        footer={priceFoot(g.price, lvl, owned)}
        onClick={() => choose({ kind: 'gear', item: g })}
      />
    );
  };
  const weaponTile = (w: WeaponDef) => {
    const lvl = getItemMinLevel(w);
    const owned = brute.weapons.includes(w.id);
    const inHand = (brute.favoriteWeapon ?? brute.weapons[0]) === w.id;
    return (
      <ItemTile
        key={w.id}
        testId={`shop-weapon-${w.id}`}
        icon={<WeaponIconSvg weaponId={w.id} size={TILE_ICON} />}
        rarity={w.rarity}
        name={w.name}
        tag={mainPropertyTag(w.props)}
        selected={pick?.kind === 'weapon' && pick.item.id === w.id}
        state={inHand ? 'equipped' : owned ? 'owned' : brute.level < lvl ? 'locked' : 'buy'}
        footer={priceFoot(w.price, lvl, owned)}
        onClick={() => choose({ kind: 'weapon', item: w })}
      />
    );
  };
  const skillTile = (s: SkillDef) => {
    const lvl = getItemMinLevel(s);
    const owned = brute.skills.includes(s.id);
    return (
      <ItemTile
        key={s.id}
        testId={`shop-skill-${s.id}`}
        icon={<SpellGlyph skill={s} size={44} />}
        rarity={s.rarity}
        name={s.name}
        selected={pick?.kind === 'skill' && pick.item.id === s.id}
        state={owned ? 'owned' : brute.level < lvl ? 'locked' : 'buy'}
        corner={owned ? <Check className="w-4 h-4 text-[#4ADE80]" /> : undefined}
        footer={priceFoot(s.price, lvl, owned, 'Appris')}
        onClick={() => choose({ kind: 'skill', item: s })}
      />
    );
  };

  function banded<T extends { id: string }>(items: T[], lvlOf: (x: T) => number, tile: (x: T) => React.ReactNode, mine: readonly string[]) {
    const b = bands(items, brute.level, lvlOf);
    const had = b.now.filter((x) => mine.includes(x.id)).length;
    return (
      <div className="space-y-5">
        {b.now.length > 0 && (
          <div className="space-y-2">
            <PanelTitle>
              À votre niveau · {b.now.length - had}
              {had > 0 ? `, plus ${had} déjà à vous` : ''}
            </PanelTitle>
            <TileGrid>{b.now.map(tile)}</TileGrid>
          </div>
        )}
        {b.soon.length > 0 && (
          <div className="space-y-2">
            <PanelTitle>Dans les {SOON} prochains niveaux · {b.soon.length}</PanelTitle>
            <TileGrid>{b.soon.map(tile)}</TileGrid>
          </div>
        )}
        {b.later.length > 0 &&
          (showLater ? (
            <div className="space-y-2">
              <PanelTitle>Plus tard · {b.later.length}</PanelTitle>
              <TileGrid>{b.later.map(tile)}</TileGrid>
            </div>
          ) : (
            <Btn kind="quiet" size="sm" onClick={() => setShowLater(true)}>
              Voir les {b.later.length} objets des niveaux suivants
            </Btn>
          ))}
      </div>
    );
  }

  /* ---------- filtres ---------- */
  const filters = (extra: React.ReactNode) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <Chip active={forMe} onClick={() => setForMe((v) => !v)} title={`Ce qui va à la voie ${voie.name}`}>
        Pour ma voie : {voie.name}
      </Chip>
      {!desktop && (
        <Chip active={showFilters || picked > 0} onClick={() => setShowFilters((v) => !v)}>
          {picked > 0 ? `Filtres (${picked})` : 'Filtres'}
        </Chip>
      )}
      {(desktop || showFilters) && (
        <>
          <FilterSelect label="Couleur" testId="shop-filter-rarity" value={rarityFilter} none="all" onChange={(v) => setRarityFilter(v as 'all' | Rarity)}>
            <option value="all">Toutes les couleurs</option>
            {CHEST_TIER_ORDER.map((r) => (
              <option key={r} value={r}>{RARITY_META[r].label}</option>
            ))}
          </FilterSelect>
          <FilterSelect label="Effet" testId="shop-filter-effect" value={effect} none="all" onChange={(v) => setEffect(v as 'all' | PropertyId)}>
            <option value="all">Tous les effets</option>
            {effects.map((id) => (
              <option key={id} value={id}>{PROPERTIES[id].name}</option>
            ))}
          </FilterSelect>
          {extra}
        </>
      )}
      {filtered && (
        <button type="button" onClick={clearFilters} className="h-9 cursor-pointer px-1.5 text-left text-xs font-semibold text-[#C9B59C] underline underline-offset-4 hover:text-[#F3E9D8]">
          Tout afficher
        </button>
      )}
      {effect !== 'all' && PROPERTIES[effect] && <p className="basis-full text-xs leading-snug text-[#C9B59C]"><strong style={{ color: PROPERTIES[effect].color }}>{PROPERTIES[effect].name}</strong> : {PROPERTIES[effect].tip}</p>}
    </div>
  );
  const nothing = (
    <p className="py-6 text-sm text-[#A8957D]">Aucun objet avec ces filtres.</p>
  );

  /* ---------- liste ---------- */
  const list = (
    <>
      {tab === 'gear' && (
        <>
          <div className="flex flex-wrap gap-1.5">
            <Chip
              active={slot === 'all'}
              onClick={() => {
                setSlot('all');
                if (pinnedCompare?.kind === 'gear') setPinnedCompare(null);
              }}
            >
              Tout
            </Chip>
            {SLOTS.map((s) => (
              <Chip
                key={s}
                active={slot === s}
                onClick={() => {
                  setSlot(s);
                  if (pinnedCompare?.kind === 'gear' && pinnedCompare.item.slot !== s) {
                    setPinnedCompare(null);
                  }
                }}
              >
                {s === 'shield' ? slotLabel('shield', cls.id) : SLOT_NAME[s]}
              </Chip>
            ))}
          </div>
          {filters(
            <FilterSelect label="Ensemble" testId="shop-filter-set" value={family} none="all" onChange={setFamily}>
              <option value="all">Tous les ensembles</option>
              <option value="class">Panoplies de la classe</option>
              <option value="unique">Pièces uniques</option>
              {THEME_LIST.map((t) => (
                <option key={t.id} value={t.id}>Ensemble {t.name}</option>
              ))}
            </FilterSelect>
          )}
          {gear.length === 0 ? nothing : banded(gear, getItemMinLevel, gearTile, ownedGear)}
        </>
      )}
      {tab === 'weapons' && (
        <>
          {filters(
            <FilterSelect label="Voie" testId="shop-filter-way" value={way} none="all" onChange={setWay}>
              <option value="all">Toutes les voies</option>
              <option value="class">Armes de la classe</option>
              {getClassBuilds(cls.id).filter((b) => !b.standard).map((b) => (
                <option key={b.id} value={b.id}>Voie {BUILDS[b.id].name}</option>
              ))}
            </FilterSelect>
          )}
          {weapons.length === 0 ? nothing : banded(weapons, getItemMinLevel, weaponTile, brute.weapons)}
        </>
      )}
      {tab === 'skills' && banded(skills, getItemMinLevel, skillTile, brute.skills)}
      {tab === 'pets' && (
        <TileGrid min={110}>
          {PET_LIST.map((p) => {
            const lvl = getMinLevelForPet(p.id);
            const owned = brute.pets.includes(p.id);
            return (
              <ItemTile
                key={p.id}
                testId={`shop-pet-${p.id}`}
                icon={<PetIconSvg petId={p.id} size={48} />}
                rarity="rare"
                name={p.name}
                selected={pick?.kind === 'pet' && pick.item.id === p.id}
                state={owned ? 'owned' : brute.level < lvl ? 'locked' : 'buy'}
                footer={priceFoot(p.price, lvl, owned, 'Dompté')}
                onClick={() => choose({ kind: 'pet', item: p })}
              />
            );
          })}
        </TileGrid>
      )}
      {tab === 'chests' && (
        <div data-testid="shop-chests-panel">
          <TileGrid min={120}>
            {CHEST_TIER_ORDER.map((r) => {
              const t = CHEST_TIERS[r];
              const shopPrice = getChestShopPrice(r, brute.level);
              return (
                <ItemTile
                  key={r}
                  testId={`shop-chest-${r}`}
                  icon={<Gift className="w-10 h-10" style={{ color: t.glowHex }} />}
                  rarity={r}
                  name={t.name}
                  selected={pick?.kind === 'chest' && pick.rarity === r}
                  footer={priceFoot(shopPrice, 1, false)}
                  onClick={() => choose({ kind: 'chest', rarity: r })}
                />
              );
            })}
          </TileGrid>
        </div>
      )}
      {tab === 'potions' && (
        <TileGrid min={120}>
          {CONSUMABLE_LIST.map((c) => {
            const q = consumables[c.id] ?? 0;
            return (
              <ItemTile
                key={c.id}
                testId={`shop-item-${c.id}`}
                icon={<PotionGlyph c={c} />}
                rarity="commun"
                name={c.name}
                selected={pick?.kind === 'potion' && pick.item.id === c.id}
                corner={<span className="text-[10px] font-bold text-[#C9B59C]">{q}/5</span>}
                footer={priceFoot(c.price, 1, false)}
                onClick={() => choose({ kind: 'potion', item: c })}
              />
            );
          })}
        </TileGrid>
      )}
      {tab === 'fureur' && (
        <div className="space-y-3" data-testid="shop-fureur-panel">
          {fureur && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#211813] border border-[#33261D] px-3.5 py-2.5">
              <FureurBadge fureur={fureur} now={nowTick} />
              <span className="text-xs text-[#A8957D]">
                La Fureur achetée peut dépasser le stock naturel (15) sans jamais être perdue.
              </span>
            </div>
          )}
          <TileGrid min={140}>
            {FUREUR_SHOP_PACKS.map((pack) => {
              const goldCost = getGoldFureurPackPrice(brute.level);
              return (
                <ItemTile
                  key={pack.id}
                  testId={`shop-fureur-${pack.id}`}
                  icon={<Flame className="w-10 h-10" style={{ color: pack.accentColor }} />}
                  rarity={pack.currency === 'gold' ? 'peu_commun' : pack.fureurAmount >= 100 ? 'legendaire' : pack.fureurAmount >= 40 ? 'epique' : 'rare'}
                  name={`${pack.name} (+${pack.fureurAmount})`}
                  selected={pick?.kind === 'fureur' && pick.pack.id === pack.id}
                  footer={
                    pack.currency === 'gold' ? (
                      priceFoot(goldCost, 1, false)
                    ) : (
                      <span className="text-xs font-mono-num font-bold text-[#FACC15]">
                        {pack.eurPriceLabel}
                      </span>
                    )
                  }
                  onClick={() => choose({ kind: 'fureur', pack })}
                />
              );
            })}
          </TileGrid>
        </div>
      )}
    </>
  );

  /* ---------- fiche ---------- */
  const buyButton = (price: number, lvl: number, onBuy: () => void, label: string, disabled?: boolean) => {
    if (brute.level < lvl)
      return (
        <Btn kind="ghost" block size="lg" disabled>
          Disponible au niveau {lvl}
        </Btn>
      );
    if (brute.gold < price)
      return (
        <Btn kind="ghost" block size="lg" disabled>
          Il manque {(price - brute.gold).toLocaleString('fr-FR')} or
        </Btn>
      );
    return (
      <Btn kind="gold" block size="lg" onClick={onBuy} disabled={disabled} data-testid="shop-buy">
        {label} · {price.toLocaleString('fr-FR')} or
      </Btn>
    );
  };
  const done = (label: string) => (
    <Btn kind="ghost" block size="lg" disabled>
      {label}
    </Btn>
  );

  const renderDetail = () => {
    if (!pick) return null;
    let head: React.ReactNode = null;
    let body: React.ReactNode = null;
    let action: React.ReactNode = null;
    let preview: React.ReactNode = null;

    if (pick.kind === 'gear') {
      const g = pick.item;
      const lvl = getItemMinLevel(g);
      const owned = ownedGear.includes(g.id);
      const isEq = equipped[g.slot] === g.id;
      const tryOn = { ...equipped, [g.slot]: g.id };
      const cur = equipped[g.slot] ? GEAR_LIST.find((x) => x.id === equipped[g.slot]) : null;
      const set = getGearSetForItem(g.id);
      const setCount = set ? computeActiveGearSets({ ...brute, equippedGear: tryOn }).find((s) => s.set.id === set.id)?.equippedCount ?? 0 : 0;
      const candidateItem: ComparableItem = { kind: 'gear', item: g };
      const currentItem: ComparableItem | null = cur ? { kind: 'gear', item: cur } : null;
      preview = <FighterPreview brute={brute} gear={tryOn} flex={flex} className="h-40 lg:h-44" />;
      head = <HeadLine icon={<GearIconSvg slot={g.slot} gearId={g.id} size={40} />} name={g.name} rarity={g.rarity} sub={`${slotLabel(g.slot, cls.id, g)} · niveau ${lvl}`} />;
      body = (
        <>
          <GearFacts gear={g} classId={cls.id} />
          {!isEq ? (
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
                        rightTag: owned ? 'En sac' : 'Boutique',
                      })
                  : undefined
              }
            />
          ) : (
            <div className="pt-2">
              <Row label="Statut" value="Équipé sur votre Brute" />
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  pinItemForCompare(candidateItem);
                }}
                className="mt-2 w-full min-h-[34px] rounded-lg border border-[#3E2E22] bg-[#16100C] hover:border-[#E8B54A] px-3 text-xs font-bold text-[#FEF08A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Scale className="w-3.5 h-3.5" />
                Comparer avec une autre pièce
              </button>
            </div>
          )}
          {set && <SetFacts set={set} count={setCount} />}
          <p className="pt-3 text-xs text-[#958169] leading-relaxed">{g.description}</p>
        </>
      );
      action = isEq ? (
        <Btn kind="ghost" block size="lg" onClick={() => gearAction(g)}>
          Retirer
        </Btn>
      ) : owned ? (
        <Btn kind="gold" block size="lg" onClick={() => gearAction(g)}>
          Équiper
        </Btn>
      ) : (
        buyButton(g.price, lvl, () => gearAction(g), 'Acheter et équiper')
      );
    } else if (pick.kind === 'weapon') {
      const w = pick.item;
      const lvl = getItemMinLevel(w);
      const owned = brute.weapons.includes(w.id);
      const inHandId = brute.favoriteWeapon ?? brute.weapons[0] ?? null;
      const inHand = inHandId === w.id;
      const curWeapon = inHandId ? WEAPON_LIST.find((x) => x.id === inHandId) ?? null : null;
      const q = owned ? getWeaponQuality(brute, w.id) : 0;
      const candidateItem: ComparableItem = { kind: 'weapon', item: w };
      const currentItem: ComparableItem | null = curWeapon ? { kind: 'weapon', item: curWeapon } : null;
      preview = <FighterPreview brute={brute} weapon={w.id} flex={flex} className="h-40 lg:h-44" />;
      head = <HeadLine icon={<WeaponIconSvg weaponId={w.id} size={40} />} name={w.name} rarity={w.rarity} sub={`Arme · niveau ${lvl}`} />;
      body = (
        <>
          <WeaponFacts brute={brute} weapon={w} quality={q} tier={owned ? brute.weaponUpgrades?.[w.id] ?? 0 : 0} />
          {owned && (
            <Row
              label="Qualité"
              value={
                <span style={{ color: getWeaponQualityInfo(q).color }}>
                  {getWeaponQualityInfo(q).label}
                  {q !== 0 ? ` (${Math.round((getWeaponQualityInfo(q).mult - 1) * 100) > 0 ? '+' : ''}${Math.round((getWeaponQualityInfo(q).mult - 1) * 100)} %)` : ''}
                </span>
              }
            />
          )}
          {!inHand ? (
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
                        rightTag: owned ? 'Arsenal' : 'Boutique',
                      })
                  : undefined
              }
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPinnedCompare(candidateItem);
                if (!desktop) setPick(null);
              }}
              className="mt-2.5 w-full min-h-[34px] rounded-lg border border-[#3E2E22] bg-[#16100C] hover:border-[#E8B54A] px-3 text-xs font-bold text-[#FEF08A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              Comparer avec une autre arme
            </button>
          )}
          <p className="pt-3 text-xs text-[#958169] leading-relaxed">{w.description}</p>
        </>
      );
      action = inHand ? done('En main') : owned ? (
        <Btn kind="gold" block size="lg" onClick={() => weaponAction(w)}>
          Prendre en main
        </Btn>
      ) : (
        buyButton(w.price, lvl, () => weaponAction(w), 'Acheter')
      );
    } else if (pick.kind === 'skill') {
      const s = pick.item;
      const lvl = getItemMinLevel(s);
      const owned = brute.skills.includes(s.id);
      const spec = getSpellSpec(s.id);
      const kind = s.kind === 'active' ? (cls.id === 'arcaniste' ? 'Sort' : 'Technique') : 'Passif';
      head = <HeadLine icon={<SpellGlyph skill={s} size={40} />} name={s.name} rarity={s.rarity} sub={`${kind} · niveau ${lvl}`} />;
      body = (
        <>
          <p className="text-sm text-[#E6D5BE] leading-relaxed">{spec ? describeSpell(spec) : s.description}</p>
          {spec && <p className="pt-2 text-xs text-[#958169] leading-relaxed">{s.description}</p>}
        </>
      );
      action = owned ? done('Déjà appris') : buyButton(s.price, lvl, () => skillAction(s), 'Apprendre');
    } else if (pick.kind === 'pet') {
      const p = pick.item;
      const lvl = getMinLevelForPet(p.id);
      const owned = brute.pets.includes(p.id);
      head = <HeadLine icon={<PetIconSvg petId={p.id} size={40} />} name={p.name} sub={`Familier · dès le niveau ${lvl}`} />;
      body = (
        <>
          <Row label="Points de vie" value={p.hp} />
          <Row label="Dégâts" value={`${p.minDmg}–${p.maxDmg}`} />
          <Row label="Agilité" value={p.agility} />
          <Row label="Rapidité" value={p.speed} />
          <p className="pt-3 text-xs text-[#958169] leading-relaxed">{p.description}</p>
        </>
      );
      action = owned ? done('Déjà dompté') : buyButton(p.price, lvl, () => petAction(p), 'Dompter');
    } else if (pick.kind === 'chest') {
      const r = pick.rarity;
      const t = CHEST_TIERS[r];
      const shopPrice = getChestShopPrice(r, brute.level);
      // Un coffre à quatre cartes contient deux pièces : la seconde se tire un rang au-dessous.
      const tables = t.cards >= 4 ? [CHEST_DROP_RATES[r], CHEST_DROP_RATES[secondLootTable(r)]] : [CHEST_DROP_RATES[r]];
      const worst = WEAPON_QUALITY_ALL[0];
      const best = WEAPON_QUALITY_ALL[WEAPON_QUALITY_ALL.length - 1];
      head = <HeadLine icon={<Gift className="w-8 h-8" style={{ color: t.glowHex }} />} name={t.name} rarity={r} sub={`${tables.length > 1 ? 'Deux pièces' : 'Une pièce'}, une potion, de l’or et des Éclats`} />;
      body = (
        <div className="space-y-3">
          <p className="text-sm text-[#E6D5BE] leading-relaxed">{t.subtitle}</p>
          <div className="rounded-xl border border-[#3A2B20] bg-[#16100C] p-3 space-y-2" data-testid="chest-drop-rates">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <PanelTitle>Chances par rareté</PanelTitle>
              {tables.length > 1 && (
                <span className="flex text-right text-[#A8957D]">
                  <span className="w-16">1re pièce</span>
                  <span className="w-16">2e pièce</span>
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              {CHEST_TIER_ORDER.filter((rr) => tables.some((tb) => tb[rr] > 0)).map((rr) => {
                const rm = RARITY_META[rr];
                return (
                  <div key={rr} className="space-y-0.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: rm.hex }}>
                        <RarityDot rarity={rr} />
                        {rm.label}
                      </span>
                      <span className="flex text-right font-mono-num font-bold text-[#FAF1E2]">
                        {tables.map((tb, i) => (
                          <span key={i} className="w-16">
                            {tb[rr] > 0 ? `${tb[rr].toLocaleString('fr-FR')} %` : '—'}
                          </span>
                        ))}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-sm bg-[#2A1F17] overflow-hidden">
                      <div className="h-full" style={{ width: `${tables[0][rr]}%`, backgroundColor: rm.hex }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="text-xs text-[#A8957D] leading-relaxed">
            Une arme trouvée a sa qualité, de {worst.label} (−{Math.round((1 - worst.mult) * 100)} % de dégâts) à {best.label} (+{Math.round((best.mult - 1) * 100)} %). Le coffre a{' '}
            {Math.round(CHEST_UPGRADE_CHANCE * 100)} % de chances de monter d’un rang, et c’est garanti tous les {MYTHIC_PITY_EVERY} coffres.
          </p>
        </div>
      );
      action = buyButton(shopPrice, 1, () => onBuyColoredChest?.(r), 'Ouvrir', !onBuyColoredChest);
    } else if (pick.kind === 'fureur') {
      const p = pick.pack;
      const goldCost = getGoldFureurPackPrice(brute.level);
      head = (
        <HeadLine
          icon={<Flame className="w-8 h-8" style={{ color: p.accentColor }} />}
          name={`${p.name} · +${p.fureurAmount} Fureur`}
          sub={p.badge ?? ''}
        />
      );
      body = (
        <div className="space-y-2">
          <p className="text-sm text-[#E6D5BE] leading-relaxed">{p.description}</p>
          {p.currency === 'eur' && (
            <p className="text-xs text-[#9A8670] leading-relaxed">
              Le paiement sécurisé (Stripe) arrive bientôt. En attendant, utilisez la Recharge Rapide en Or ou le bonus +3 Fureur à chaque niveau !
            </p>
          )}
        </div>
      );
      action =
        p.currency === 'gold'
          ? buyButton(
              goldCost,
              1,
              () => {
                if (!onBuyFureurGold) return;
                onBuyFureurGold(p.fureurAmount, goldCost);
                setToast(`+${p.fureurAmount} Fureur ajoutés !`);
              },
              `Acheter +${p.fureurAmount} Fureur`,
              !onBuyFureurGold
            )
          : done(`Bientôt · ${p.eurPriceLabel}`);
    } else {
      const c = pick.item;
      const q = consumables[c.id] ?? 0;
      head = <HeadLine icon={<PotionGlyph c={c} />} name={c.name} sub={`Dans la sacoche : ${q}/5`} />;
      body = <p className="text-sm text-[#E6D5BE] leading-relaxed">{c.description}</p>;
      action = q >= 5 ? done('Sacoche pleine') : buyButton(c.price, 1, () => potionAction(c), 'Acheter');
    }

    return (
      <div className="flex-1 min-h-0 flex flex-col">
        {preview && <div className="shrink-0 border-b border-[#33261D]">{preview}</div>}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
          {head}
          <div>{body}</div>
        </div>
        <div className="shrink-0 p-3 border-t border-[#33261D] pb-[max(0.75rem,env(safe-area-inset-bottom))]">{action}</div>
      </div>
    );
  };

  const counts = {
    gear: GEAR_LIST.filter((g) => canClassUseItem(g, cls.id) && getItemMinLevel(g) <= brute.level && !ownedGear.includes(g.id)).length,
    weapons: WEAPON_LIST.filter((w) => canClassUseItem(w, cls.id) && getItemMinLevel(w) <= brute.level && !brute.weapons.includes(w.id)).length,
    skills: skills.filter((s) => getItemMinLevel(s) <= brute.level && !brute.skills.includes(s.id)).length,
  };

  return (
    <Screen testId="shop-view">
      <ScreenHeader
        title="Boutique"
        subtitle={`Objets ${deNom(cls.name.toLowerCase())} et objets communs`}
        right={<span className="hidden lg:inline"><Gold value={brute.gold} className="text-base" /></span>}
      />
      <Tabs<ShopTab>
        value={tab}
        onChange={changeTab}
        tabs={[
          { id: 'gear', label: 'Équipement', count: counts.gear },
          { id: 'weapons', label: 'Armes', count: counts.weapons },
          { id: 'skills', label: cls.id === 'arcaniste' ? 'Sorts' : 'Techniques', count: counts.skills },
          { id: 'pets', label: 'Familiers' },
          { id: 'chests', label: 'Coffres' },
          { id: 'potions', label: 'Potions' },
          { id: 'fureur', label: 'Fureur' },
        ]}
      />
      {pinnedCompare && (
        <div
          data-testid="shop-compare-pin-banner"
          className="rounded-xl border border-[#FACC15]/60 bg-[#2E200E] px-3 py-2 text-xs text-[#FEF08A] flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-1.5 min-w-0">
            <Scale className="w-4 h-4 shrink-0 text-[#FACC15]" />
            <span className="break-words leading-snug">
              À comparer : <strong>{pinnedCompare.item.name}</strong>.{' '}
              {pinnedCompare.kind === 'gear' ? 'Touchez une autre pièce du même emplacement.' : 'Touchez une autre arme.'}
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
      <div className="flex-1 min-h-0 flex gap-4">
        <div className="flex-1 min-w-0 min-h-0 lg:overflow-y-auto lg:pr-1 space-y-3 pb-2">{list}</div>
        <DetailPane
          desktop={desktop}
          open={!!pick}
          onClose={() => setPick(null)}
          testId="shop-detail"
          empty="Choisissez un objet pour voir ce qu’il apporte, le comparer à votre équipement et l’acheter."
        >
          {renderDetail()}
        </DetailPane>
      </div>
      {comparePair && (
        <ItemCompareModal
          brute={brute}
          left={comparePair.left}
          right={comparePair.right}
          leftTag={comparePair.leftTag}
          rightTag={comparePair.rightTag}
          rightActionLabel={
            comparePair.right.kind === 'gear'
              ? ownedGear.includes(comparePair.right.item.id)
                ? 'Équiper'
                : brute.level >= getItemMinLevel(comparePair.right.item) && brute.gold >= comparePair.right.item.price
                ? `Acheter · ${comparePair.right.item.price.toLocaleString('fr-FR')} or`
                : undefined
              : brute.weapons.includes(comparePair.right.item.id)
              ? 'Prendre en main'
              : brute.level >= getItemMinLevel(comparePair.right.item) && brute.gold >= comparePair.right.item.price
              ? `Acheter · ${comparePair.right.item.price.toLocaleString('fr-FR')} or`
              : undefined
          }
          onSelectRight={
            comparePair.right.kind === 'gear'
              ? ownedGear.includes(comparePair.right.item.id) ||
                (brute.level >= getItemMinLevel(comparePair.right.item) && brute.gold >= comparePair.right.item.price)
                ? () => gearAction(comparePair.right.item as GearDef)
                : undefined
              : brute.weapons.includes(comparePair.right.item.id) ||
                (brute.level >= getItemMinLevel(comparePair.right.item) && brute.gold >= comparePair.right.item.price)
              ? () => weaponAction(comparePair.right.item as WeaponDef)
              : undefined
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
      {toast && (
        <Toast>{toast}</Toast>
      )}
    </Screen>
  );
};

const PotionGlyph: React.FC<{ c: ConsumableDef }> = ({ c }) => <FlaskIcon id={c.id} size={72} />;

const HeadLine: React.FC<{ icon: React.ReactNode; name: string; rarity?: Rarity; sub: string }> = ({ icon, name, rarity, sub }) => (
  <div className="flex items-center gap-3 pr-8 lg:pr-0">
    <span className="w-14 h-14 rounded-lg bg-[#18120E] border border-[#33261D] flex items-center justify-center shrink-0">{icon}</span>
    <div className="min-w-0">
      <h2 className="font-display text-lg font-bold text-[#F3E9D8] leading-tight">{name}</h2>
      <p className="text-xs text-[#A8957D] mt-0.5 flex items-center gap-2 flex-wrap">
        {rarity && <RarityDot rarity={rarity} withLabel />}
        <span>{sub}</span>
      </p>
    </div>
  </div>
);

