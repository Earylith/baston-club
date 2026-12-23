import type { WeaponScaling } from './attributes';
import type { PropertyId, PropertyMap } from './properties';

export type HairStyle =
  | 'spiky'
  | 'topknot'
  | 'mohawk'
  | 'braid'
  | 'shaggy'
  | 'bald'
  | 'horned'
  | 'curls'
  | 'ponytail'
  | 'crown';

export type OutfitStyle =
  | 'tunic'
  | 'gladiator'
  | 'nomad'
  | 'ronin'
  | 'brawler'
  | 'champion';

export type AccessoryStyle =
  | 'none'
  | 'headband'
  | 'scar'
  | 'cape'
  | 'pauldron'
  | 'eyepatch'
  | 'aura_scarf';

export type BeardStyle = 'none' | 'stubble' | 'goatee' | 'full_beard' | 'viking';

export type WarPaintStyle = 'none' | 'stripes' | 'fangs' | 'flame' | 'rune';

export interface BruteAppearance {
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfitStyle: OutfitStyle;
  primaryColor: string;
  secondaryColor: string;
  accessory: AccessoryStyle;
  build: 'agile' | 'balanced' | 'heavy';
  beardStyle?: BeardStyle;
  warPaint?: WarPaintStyle;
  eyeColor?: string;
}

export type BuildClassId =
  | 'gladiateur'
  | 'berserker'
  | 'archer'
  | 'arcaniste'
  | 'assassin';

export type WeaponId = string;

export type GearSlot = 'helm' | 'shoulders' | 'armor' | 'gloves' | 'amulet' | 'shield';

export type GearId = string;

export type Rarity = 'commun' | 'peu_commun' | 'rare' | 'epique' | 'legendaire';

export type WeaponMasteryFamily =
  | 'blade'
  | 'axe'
  | 'blunt'
  | 'polearm'
  | 'ranged'
  | 'arcane';

export interface GearDef {
  id: GearId;
  name: string;
  slot: GearSlot;
  rarity: Rarity;
  minLevel?: number;
  allowedClasses?: BuildClassId[];
  price: number;
  description: string;
  accentColor: string;
  statBonuses: Partial<BruteStats>;
  damageReduction?: number;
  reflectRatio?: number;
  lifestealRatio?: number;
  critBonus?: number;
  critDamageBonus?: number;
  dodgeBonus?: number;
  counterBonus?: number;
  blockBonus?: number;
  comboPenalty?: number;
  spellBoost?: number;
  postureBonus?: number;
  startingRage?: number;
  rageGainBonus?: number;
  /** mana ou énergie rendue en plus à chaque tour */
  resourceRegen?: number;
  /** objet de main gauche : un vrai bouclier pare, les autres (focus, carquois, main-gauche, trophée) non */
  offhand?: OffhandKind;
  /** pièce dont elle reprend le modèle dessiné, avec sa matière et sa garniture si elles changent */
  look?: GearId;
  lookMat?: string;
  lookTrim?: string;
  /** rang dans l'échelle de sa classe (1 à 7) */
  tier?: number;
  /** propriétés uniques (Exécution, Riposte, Contagion…), voir properties.ts */
  props?: PropertyMap;
  /** ensemble à thème dont elle fait partie (themeGear.ts) */
  theme?: string;
  /** pièce unique : hors ensemble, peu de caractéristiques, une propriété très forte */
  unique?: boolean;
}

export type OffhandKind = 'shield' | 'focus' | 'quiver' | 'blade' | 'trophy';

export interface EquippedGear {
  helm?: GearId | null;
  shoulders?: GearId | null;
  armor?: GearId | null;
  gloves?: GearId | null;
  amulet?: GearId | null;
  shield?: GearId | null;
}

export type ConsumableId = 'potion_soin' | 'elixir_furie' | 'fiole_venin';

export interface ConsumableDef {
  id: ConsumableId;
  name: string;
  shortName: string;
  price: number;
  description: string;
  accentColor: string;
}

export type CombatStance = 'balanced' | 'aggressive' | 'defensive';

export type SkillId = string;

export type PetId = 'chien' | 'loup' | 'ours';

export type ArenaId = 'colosseum' | 'canyon' | 'dojo';

export interface WeaponDef {
  /** arc ou arbalète : elle tire et reste en main */
  bow?: boolean;
  id: WeaponId;
  name: string;
  type: 'blade' | 'blunt' | 'polearm' | 'ranged' | 'whip' | 'exotic' | 'shield' | 'arcane';
  visualKey?: string;
  masteryFamily?: WeaponMasteryFamily;
  minLevel?: number;
  allowedClasses?: BuildClassId[];
  minDmg: number;
  maxDmg: number;
  speedBonus: number;
  reach: number;
  comboChance: number;
  disarmChance: number;
  blockBonus: number;
  counterBonus: number;
  throwable: boolean;
  guardBreak?: boolean;
  inflictsBleed?: boolean;
  inflictsBurn?: boolean;
  inflictsFrost?: boolean;
  inflictsPoison?: boolean;
  inflictsStun?: boolean;
  lifestealRatio?: number;
  extraPostureDmg?: number;
  reflectsDamage?: boolean;
  guaranteedDouble?: boolean;
  /** affinité : part de chaque caractéristique dans les dégâts (sinon celle de sa famille, voir attributes.ts) */
  scaling?: WeaponScaling;
  /** propriétés uniques, actives tant que l'arme est en main (voir properties.ts) */
  props?: PropertyMap;
  /** arme arcanique de contact : elle frappe comme une épée, sans projectile */
  melee?: boolean;
  /** voie qu'elle sert (voir builds.ts) */
  build?: string;
  rarity: Rarity;
  price: number;
  description: string;
  accentColor: string;
}

export interface SkillDef {
  id: SkillId;
  name: string;
  kind: 'passive' | 'active';
  rarity: Rarity;
  minLevel?: number;
  allowedClasses?: BuildClassId[];
  price: number;
  description: string;
  statBonuses?: Partial<BruteStats>;
  accentColor: string;
}

export interface PetDef {
  id: PetId;
  name: string;
  hp: number;
  minDmg: number;
  maxDmg: number;
  agility: number;
  speed: number;
  scale: number;
  price: number;
  furPrimary: string;
  furSecondary: string;
  description: string;
}

export interface ArenaDef {
  id: ArenaId;
  name: string;
  subtitle: string;
  effectName: string;
  effectDesc: string;
  imageUrl: string;
  groundYRatio: number;
  ambientTint: string;
  dustColor: string;
  skyTop: string;
  skyBottom: string;
}

export interface LeagueDef {
  id: string;
  name: string;
  minLevel: number;
  color: string;
  subtitle: string;
}

export interface BossDef {
  id: string;
  name: string;
  title: string;
  level: number;
  arenaId: ArenaId;
  rewardGold: number;
  rewardXp: number;
  guaranteedWeapon?: WeaponId;
  guaranteedSkill?: SkillId;
  stats: BruteStats;
  weapons: WeaponId[];
  skills: SkillId[];
  pets: PetId[];
  appearance: BruteAppearance;
}

export interface BruteStats {
  hp: number;
  strength: number;
  agility: number;
  speed: number;
  /** puissance des sorts et du spécial, résistance aux sorts et aux contrôles ; stat maîtresse de l'arcaniste */
  intelligence: number;
}

export type GemId =
  | 'rubis_furie'
  | 'emeraude_vent'
  | 'saphir_rempart'
  | 'amethyste_arcane'
  | 'onyx_vampire'
  | 'topaze_execution'
  | 'diamant_esprit'
  | 'grenat_execution'
  | 'jade_contagion'
  | 'opale_elan'
  | 'ambre_fauve'
  | 'perle_riposte';

export type EnchantId =
  | 'rune_titan'
  | 'rune_foudre'
  | 'rune_lame'
  | 'rune_ombre'
  | 'rune_epines'
  | 'rune_surcharge'
  | 'rune_sagesse'
  | 'rune_colosse'
  | 'rune_lame_sort'
  | 'rune_rempart'
  | 'rune_siphon'
  | 'rune_breche';

export interface RematchWinLock {
  wins: number;
  playerLevel: number;
  opponentLevel: number;
  opponentPower: number;
  updatedAt?: number;
}

/** Le tirage d'un bot : avec son nom, son niveau et sa classe, il permet de le refaire à l'identique. */
export interface BotDraw {
  salt: number;
  /** soin apporté à son équipement (voir elo.ts) */
  care: 0 | 1 | 2;
}

export interface Brute {
  id: string;
  name: string;
  originId?: BuildClassId;
  archetype?: string;
  /** ID du combattant Maître (parrainage Dojo) */
  masterId?: string;
  masterName?: string;
  /** Paliers Dojo déjà réclamés par ce Maître : clés `${padawanId}:${milestoneId}` */
  claimedDojoRewards?: string[];
  /** Verrous anti-farm : max 2 victoires par adversaire tant que les deux n'ont pas évolué */
  rematchWinLocks?: Record<string, RematchWinLock>;
  bossId?: string;
  /** Indique un affrontement Champion en mode Héroïque (scalé au niveau du joueur + 2) */
  bossHeroic?: boolean;
  level: number;
  xp: number;
  gold: number;
  shards?: number;
  wins: number;
  losses: number;
  streak: number;
  bestStreak: number;
  stats: BruteStats;
  weapons: WeaponId[];
  weaponUpgrades?: Partial<Record<WeaponId, number>>;
  weaponMastery?: Partial<Record<WeaponMasteryFamily, number>>;
  /** maîtrise du combattant : une seule jauge (remplace weaponMastery, lu pour les anciennes sauvegardes) */
  masteryXp?: number;
  /** qualité de chaque arme possédée : 0 normale, 1 supérieure, 2 exceptionnelle, 3 mythique */
  weaponQuality?: Partial<Record<WeaponId, number>>;
  /** niveau du dernier tirage relancé à la montée de niveau (une relance par niveau) */
  rerollLevel?: number;
  favoriteWeapon?: WeaponId | null;
  ownedGear?: GearId[];
  equippedGear?: EquippedGear;
  gearUpgrades?: Partial<Record<GearId, number>>;
  gearGems?: Partial<Record<GearId, GemId>>;
  gearEnchants?: Partial<Record<GearId, EnchantId>>;
  selectedTalents?: Partial<Record<1 | 2 | 3 | 4 | 5, string>>;
  /** talents acquis à la montée de niveau (remplace selectedTalents, qui reste lu pour les anciennes sauvegardes et les rivaux) */
  talents?: string[];
  consumables?: Partial<Record<ConsumableId, number>>;
  trainingUsed?: number;
  skills: SkillId[];
  equippedSpells?: SkillId[];
  pets: PetId[];
  /** Niveau d'entraînement de chaque familier (1 à 10). */
  petLevels?: Partial<Record<PetId, number>>;
  defeatedBosses: string[];
  /** Champions déjà vaincus en mode Héroïque (Sceaux Éveillés ★) */
  defeatedHeroicBosses?: string[];
  appearance: BruteAppearance;
  seed: number;
  /** version des kits de classe avec laquelle le combattant a été enregistré */
  kitRev?: number;
  /** version du socle de niveau (PV par niveau propres à la classe) */
  socleRev?: number;
  /** voie choisie par le joueur (builds.ts) ; absente : la voie classique de sa classe */
  build?: string;
  /** version du barème d'entraînement des PV (1 : un point = 5 PV) */
  statRev?: number;
  /** PV entraînés sous l'ancien barème (9 PV le point) : la redistribution les reprend à ce taux */
  legacyHp?: number;
  /** redistributions de points déjà faites (la première est gratuite) */
  respecs?: number;
  /** message à montrer une fois au joueur (après une mise à jour qui a touché son combattant) */
  notice?: string;
  /** Classement ELO PvP asynchrone (1000 par défaut). */
  elo?: number;
  /** version du calcul de classement avec laquelle ces points ont été gagnés (voir elo.ts) */
  eloRev?: number;
  /** Indique en combat / matchmaking que cet adversaire provient d'un vrai joueur. */
  isRealPlayer?: boolean;
  /** présent sur les bots seulement */
  bot?: BotDraw;
  /** ELO affiché pour un adversaire en ligne ou du ladder. */
  onlineElo?: number;
}

export type ChestRewardKind =
  | 'gold_stat'
  | 'gear'
  | 'weapon'
  | 'skill'
  | 'upgrade_token'
  | 'consumable';

export interface ChestReward {
  id: string;
  kind: ChestRewardKind;
  title: string;
  subtitle: string;
  rarity: Rarity;
  accentColor: string;
  goldAmount?: number;
  statKey?: keyof BruteStats;
  statAmount?: number;
  gearId?: GearId;
  weaponId?: WeaponId;
  weaponQuality?: number;
  skillId?: SkillId;
  consumableId?: ConsumableId;
  consumableQty?: number;
  /** True si la carte a tiré une rareté supérieure à celle du coffre (coup de chance RNG). */
  isLuckyRoll?: boolean;
}

export type ChestInventory = Record<Rarity, number>;

export interface DailyChestState {
  lastClaimDate: string | null;
  streak: number;
  totalOpened: number;
  victoryWinsProgress: number;
  victoryChestsReady: number;
  chestInventory?: ChestInventory;
}

export interface MiniGameStats {
  lastPlayDate: string | null;
  playsToday: number;
  totalWins: number;
  bestAnvilScore: number;
  bestTargetScore: number;
  bestDiceScore: number;
}

export interface FureurState {
  current: number;
  max: number;
  lastRechargeAt: number;
}

export interface PvpBruteSnapshot {
  version: 1;
  id: string;
  name: string;
  originId?: BuildClassId;
  level: number;
  powerRating: number;
  stats: BruteStats;
  weapons: WeaponId[];
  weaponUpgrades: Partial<Record<WeaponId, number>>;
  weaponMastery: Partial<Record<WeaponMasteryFamily, number>>;
  masteryXp?: number;
  weaponQuality?: Partial<Record<WeaponId, number>>;
  favoriteWeapon: WeaponId | null;
  equippedGear: EquippedGear;
  gearUpgrades: Partial<Record<GearId, number>>;
  gearGems?: Partial<Record<GearId, GemId>>;
  gearEnchants?: Partial<Record<GearId, EnchantId>>;
  selectedTalents?: Partial<Record<1 | 2 | 3 | 4 | 5, string>>;
  /** talents acquis à la montée de niveau (remplace selectedTalents, qui reste lu pour les anciennes sauvegardes et les rivaux) */
  talents?: string[];
  skills: SkillId[];
  equippedSpells?: SkillId[];
  pets: PetId[];
  petLevels?: Partial<Record<PetId, number>>;
  /** voie du combattant (builds.ts) */
  build?: string;
  appearance: BruteAppearance;
}

export type LevelUpKind = 'train' | 'talent' | 'arsenal';

export interface LevelUpChoice {
  id: string;
  kind: LevelUpKind;
  title: string;
  subtitle: string;
  /** gain du choix lui-même (le socle du niveau s'y ajoute toujours) */
  statDeltas: Partial<BruteStats>;
  weapon?: WeaponId;
  skill?: SkillId;
  pet?: PetId;
  gear?: GearId;
  talentId?: string;
  /** butin : rareté de l'objet tiré, qualité de l'arme (-2 Rouillée à 4 Divine), trouvaille au-dessus de son niveau */
  rarity?: Rarity;
  quality?: number;
  isFind?: boolean;
  /** arme déjà possédée : la qualité monte, ou des éclats si elle n'est pas meilleure */
  duplicate?: boolean;
  shards?: number;
  /** bonus surprise de montée de niveau : coffre mystère, pré-forgeage d'équipement, or/fureur bonus */
  gearUpgradeBonus?: number;
  bonusChestRarity?: Rarity;
  bonusGold?: number;
  bonusFureur?: number;
  isJackpot?: boolean;
}

export type Side = 'left' | 'right';

export type CombatMode = 'auto' | 'manual';

export type EnemyIntentKind = 'strike' | 'heavy' | 'guard' | 'spell';

export interface EnemyIntent {
  kind: EnemyIntentKind;
  label: string;
  detail: string;
  skillId?: SkillId;
}

export type ArenaRelicKind = 'vitality' | 'rage' | 'sharpen';

export interface ArenaRelic {
  id: number;
  kind: ArenaRelicKind;
  label: string;
  sublabel: string;
  color: string;
}

export interface ManualAction {
  id: string;
  kind:
    | 'attack'
    | 'heavy'
    | 'guard'
    | 'feint'
    | 'swap_weapon'
    | 'spell'
    | 'class_special'
    | 'furie'
    | 'grab_relic'
    | 'use_item';
  label: string;
  sublabel: string;
  skillId?: SkillId;
  weaponId?: WeaponId;
  consumableId?: ConsumableId;
  cooldownLeft: number;
  /** coût en mana ou en énergie, et si le combattant peut le payer */
  cost?: number;
  affordable?: boolean;
  disabled: boolean;
  accent: 'red' | 'amber' | 'blue' | 'emerald' | 'purple' | 'cyan';
  hotkey: string;
}

export type CombatEventType =
  | 'draw_weapon'
  | 'attack'
  | 'heavy_attack'
  | 'throw'
  | 'arrow'
  | 'arrow_volley'
  | 'fireball'
  | 'lightning'
  | 'frost_nova'
  | 'arcane_meteor'
  | 'mana_barrier'
  | 'blade_rain'
  | 'quake'
  | 'shield_charge'
  | 'blood_whirl'
  | 'shadow_step'
  | 'class_special'
  | 'guard'
  | 'feint'
  | 'aegis'
  | 'furie'
  | 'execution'
  | 'relic_pickup'
  | 'use_item'
  | 'net'
  | 'potion'
  | 'roar'
  | 'buff'
  | 'debuff'
  | 'dot_tick'
  | 'pet_attack'
  | 'ko';

export interface StatusSnapshot {
  burnTurns: number;
  bleedTurns: number;
  poisonTurns: number;
  frostTurns: number;
  venomCoatTurns: number;
  guardActive: boolean;
  manaShieldHp?: number;
  stunned: boolean;
  netted: boolean;
  exposed: boolean;
  empowered: boolean;
  evading: boolean;
  vulnerable: boolean;
  /** Dôme de l’Égide de fer actif. */
  aegis?: boolean;
  classCharges: number;
  classMaxCharges: number;
  hunterMarks: number;
  /** mana (arcaniste) ou énergie (autres classes), de 0 à 100 */
  resource: number;
  resourceKind: ResourceKind;
  silenced?: boolean;
  marked?: boolean;
  unstoppable?: boolean;
  /** posture de combat tenue jusqu'à son prochain tour */
  stance?: CombatStance;
}

export type ResourceKind = 'mana' | 'energy';

export interface CombatEvent {
  id: number;
  turn: number;
  actor: Side;
  actorClassId?: BuildClassId;
  actorIsPet?: boolean;
  petId?: PetId;
  target: Side;
  targetIsPet?: boolean;
  targetPetId?: PetId;
  type: CombatEventType;
  /** sort ou technique à l'origine de l'événement, avec son nom et sa couleur pour l'annonce */
  skillId?: SkillId;
  fxLabel?: string;
  /** modèle d'arme lancé par une technique (hache, javelot, bouclier…) */
  fxProjectile?: WeaponId;
  /** teinte de l'effet : givre, sang, poison, arcane */
  fxTint?: 'frost' | 'blood' | 'poison' | 'arcane';
  fxColor?: string;
  /** un contrôle a été tenté et la cible y a résisté */
  isResisted?: boolean;
  /** propriétés uniques qui viennent de se déclencher (Contretemps, Lame-sort…) */
  procs?: PropertyId[];
  weaponId?: WeaponId | null;
  consumableId?: ConsumableId;
  damage: number;
  /** part de `damage` encaissée par la barrière de la cible, et non par ses PV */
  absorbed?: number;
  heal?: number;
  reflectDamage?: number;
  statusApplied?: 'burn' | 'bleed' | 'poison' | 'frost' | 'stun' | 'net' | 'guard' | 'silence' | 'mark';
  isCrit: boolean;
  isDodged: boolean;
  isBlocked: boolean;
  isGuardBreak?: boolean;
  isGuardShatter?: boolean;
  isPostureBreak?: boolean;
  isPerfectParry?: boolean;
  relicKind?: ArenaRelicKind;
  isCounter: boolean;
  isDisarm: boolean;
  disarmedWeapon?: WeaponId;
  comboIndex: number;
  comboTotal: number;
  leftHpAfter: number;
  rightHpAfter: number;
  leftPetHpAfter: number;
  rightPetHpAfter: number;
  leftRageAfter: number;
  rightRageAfter: number;
  leftPostureAfter: number;
  rightPostureAfter: number;
  comboStreakAfter: number;
  leftWeaponAfter: WeaponId | null;
  rightWeaponAfter: WeaponId | null;
  leftStatusAfter: StatusSnapshot;
  rightStatusAfter: StatusSnapshot;
  message: string;
}

export interface CombatSummary {
  winner: Side;
  totalTurns: number;
  /** PV des deux camps au fil du combat, en % : la courbe et le récit de l'écran de résultat (fightStory.ts) */
  film?: { left: number; right: number }[];
  playerDamageDealt: number;
  opponentDamageDealt: number;
  playerCrits: number;
  playerDodges: number;
  playerDisarms: number;
  playerPerfectParries?: number;
  playerPostureBreaks?: number;
  xpEarned: number;
  goldEarned: number;
  streakBonusGold?: number;
  /** Multiplicateur des gains selon l’écart de niveau (1 à niveau égal, 0 trop bas). Absent pour une première victoire de champion. */
  levelGapMult?: number;
  leveledUp: boolean;
  bossDefeatedId?: string;
  bossHeroic?: boolean;
  bossLootLabel?: string;
  bossSealLabel?: string;
  bossChestRarity?: Rarity;
  bossShardsWon?: number;
  bossFureurWon?: number;
  masteryXpGained?: number;
  eloDelta?: number;
  arenaId: ArenaId;
}

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardGold: number;
  rewardXp: number;
  /** Éclats d'Acier bonus accordés sur les défis avancés ou de classe. */
  rewardShards?: number;
  /** Si défini, défi exclusif à cette classe de combattant. */
  classId?: BuildClassId;
  /** Palier indicatif affiché dans l'UI (ex. 'Niv. 1–12', 'Niv. 35–75', 'Classe'). */
  tierLabel?: string;
  metric:
    | 'wins'
    | 'manualWins'
    | 'defeatedBosses'
    | 'weaponsCount'
    | 'bestStreak'
    | 'totalCrits'
    | 'petsCount'
    | 'perfectParries'
    | 'postureBreaks'
    | 'level'
    | 'elo'
    | 'masteryRank'
    | 'gearCount'
    | 'talentsCount'
    | 'petMaxLevel'
    | 'totalDamage'
    | 'dodges';
}

export interface QuestProgress {
  manualWins: number;
  totalCrits: number;
  perfectParries?: number;
  postureBreaks?: number;
  totalDamage?: number;
  totalDodges?: number;
  claimedQuestIds: string[];
}

export interface FightRecord {
  id: string;
  timestamp: number;
  opponentName: string;
  opponentLevel: number;
  /** pour la revanche (absents des duels d'avant) : la fiche d'un vrai joueur, ou de quoi refaire le même bot */
  opponentId?: string;
  opponentClassId?: BuildClassId;
  opponentBot?: BotDraw;
  opponentAppearance: BruteAppearance;
  arenaId: ArenaId;
  won: boolean;
  damageDealt: number;
  crits: number;
  xpEarned: number;
  goldEarned: number;
  wasBoss?: boolean;
}

export type AppScreen =
  | 'title'
  | 'onboarding'
  | 'cell'
  | 'forge'
  | 'shop'
  | 'arena'
  | 'dojo'
  | 'minigames'
  | 'battle'
  | 'history'
  | 'admin';
