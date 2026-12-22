import { getBruteCombatClass } from './balance';
import { ARENAS, WEAPONS } from './catalog';
import { CombatSession } from './combatEngine';
import {
  drawArcaneBolt,
  drawArcaneMeteor,
  drawArrow,
  drawBloodWhirlwind,
  drawBrute,
  drawCannonBlast,
  drawCastRune,
  drawChakram,
  drawClashFlare,
  drawClassAmbientAura,
  drawCutInBanner,
  drawDrainOrb,
  drawFallingBlade,
  drawFireball,
  drawFrostOrb,
  drawFrostSpikes,
  drawGlintStar,
  drawGroundDecal,
  drawHunterReticle,
  drawImpactStarburst,
  drawLightningBolt,
  drawPet,
  drawPhase2Burst,
  drawSetAura,
  drawShieldWave,
  drawSlashArc,
  drawSpeedLines,
  drawWeapon,
  FighterPose,
  PetPose,
  SlashStyle,
} from './fighterArt';
import { computeActiveGearSets } from './gearSets';
import { inkHeadTop, inkWeaponTip, setInkShadow } from './ink/fighter';
import { drawCallout, drawInkBoom, drawInkPuff, drawInkRing, drawInkSpark, drawInkText, drawRelicGem } from './ink/fx';
import { setInkScene } from './ink/palette';
import { soundEngine } from './soundEngine';
import { computeStageGroundLayout } from './stageLayout';
import { getWeaponMasteryFamily } from './weaponMastery';
import {
  ArenaId,
  ArenaRelic,
  Brute,
  BuildClassId,
  CombatEvent,
  CombatMode,
  CombatStance,
  ConsumableId,
  EnemyIntent,
  ManualAction,
  StatusSnapshot,
  WeaponId,
} from './types';

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'dust' | 'spark' | 'star' | 'heal' | 'confetti' | 'ember';
  rot: number;
  vrot: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
  /** petit dégât cumulable (saignement, épines…) : son libellé et le total affiché */
  minor?: string;
  amount?: number;
}

/** Coups annoncés avant de partir : le combattant prend la pose, le nom s'affiche au-dessus de lui. */
const ANNOUNCED: Partial<Record<string, { text: string; color: string }>> = {
  fireball: { text: 'Boule de feu', color: '#F97316' },
  lightning: { text: 'Foudre', color: '#38BDF8' },
  frost_nova: { text: 'Onde de givre', color: '#38BDF8' },
  blade_rain: { text: 'Pluie de lames', color: '#94A3B8' },
  arrow_volley: { text: 'Volée de flèches', color: '#22C55E' },
  shadow_step: { text: 'Pas de l’ombre', color: '#06B6D4' },
  quake: { text: 'Séisme', color: '#D97706' },
  arcane_meteor: { text: 'Météore arcanique', color: '#A855F7' },
  class_special: { text: '', color: '#FACC15' },
  shield_charge: { text: 'Charge au bouclier', color: '#FBBF24' },
  blood_whirl: { text: 'Tourbillon sanglant', color: '#DC2626' },
  furie: { text: 'Furie', color: '#FB923C' },
  execution: { text: 'Exécution', color: '#EF4444' },
  roar: { text: 'Cri de guerre', color: '#FB923C' },
  mana_barrier: { text: 'Barrière de mana', color: '#38BDF8' },
  aegis: { text: 'Égide', color: '#FBBF24' },
  heavy_attack: { text: 'Coup puissant', color: '#FACC15' },
};
/** Coups au corps à corps : pendant l'annonce, il se ramasse sur place au lieu d'amorcer le geste. */
const MELEE_WINDUP = new Set(['furie', 'execution', 'heavy_attack', 'shield_charge', 'blood_whirl', 'shadow_step']);

interface FlyingObject {
  kind: 'weapon' | 'arrow' | 'fireball' | 'frost_orb' | 'chakram' | 'arcane_bolt';
  weaponId?: WeaponId;
  tint?: string;
  facing: 1 | -1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife?: number;
  isProjectile: boolean;
  bounces: number;
}

interface ActiveSlash {
  x: number;
  y: number;
  facing: 1 | -1;
  radius: number;
  color: string;
  isCrit: boolean;
  style?: SlashStyle;
  t: number;
  duration: number;
}

interface ActiveLightning {
  x: number;
  t: number;
  duration: number;
  /** moment (0..1) où la foudre tombe ; avant, le nuage se forme */
  strike?: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Afterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  alpha: number;
  color: string;
}

interface ActiveCastRune {
  x: number;
  radius: number;
  color: string;
  t: number;
  duration: number;
}

interface ActiveStarburst {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  t: number;
  duration: number;
  /** explosion de feu plutôt qu'éclat de choc */
  boom?: boolean;
}

export interface BattleHudSnapshot {
  leftHp: number;
  leftMaxHp: number;
  rightHp: number;
  rightMaxHp: number;
  leftPetHp: number;
  leftPetMaxHp: number;
  rightPetHp: number;
  rightPetMaxHp: number;
  leftRage: number;
  rightRage: number;
  leftPosture: number;
  leftMaxPosture: number;
  rightPosture: number;
  rightMaxPosture: number;
  leftClassId: BuildClassId;
  rightClassId: BuildClassId;
  leftClassCharges: number;
  leftClassMaxCharges: number;
  rightClassCharges: number;
  rightClassMaxCharges: number;
  leftManaShield: number;
  rightManaShield: number;
  playerStance: CombatStance;
  consumables: Partial<Record<ConsumableId, number>>;
  itemUsedThisTurn: boolean;
  comboStreak: number;
  rightIntent: EnemyIntent;
  activeRelic: ArenaRelic | null;
  canExecute: boolean;
  parryWindowOpen: boolean;
  parryWindowProgress: number;
  parryLocked: boolean;
  recentEvents: { id: number; turn: number; actor: 'left' | 'right'; message: string; isCrit?: boolean; isPerfectParry?: boolean }[];
  leftWeapon: WeaponId | null;
  rightWeapon: WeaponId | null;
  leftStatus: StatusSnapshot;
  rightStatus: StatusSnapshot;
  awaitingManualInput: boolean;
  manualActions: ManualAction[];
  lastMessage: string;
  turn: number;
}

const PARTICLE_POOL_SIZE = 280;

const EMPTY_STATUS: StatusSnapshot = {
  burnTurns: 0,
  bleedTurns: 0,
  poisonTurns: 0,
  frostTurns: 0,
  venomCoatTurns: 0,
  manaShieldHp: 0,
  classCharges: 0,
  classMaxCharges: 3,
  hunterMarks: 0,
  guardActive: false,
  stunned: false,
  netted: false,
  exposed: false,
  empowered: false,
  evading: false,
  vulnerable: false,
  resource: 0,
  resourceKind: 'energy',
};

export class BattleDirector {
  public readonly session: CombatSession;
  public readonly arenaId: ArenaId;

  private readonly worldW = 1000;
  private readonly worldH = 560;
  private readonly groundY = 462;
  private readonly leftHomeX = 335;
  private readonly rightHomeX = 665;

  private leftPose: FighterPose;
  private rightPose: FighterPose;
  private leftPetPose: PetPose;
  private rightPetPose: PetPose;

  private leftWeapon: WeaponId | null;
  private rightWeapon: WeaponId | null;
  private leftStatus: StatusSnapshot = { ...EMPTY_STATUS };
  private rightStatus: StatusSnapshot = { ...EMPTY_STATUS };

  private displayLeftHp: number;
  private displayRightHp: number;
  private displayLeftPetHp: number;
  private displayRightPetHp: number;
  private displayLeftRage: number;
  private displayRightRage: number;
  private displayLeftPosture = 100;
  private displayRightPosture = 100;
  private displayComboStreak = 0;
  private parryWindowOpen = false;
  private parryEligibleEvent = false;
  private parryWindowProgress = 0;
  private parryLockoutTimer = 0;
  private lastMessage = 'Le duel commence !';

  private eventQueue: CombatEvent[] = [];
  private activeEvent: CombatEvent | null = null;
  private eventTimer = 0;
  private eventDuration = 0.7;
  private impactFired = false;
  private nextTurnCooldown = 0.45;
  /** Temps mort après une action, avant la suivante du même tour (le mode auto respire, on a le temps de lire). */
  private eventGap = 0;
  private mode: CombatMode = 'auto';
  /** Annonce du coup avant qu'il parte. */
  private announceTimer = 0;
  private announceDur = 0;
  /** part du geste déjà jouée pendant l'annonce (sorts) */
  private announcedP = 0;
  private callout: { side: 'left' | 'right'; text: string; color: string; t: number; dur: number } | null = null;
  private victoryRaised = false;
  private battleOverAnnounced = false;
  private finishHoldTimer = 0;
  private skyFlashAlpha = 0;
  private skyFlashColor = '186, 230, 253';
  private introTimer = 0.62;
  private introBannerAnnounced = false;

  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private trauma = 0;
  private shakeDirX = 0;
  private camZoom = 1;
  private camTargetZoom = 1;
  private camX = 500;
  private camTargetX = 500;
  /** Scène plus haute que large (téléphone) : mis à jour à chaque rendu. */
  private portraitStage = false;
  private elapsed = 0;

  private particles: PooledParticle[] = [];
  private particleCursor = 0;
  private ambientMotes: AmbientMote[] = [];
  private floatingTexts: FloatingText[] = [];
  private flyingObjects: FlyingObject[] = [];
  private slashes: ActiveSlash[] = [];
  private lightnings: ActiveLightning[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private afterimages: Afterimage[] = [];
  private castRunes: ActiveCastRune[] = [];
  private starbursts: ActiveStarburst[] = [];
  private groundDecals: { x: number; kind: 'crack' | 'scorch' | 'frost'; alpha: number; scale: number }[] = [];
  private frostNovas: { x: number; t: number; duration: number }[] = [];
  private fallingBlades: { x: number; y: number; vy: number; rot: number; life: number }[] = [];
  private meteors: { x: number; y: number; vx: number; vy: number; radius: number; life: number }[] = [];
  private shieldWaves: { x: number; y: number; facing: 1 | -1; t: number; duration: number }[] = [];
  private whirlwinds: { x: number; t: number; duration: number }[] = [];
  private glintStars: { x: number; y: number; radius: number; color: string; t: number; duration: number }[] = [];
  private clashFlares: { x: number; y: number; color: string; t: number; duration: number; isPerfect: boolean }[] = [];
  private cannonBlasts: { x: number; y: number; facing: 1 | -1; t: number; duration: number }[] = [];
  private drainOrbs: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    cpY: number;
    color: string;
    t: number;
    duration: number;
  }[] = [];
  private phase2Bursts: { x: number; color: string; t: number; duration: number }[] = [];
  private statusAmbientTimer = 0;
  private cutInBanner: { title: string; subtitle: string; color: string; t: number; duration: number } | null = null;
  private arenaDimAlpha = 0;
  private koLetterboxAlpha = 0;
  private finisherFlashAlpha = 0;
  private koLandingBurstFired = false;
  private leftSetAura: { color: string; tier: number; name: string } | null = null;
  private rightSetAura: { color: string; tier: number; name: string } | null = null;
  private speedLineAlpha = 0;
  private speedLineColor = '#FACC15';

  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;

  private onHudUpdate: (snap: BattleHudSnapshot) => void;
  private onComplete: () => void;

  constructor(
    playerBrute: Brute,
    opponentBrute: Brute,
    arenaId: ArenaId,
    seed: number,
    onHudUpdate: (snap: BattleHudSnapshot) => void,
    onComplete: () => void
  ) {
    this.arenaId = arenaId;
    this.session = new CombatSession(playerBrute, opponentBrute, arenaId, seed);
    this.onHudUpdate = onHudUpdate;
    this.onComplete = onComplete;

    this.leftWeapon = this.session.left.activeWeapon;
    this.rightWeapon = this.session.right.activeWeapon;
    this.displayLeftHp = this.session.left.maxHp;
    this.displayRightHp = this.session.right.maxHp;
    this.displayLeftPetHp = this.session.left.petMaxHp;
    this.displayRightPetHp = this.session.right.petMaxHp;
    this.displayLeftRage = this.session.left.rage;
    this.displayRightRage = this.session.right.rage;
    this.displayLeftPosture = this.session.left.maxPosture;
    this.displayRightPosture = this.session.right.maxPosture;
    this.leftStatus = {
      ...EMPTY_STATUS,
      classCharges: this.session.left.classCharges,
      classMaxCharges: this.session.left.classMaxCharges,
      manaShieldHp: this.session.left.manaShieldHp,
      hunterMarks: this.session.left.hunterMarks,
    };
    this.rightStatus = {
      ...EMPTY_STATUS,
      classCharges: this.session.right.classCharges,
      classMaxCharges: this.session.right.classMaxCharges,
      manaShieldHp: this.session.right.manaShieldHp,
      hunterMarks: this.session.right.hunterMarks,
    };

    // Start slightly outside home spots for dramatic entrance leap onto the arena sand
    this.leftPose = this.createInitialPose(this.leftHomeX - 210, 1);
    this.rightPose = this.createInitialPose(this.rightHomeX + 210, -1);
    this.leftPose.classId = getBruteCombatClass(this.session.left.brute).id;
    this.rightPose.classId = getBruteCombatClass(this.session.right.brute).id;
    const leftTopSet = computeActiveGearSets(this.session.left.brute).find((s) => s.equippedCount >= 4);
    if (leftTopSet) {
      this.leftSetAura = {
        color: leftTopSet.set.accentColor,
        tier: leftTopSet.equippedCount,
        name: leftTopSet.set.shortName,
      };
    }
    const rightTopSet = computeActiveGearSets(this.session.right.brute).find((s) => s.equippedCount >= 4);
    if (rightTopSet) {
      this.rightSetAura = {
        color: rightTopSet.set.accentColor,
        tier: rightTopSet.equippedCount,
        name: rightTopSet.set.shortName,
      };
    }
    this.leftPetPose = this.createInitialPetPose(this.leftHomeX - 110, 1, this.session.left.petId !== null);
    this.rightPetPose = this.createInitialPetPose(this.rightHomeX + 110, -1, this.session.right.petId !== null);

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        life: 0,
        maxLife: 0.5,
        color: '#D9A760',
        kind: 'dust',
        rot: 0,
        vrot: 0,
      });
    }

    for (let i = 0; i < 24; i++) {
      this.ambientMotes.push({
        x: Math.random() * this.worldW,
        y: 80 + Math.random() * 380,
        vx: (Math.random() - 0.35) * 18,
        vy: arenaId === 'colosseum' ? -4 - Math.random() * 6 : -14 - Math.random() * 20,
        size: 1.8 + Math.random() * 2.8,
        alpha: 0.25 + Math.random() * 0.45,
      });
    }

    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.src = ARENAS[arenaId].imageUrl;
      img.onload = () => {
        this.bgImage = img;
        this.bgLoaded = true;
      };
    }

    this.emitHud();
  }

  private createInitialPose(x: number, facing: 1 | -1): FighterPose {
    return {
      x,
      y: 0,
      facing,
      scaleX: 1,
      scaleY: 1,
      bodyLean: 0,
      walkCycle: 0,
      armSwing: -0.35,
      offArmAngle: 0.3,
      breath: Math.random() * Math.PI * 2,
      expression: 'idle',
      hitFlash: 0,
      furieAura: 0,
      netted: false,
      guardActive: false,
      burning: false,
      bleeding: false,
      stunned: false,
      koAngle: 0,
      capeWave: Math.random() * 6,
    };
  }

  private createInitialPetPose(x: number, facing: 1 | -1, alive: boolean): PetPose {
    return {
      x,
      y: 0,
      facing,
      scaleX: 1,
      scaleY: 1,
      runCycle: 0,
      biteOpen: 0,
      hitFlash: 0,
      koAlpha: alive ? 1 : 0,
    };
  }

  public performManualAction(action: ManualAction): boolean {
    if (this.session.finished || !this.session.awaitingPlayerInput) return false;
    const emitted = this.session.executeManualAction(action);
    if (emitted.length === 0) return false;
    this.eventQueue.push(...emitted);
    this.emitHud();
    return true;
  }

  public setPlayerStance(stance: CombatStance): void {
    if (this.session.finished) return;
    this.session.setPlayerStance(stance);
    soundEngine.playClick();
    this.emitHud();
  }

  public usePlayerConsumable(id: ConsumableId, onConsume?: (id: ConsumableId) => void): boolean {
    if (this.session.finished || !this.session.awaitingPlayerInput) return false;
    const emitted = this.session.usePlayerConsumable(id);
    if (emitted.length === 0) return false;
    onConsume?.(id);
    this.eventQueue.push(...emitted);
    this.emitHud();
    return true;
  }

  public triggerFurieNow(): boolean {
    const canExec = this.session.canPlayerExecute();
    if (this.session.finished || (!canExec && (this.displayLeftRage < 100 || this.session.left.rage < 100))) {
      return false;
    }
    const furieEvents = this.session.triggerPlayerFurie();
    if (furieEvents.length === 0) return false;
    this.eventQueue.unshift(...furieEvents);
    soundEngine.playFurie();
    this.addTrauma(canExec ? 0.65 : 0.5);
    this.emitHud();
    return true;
  }

  public attemptActiveParry(): boolean {
    const ev = this.activeEvent;
    // Anti-spam : si le joueur appuie trop tôt (avant la fenêtre réflexe) ou pendant un verrou,
    // on verrouille la parade 0.75 s avec un feedback clair.
    if (this.parryLockoutTimer > 0) return false;
    if (!this.parryWindowOpen || !ev || this.impactFired || this.announceTimer > 0) {
      if (this.parryEligibleEvent && ev && !this.impactFired) {
        this.parryLockoutTimer = 0.75;
        this.parryWindowOpen = false;
        this.parryWindowProgress = 0;
        this.addFloatingText(this.leftPose.x, this.groundY - 148, 'TROP TÔT !', '#F87171', 1.05);
        this.emitHud();
      }
      return false;
    }
    const followUp = this.session.registerPlayerPerfectParry(ev);
    this.parryWindowOpen = false;
    this.parryEligibleEvent = false;
    this.parryWindowProgress = 0;
    if (followUp.length > 0) {
      // Remove any queued KO against player that was cancelled by this parry
      this.eventQueue = this.eventQueue.filter((q) => !(q.type === 'ko' && q.target === 'left'));
      this.eventQueue.unshift(...followUp);
    }
    soundEngine.playParryPerfect();
    this.skyFlashColor = '253, 224, 71';
    this.skyFlashAlpha = 0.35;
    this.hitstopTimer = 0.085;
    this.leftPose.scaleX = 1.18;
    this.leftPose.scaleY = 0.86;
    this.spawnShockwave(this.leftPose.x, 110, '#FACC15');
    this.spawnBurst(this.leftPose.x + 28, this.groundY - 76, 22, '#FDE047', 'star');
    this.starbursts.push({
      x: this.leftPose.x + 24,
      y: this.groundY - 76,
      maxRadius: 60,
      color: '#FACC15',
      t: 0,
      duration: 0.3,
    });
    this.clashFlares.push({
      x: this.leftPose.x + 30,
      y: this.groundY - 78,
      color: '#FACC15',
      t: 0,
      duration: 0.36,
      isPerfect: true,
    });
    this.addFloatingText(this.leftPose.x, this.groundY - 148, 'PARADE PARFAITE !', '#FACC15', 1.32);
    if (ev.isPostureBreak) {
      soundEngine.playPostureBreak();
      this.addFloatingText(this.rightPose.x, this.groundY - 165, 'POSTURE BRISÉE !', '#EF4444', 1.28);
    }
    this.emitHud();
    return true;
  }

  public skipToEnd(): void {
    this.session.runToCompletion();
    this.eventQueue = [];
    this.activeEvent = null;
    this.announceTimer = 0;
    this.callout = null;
    this.parryWindowOpen = false;
    this.displayLeftHp = this.session.left.hp;
    this.displayRightHp = this.session.right.hp;
    this.displayLeftPetHp = this.session.left.petHp;
    this.displayRightPetHp = this.session.right.petHp;
    this.displayLeftRage = Math.round(this.session.left.rage);
    this.displayRightRage = Math.round(this.session.right.rage);
    this.displayLeftPosture = Math.round(this.session.left.posture);
    this.displayRightPosture = Math.round(this.session.right.posture);
    this.displayComboStreak = this.session.left.comboStreak;
    this.leftWeapon = this.session.left.activeWeapon;
    this.rightWeapon = this.session.right.activeWeapon;
    this.lastMessage = this.session.events[this.session.events.length - 1]?.message ?? 'Combat terminé !';
    if (this.session.winner === 'left') {
      this.leftPose.expression = 'victory';
      this.rightPose.expression = 'ko';
      this.rightPose.koAngle = Math.PI / 2;
    } else {
      this.rightPose.expression = 'victory';
      this.leftPose.expression = 'ko';
      this.leftPose.koAngle = Math.PI / 2;
    }
    this.emitHud();
    if (!this.battleOverAnnounced) {
      this.battleOverAnnounced = true;
      this.onComplete();
    }
  }

  private emitHud(): void {
    this.onHudUpdate({
      leftHp: this.displayLeftHp,
      leftMaxHp: this.session.left.maxHp,
      rightHp: this.displayRightHp,
      rightMaxHp: this.session.right.maxHp,
      leftPetHp: this.displayLeftPetHp,
      leftPetMaxHp: this.session.left.petMaxHp,
      rightPetHp: this.displayRightPetHp,
      rightPetMaxHp: this.session.right.petMaxHp,
      leftRage: this.displayLeftRage,
      rightRage: this.displayRightRage,
      leftPosture: this.displayLeftPosture,
      leftMaxPosture: this.session.left.maxPosture,
      rightPosture: this.displayRightPosture,
      rightMaxPosture: this.session.right.maxPosture,
      leftClassId: getBruteCombatClass(this.session.left.brute).id,
      rightClassId: getBruteCombatClass(this.session.right.brute).id,
      leftClassCharges: this.leftStatus.classCharges ?? this.session.left.classCharges,
      leftClassMaxCharges: this.leftStatus.classMaxCharges ?? this.session.left.classMaxCharges,
      rightClassCharges: this.rightStatus.classCharges ?? this.session.right.classCharges,
      rightClassMaxCharges: this.rightStatus.classMaxCharges ?? this.session.right.classMaxCharges,
      leftManaShield: this.leftStatus.manaShieldHp ?? this.session.left.manaShieldHp,
      rightManaShield: this.rightStatus.manaShieldHp ?? this.session.right.manaShieldHp,
      playerStance: this.session.left.stance,
      consumables: { ...this.session.playerConsumables },
      itemUsedThisTurn: this.session.itemUsedThisTurn,
      comboStreak: this.displayComboStreak,
      rightIntent: this.session.rightIntent,
      activeRelic: this.session.activeRelic,
      canExecute: this.session.canPlayerExecute(),
      parryWindowOpen: this.parryWindowOpen,
      parryWindowProgress: this.parryWindowProgress,
      parryLocked: this.parryLockoutTimer > 0,
      recentEvents: this.session.events.slice(-28).map((e) => ({
        id: e.id,
        turn: e.turn,
        actor: e.actor,
        message: e.message,
        isCrit: e.isCrit,
        isPerfectParry: e.isPerfectParry,
      })),
      leftWeapon: this.leftWeapon,
      rightWeapon: this.rightWeapon,
      leftStatus: this.leftStatus,
      rightStatus: this.rightStatus,
      awaitingManualInput: this.session.awaitingPlayerInput && !this.activeEvent && this.eventQueue.length === 0,
      manualActions: this.session.getAvailableManualActions(),
      lastMessage: this.lastMessage,
      turn: this.session.turn,
    });
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    maxLife: number,
    color: string,
    kind: PooledParticle['kind']
  ): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.color = color;
    p.kind = kind;
    p.rot = Math.random() * Math.PI * 2;
    p.vrot = (Math.random() - 0.5) * 10;
  }

  private spawnBurst(x: number, y: number, count: number, color: string, kind: PooledParticle['kind']): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 255;
      this.spawnParticle(
        x,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd - 95,
        kind === 'star' ? 7 + Math.random() * 6 : 4 + Math.random() * 5,
        0.3 + Math.random() * 0.38,
        color,
        kind
      );
    }
  }

  private spawnShockwave(x: number, maxRadius: number, color: string): void {
    this.shockwaves.push({
      x,
      y: this.groundY + 2,
      radius: 14,
      maxRadius,
      color,
      life: 0.38,
      maxLife: 0.38,
    });
  }

  private spawnDust(x: number, count = 4): void {
    const dust = ARENAS[this.arenaId].dustColor;
    for (let i = 0; i < count; i++) {
      this.spawnParticle(
        x + (Math.random() - 0.5) * 26,
        this.groundY - 2,
        (Math.random() - 0.5) * 85,
        -25 - Math.random() * 55,
        6 + Math.random() * 8,
        0.35 + Math.random() * 0.3,
        dust,
        'dust'
      );
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    // File verticale : chaque texte récent posé au même endroit pousse le nouveau vers le haut.
    let lane = 0;
    for (const o of this.floatingTexts) {
      if (!o.minor && o.maxLife - o.life < 0.55 && Math.abs(o.x - x) < 150) lane++;
    }
    this.floatingTexts.push({
      x,
      y: y - Math.min(lane, 3) * 30,
      vy: -80,
      text,
      color,
      scale,
      life: 1.08,
      maxLife: 1.08,
    });
  }

  /** Petits dégâts (saignement, épines…) : plus discrets, et cumulés en un seul chiffre s'ils se suivent. */
  private addMinorText(x: number, y: number, label: string, amount: number, color: string): void {
    const prev = this.floatingTexts.find((o) => o.minor === label && Math.abs(o.x - x) < 150 && o.life > 0.3);
    if (prev) {
      prev.amount = (prev.amount ?? 0) + amount;
      prev.text = `${label} -${prev.amount}`;
      prev.life = Math.max(prev.life, 0.85);
      return;
    }
    this.floatingTexts.push({ x, y: y + 40, vy: -46, text: `${label} -${amount}`, color, scale: 0.7, life: 1, maxLife: 1, minor: label, amount });
  }

  private petHomeX(side: 'left' | 'right'): number {
    // Sur téléphone, les compagnons se rapprochent pour rester dans le cadre.
    const off = this.portraitStage ? 66 : 110;
    return side === 'left' ? this.leftHomeX - off : this.rightHomeX + off;
  }

  /** Les compagnons reviennent à leur place après un coup reçu ou une attaque. */
  private settlePets(simDt: number): void {
    const ev = this.activeEvent;
    for (const side of ['left', 'right'] as const) {
      const pp = side === 'left' ? this.leftPetPose : this.rightPetPose;
      pp.scaleX += (1 - pp.scaleX) * Math.min(1, simDt * 10);
      pp.scaleY += (1 - pp.scaleY) * Math.min(1, simDt * 10);
      if (ev && ev.type === 'pet_attack' && ev.actor === side && this.announceTimer <= 0) continue;
      pp.x += (this.petHomeX(side) - pp.x) * Math.min(1, simDt * 5);
      pp.y = Math.max(0, pp.y - simDt * 160);
    }
  }

  private addTrauma(amount: number, dirX = 0): void {
    this.trauma = Math.min(1, this.trauma + amount);
    if (dirX !== 0) this.shakeDirX = Math.sign(dirX);
  }

  public update(rawDt: number, speedMultiplier: number, paused: boolean, combatMode: CombatMode): void {
    if (paused) return;
    this.mode = combatMode;
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    this.trauma = Math.max(0, this.trauma - dt * 2.1);
    this.skyFlashAlpha = Math.max(0, this.skyFlashAlpha - dt * 3.8);
    this.speedLineAlpha = Math.max(0, this.speedLineAlpha - dt * 2.8);
    this.finisherFlashAlpha = Math.max(0, this.finisherFlashAlpha - dt * 2.6);
    this.leftPose.hitFlash = Math.max(0, this.leftPose.hitFlash - dt * 9);
    this.rightPose.hitFlash = Math.max(0, this.rightPose.hitFlash - dt * 9);
    this.leftPetPose.hitFlash = Math.max(0, this.leftPetPose.hitFlash - dt * 9);
    this.rightPetPose.hitFlash = Math.max(0, this.rightPetPose.hitFlash - dt * 9);
    if (this.parryLockoutTimer > 0) {
      this.parryLockoutTimer = Math.max(0, this.parryLockoutTimer - dt);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    const slowScale = this.slowMoTimer > 0 ? 0.22 : 1;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      this.koLetterboxAlpha = Math.min(1, this.koLetterboxAlpha + dt * 7.5);
    } else {
      this.koLetterboxAlpha = Math.max(0, this.koLetterboxAlpha - dt * 2.2);
    }
    const simDt = dt * speedMultiplier * slowScale;

    for (const pose of [this.leftPose, this.rightPose]) {
      pose.breath += simDt * 3.8;
      pose.capeWave += simDt * 6.2;
      pose.scaleX += (1 - pose.scaleX) * Math.min(1, simDt * 12);
      pose.scaleY += (1 - pose.scaleY) * Math.min(1, simDt * 12);
    }
    this.leftPose.furieAura = this.displayLeftRage >= 100 ? 0.85 + Math.sin(this.elapsed * 10) * 0.15 : 0;
    this.rightPose.furieAura = this.displayRightRage >= 100 ? 0.75 + Math.sin(this.elapsed * 10) * 0.15 : 0;

    // Sync fighter visual status flags & class mechanics
    this.leftPose.guardActive = this.leftStatus.guardActive;
    this.leftPose.burning = this.leftStatus.burnTurns > 0;
    this.leftPose.bleeding = this.leftStatus.bleedTurns > 0;
    this.leftPose.poisoned = this.leftStatus.poisonTurns > 0;
    this.leftPose.frozen = this.leftStatus.frostTurns > 0;
    this.leftPose.venomCoated = this.leftStatus.venomCoatTurns > 0;
    this.leftPose.stunned = this.leftStatus.stunned;
    this.leftPose.netted = this.leftStatus.netted;
    this.leftPose.classId = getBruteCombatClass(this.session.left.brute).id;
    this.leftPose.classCharges = this.leftStatus.classCharges ?? 0;
    this.leftPose.hunterMarks = this.leftStatus.hunterMarks ?? 0;
    this.leftPose.manaShieldHp = this.leftStatus.manaShieldHp ?? 0;

    this.rightPose.guardActive = this.rightStatus.guardActive;
    this.rightPose.burning = this.rightStatus.burnTurns > 0;
    this.rightPose.bleeding = this.rightStatus.bleedTurns > 0;
    this.rightPose.poisoned = this.rightStatus.poisonTurns > 0;
    this.rightPose.frozen = this.rightStatus.frostTurns > 0;
    this.rightPose.venomCoated = this.rightStatus.venomCoatTurns > 0;
    this.rightPose.stunned = this.rightStatus.stunned;
    this.rightPose.netted = this.rightStatus.netted;
    this.rightPose.classId = getBruteCombatClass(this.session.right.brute).id;
    this.rightPose.classCharges = this.rightStatus.classCharges ?? 0;
    this.rightPose.hunterMarks = this.rightStatus.hunterMarks ?? 0;
    this.rightPose.manaShieldHp = this.rightStatus.manaShieldHp ?? 0;

    this.camZoom += (this.camTargetZoom - this.camZoom) * Math.min(1, dt * 6.5);
    this.camX += (this.camTargetX - this.camX) * Math.min(1, dt * 6.5);

    this.updateEffects(simDt);
    this.settlePets(simDt);
    if (this.callout) {
      this.callout.t += simDt;
      if (this.callout.t >= this.callout.dur) this.callout = null;
    }

    // Dramatic Battle Entrance Choreography (fighters leap onto the sand with dust plumes)
    if (this.introTimer > 0) {
      this.introTimer = Math.max(0, this.introTimer - dt);
      const prog = 1 - this.introTimer / 0.62;
      const eased = this.easeOutCubic(Math.min(1, prog));
      this.leftPose.x = this.leftHomeX - 210 * (1 - eased);
      this.rightPose.x = this.rightHomeX + 210 * (1 - eased);
      const hop = Math.sin(Math.min(1, prog) * Math.PI) * 52;
      this.leftPose.y = hop;
      this.rightPose.y = hop;
      this.leftPose.bodyLean = 0.22 * (1 - prog);
      this.rightPose.bodyLean = 0.22 * (1 - prog);
      this.leftPose.expression = 'fierce';
      this.rightPose.expression = 'fierce';
      if (this.introTimer === 0 && !this.introBannerAnnounced) {
        this.introBannerAnnounced = true;
        this.leftPose.y = 0;
        this.rightPose.y = 0;
        this.leftPose.scaleX = 1.16;
        this.leftPose.scaleY = 0.84;
        this.rightPose.scaleX = 1.16;
        this.rightPose.scaleY = 0.84;
        this.leftPose.expression = 'idle';
        this.rightPose.expression = 'idle';
        this.spawnDust(this.leftHomeX, 7);
        this.spawnDust(this.rightHomeX, 7);
        this.spawnShockwave(this.leftHomeX, 65, ARENAS[this.arenaId].dustColor);
        this.spawnShockwave(this.rightHomeX, 65, ARENAS[this.arenaId].dustColor);
        this.addFloatingText(500, this.groundY - 145, 'COMBAT !', '#FACC15', 1.55);
        if (this.leftSetAura && this.leftSetAura.tier >= 6) {
          this.addFloatingText(
            this.leftHomeX,
            this.groundY - 190,
            `✦ PANOPLIE ${this.leftSetAura.name.toUpperCase()} !`,
            this.leftSetAura.color,
            0.95
          );
        }
        soundEngine.playWhoosh(true);
      }
      return;
    }

    // If user switches from manual -> auto while waiting, release input lock immediately!
    if (combatMode === 'auto' && this.session.awaitingPlayerInput) {
      this.session.awaitingPlayerInput = false;
      const autoEvents = this.session.advanceOrStep(false);
      this.eventQueue.push(...autoEvents);
      this.emitHud();
    }

    if (this.activeEvent && this.announceTimer > 0) {
      this.updateAnnounce(simDt);
    } else if (this.activeEvent) {
      this.updateActiveEvent(simDt);
    } else if (this.eventQueue.length > 0 && this.eventGap > 0) {
      this.eventGap -= simDt;
      this.returnActorsHome(simDt);
    } else if (this.eventQueue.length > 0) {
      this.startEvent(this.eventQueue.shift()!, combatMode);
    } else if (!this.session.finished) {
      this.returnActorsHome(simDt);
      if (combatMode === 'manual' && this.session.awaitingPlayerInput) {
        this.leftPose.expression = 'fierce';
        return;
      }
      this.nextTurnCooldown -= simDt;
      if (this.nextTurnCooldown <= 0) {
        const nextEvents = this.session.advanceOrStep(combatMode === 'manual');
        this.eventQueue.push(...nextEvents);
        // Auto : un vrai temps entre deux échanges ; manuel : la main revient vite au joueur.
        this.nextTurnCooldown = combatMode === 'auto' ? 0.7 : 0.25;
        if (this.session.awaitingPlayerInput && nextEvents.length === 0) {
          this.lastMessage = 'Choisissez votre action !';
          this.emitHud();
        }
      }
    } else {
      // Celebratory victory hop while waiting for result modal
      const winnerPose = this.session.winner === 'left' ? this.leftPose : this.rightPose;
      const wt = this.finishHoldTimer;
      winnerPose.expression = 'victory';
      // Deux bonds de joie, puis il se plante et lève son arme.
      winnerPose.y = wt < 0.55 ? Math.abs(Math.sin(wt * Math.PI * 2 / 0.55)) * 18 : Math.max(0, winnerPose.y - dt * 300);
      if (wt >= 0.6 && !this.victoryRaised) {
        this.victoryRaised = true;
        const tip = inkWeaponTip(winnerPose);
        this.glintStars.push({ x: tip ? tip.x : winnerPose.x, y: tip ? tip.y : this.groundY - 160, radius: 44, color: '#FACC15', t: 0, duration: 0.5 });
        this.spawnBurst(winnerPose.x, this.groundY - 150, 20, '#FACC15', 'confetti');
        winnerPose.scaleX = 0.9;
        winnerPose.scaleY = 1.12;
        soundEngine.playRelicPickup();
      }
      const loserPose = this.session.winner === 'left' ? this.rightPose : this.leftPose;
      // Le vaincu est allongé vers l’extérieur : on cadre le milieu de son corps, et on recule sur téléphone.
      const loserBodyX = loserPose.x - loserPose.facing * 80;
      // D'abord les deux combattants, puis on se resserre sur le vainqueur.
      const onWinner = Math.min(1, Math.max(0, (wt - 0.6) / 0.5));
      this.camTargetZoom = this.portraitStage ? 0.82 + 0.3 * onWinner : 1 + 0.14 * onWinner;
      this.camTargetX = (winnerPose.x + loserBodyX) * 0.5 * (1 - onWinner) + winnerPose.x * onWinner;
      this.finishHoldTimer += dt;
      if (this.finishHoldTimer > 1.9 && !this.battleOverAnnounced) {
        this.battleOverAnnounced = true;
        this.onComplete();
      }
    }
  }

  /** Départ d'un projectile : la pointe de l'arme (ou l'arc) au dernier dessin, sinon devant le torse ; il arrive à hauteur de poitrine. */
  private castFrom(pose: FighterPose, dir: number, life: number, targetY = this.groundY - 78): { x: number; y: number; vy: number } {
    const tip = inkWeaponTip(pose);
    const ok = !!tip && Math.abs(tip.x - pose.x) < 170 && tip.y > this.groundY - 260 && tip.y < this.groundY - 10;
    const x = ok ? tip!.x : pose.x + dir * 32;
    const y = ok ? tip!.y : this.groundY - 78;
    return { x, y, vy: (targetY - y) / life };
  }

  /** Résout le style visuel, l'élément et la teinte propres à chaque arme et attaque. */
  private resolveWeaponProfile(weaponId: WeaponId | null | undefined, ev: CombatEvent): {
    slashStyle: SlashStyle;
    accentColor: string;
    element: 'fire' | 'frost' | 'poison' | 'bleed' | 'lightning' | 'arcane' | 'blood' | 'none';
    isPolearm: boolean;
    isBlunt: boolean;
    isTwin: boolean;
    isWhip: boolean;
    isShield: boolean;
    isArcane: boolean;
    isCannon: boolean;
    isUnarmedOrFist: boolean;
  } {
    const w = weaponId ? WEAPONS[weaponId] : null;
    const vk = w?.visualKey ?? weaponId ?? '';
    const fam = weaponId ? getWeaponMasteryFamily(weaponId) : null;
    const isUnarmedOrFist = !w || vk === 'gantelets_titan' || weaponId === 'gantelets_titan';
    const isCannon = vk === 'canon_mitraille' || weaponId === 'canon_mitraille';
    const isShield = w?.type === 'shield' || vk === 'bouclier_pique';
    const isWhip = w?.type === 'whip' || vk === 'fouet' || vk === 'kusarigama';
    const isPolearm = w?.type === 'polearm' || fam === 'polearm';
    const isBlunt = w?.type === 'blunt' || fam === 'blunt';
    const isArcane = w?.type === 'arcane' || fam === 'arcane' || vk === 'faux_ombre' || vk === 'faux_cristal';
    const isTwin =
      Boolean(w?.guaranteedDouble) ||
      vk === 'lames_doubles' ||
      vk === 'dagues_venin' ||
      vk === 'griffe' ||
      (weaponId ? weaponId.includes('dague') || weaponId.includes('griffe') : false);
    const isHeavyCleave =
      fam === 'axe' ||
      vk === 'espadon' ||
      vk === 'espadon_runique' ||
      vk === 'hache' ||
      vk === 'hache_double';

    let element: 'fire' | 'frost' | 'poison' | 'bleed' | 'lightning' | 'arcane' | 'blood' | 'none' = 'none';
    if (ev.fxTint === 'frost' || ev.statusApplied === 'frost' || w?.inflictsFrost) element = 'frost';
    else if (ev.fxTint === 'poison' || ev.statusApplied === 'poison' || w?.inflictsPoison) element = 'poison';
    else if (ev.fxTint === 'blood' || (w?.lifestealRatio && w.lifestealRatio > 0)) element = 'blood';
    else if (ev.statusApplied === 'burn' || w?.inflictsBurn) element = 'fire';
    else if (ev.statusApplied === 'bleed' || w?.inflictsBleed) element = 'bleed';
    else if (ev.statusApplied === 'stun' || w?.inflictsStun) element = 'lightning';
    else if (ev.fxTint === 'arcane' || isArcane) element = 'arcane';

    const slashStyle: SlashStyle = isUnarmedOrFist
      ? 'fist_punch'
      : isWhip
      ? 'whip_lash'
      : isPolearm
      ? 'thrust'
      : isTwin
      ? 'x_cross'
      : isBlunt
      ? 'blunt_slam'
      : isArcane
      ? 'arcane_crescent'
      : isHeavyCleave || ev.type === 'heavy_attack' || ev.type === 'execution'
      ? 'overhead'
      : 'sweep';

    const elemColor: Record<typeof element, string | null> = {
      fire: '#F97316',
      frost: '#38BDF8',
      poison: '#84CC16',
      bleed: '#F43F5E',
      lightning: '#FACC15',
      arcane: '#C084FC',
      blood: '#DC2626',
      none: null,
    };
    const accentColor = ev.fxColor ?? elemColor[element] ?? w?.accentColor ?? '#FAF1E2';

    return {
      slashStyle,
      accentColor,
      element,
      isPolearm,
      isBlunt,
      isTwin,
      isWhip,
      isShield,
      isArcane,
      isCannon,
      isUnarmedOrFist,
    };
  }

  private startEvent(ev: CombatEvent, combatMode: CombatMode): void {
    this.activeEvent = ev;
    this.eventTimer = 0;
    this.impactFired = false;
    this.beginAnnounce(ev);

    const canOpenParry =
      combatMode === 'manual' &&
      ev.actor === 'right' &&
      ev.target === 'left' &&
      !ev.targetIsPet &&
      !ev.isDodged &&
      !ev.isPerfectParry &&
      (ev.type === 'attack' || ev.type === 'heavy_attack' || ev.type === 'furie');

    this.parryEligibleEvent = canOpenParry;
    this.parryWindowOpen = false;
    this.parryWindowProgress = 0;
    this.emitHud();

    const isBossPhase2 = ev.type === 'buff' && Boolean(ev.fxLabel && ev.fxLabel.startsWith('PHASE 2'));
    if (ev.type === 'draw_weapon' || ev.type === 'dot_tick') {
      this.eventDuration = 0.42;
      if (ev.type === 'draw_weapon') soundEngine.playClick();
    } else if (ev.type === 'guard' || ev.type === 'aegis' || ev.type === 'feint' || ev.type === 'use_item' || ev.type === 'mana_barrier') {
      this.eventDuration = 0.58;
    } else if (ev.type === 'relic_pickup') {
      this.eventDuration = 0.64;
    } else if (isBossPhase2) {
      this.eventDuration = 1.12;
      const actorBrute = ev.actor === 'left' ? this.session.left.brute : this.session.right.brute;
      const actorPose = ev.actor === 'left' ? this.leftPose : this.rightPose;
      const col = ev.fxColor ?? '#F59E0B';
      soundEngine.playClassSpecial();
      this.glintStars.push({
        x: actorPose.x,
        y: this.groundY - 122,
        radius: 48,
        color: col,
        t: 0,
        duration: 0.45,
      });
      this.cutInBanner = {
        title: `⚡ ${(ev.fxLabel ?? 'PHASE 2').toUpperCase()} !`,
        subtitle: `${actorBrute.name} · ÉVEIL DU CHAMPION`,
        color: col,
        t: 0,
        duration: 1.08,
      };
      this.arenaDimAlpha = 0.44;
    } else if (ev.type === 'potion' || ev.type === 'roar' || ev.type === 'buff' || ev.type === 'debuff') {
      this.eventDuration = 0.65;
    } else if (
      ev.type === 'lightning' ||
      ev.type === 'frost_nova' ||
      ev.type === 'blade_rain' ||
      ev.type === 'arrow_volley' ||
      ev.type === 'shadow_step' ||
      ev.type === 'shield_charge' ||
      ev.type === 'blood_whirl'
    ) {
      this.eventDuration = 0.84;
    } else if (ev.type === 'quake' || ev.type === 'arcane_meteor' || ev.type === 'class_special') {
      this.eventDuration = 0.94;
      const actorBrute = ev.actor === 'left' ? this.session.left.brute : this.session.right.brute;
      const actorCls = getBruteCombatClass(actorBrute);
      const actorPose = ev.actor === 'left' ? this.leftPose : this.rightPose;
      if (ev.type === 'class_special') soundEngine.playClassSpecial();
      this.glintStars.push({
        x: actorPose.x,
        y: this.groundY - 118,
        radius: 40,
        color: actorCls.auraColor,
        t: 0,
        duration: 0.34,
      });
      this.cutInBanner = {
        title:
          ev.type === 'class_special'
            ? `${actorCls.specialName.toUpperCase()} !`
            : ev.type === 'arcane_meteor'
            ? 'MÉTÉORE ARCANIQUE !'
            : 'SÉISME TITAN !',
        subtitle: `${actorBrute.name} · ${actorCls.name}`,
        color: actorCls.auraColor,
        t: 0,
        duration: 0.9,
      };
      this.arenaDimAlpha = 0.3;
    } else if (ev.type === 'fireball' || ev.type === 'arrow') {
      this.eventDuration = 0.72;
    } else if (ev.type === 'execution') {
      this.eventDuration = 0.96;
      this.skyFlashColor = '239, 68, 68';
      this.skyFlashAlpha = 0.35;
    } else if (ev.type === 'furie' || ev.type === 'heavy_attack') {
      this.eventDuration = canOpenParry ? 1.05 : 0.86;
    } else if (ev.type === 'ko') {
      this.eventDuration = 0.9;
    } else if (ev.type === 'pet_attack') {
      this.eventDuration = 0.9;
    } else if (ev.comboIndex > 1) {
      this.eventDuration = 0.48;
    } else {
      this.eventDuration = canOpenParry ? 0.92 : 0.72;
    }

    if (
      ev.type === 'attack' ||
      ev.type === 'heavy_attack' ||
      ev.type === 'furie' ||
      ev.type === 'execution' ||
      ev.type === 'pet_attack' ||
      ev.type === 'shield_charge' ||
      ev.type === 'blood_whirl'
    ) {
      soundEngine.playWhoosh(
        ev.type === 'furie' ||
          ev.type === 'execution' ||
          ev.type === 'heavy_attack' ||
          ev.type === 'shield_charge' ||
          ev.type === 'blood_whirl' ||
          ev.isCrit
      );
      const actorPose = ev.actor === 'left' ? this.leftPose : this.rightPose;
      const actorBrute = ev.actor === 'left' ? this.session.left.brute : this.session.right.brute;
      const actorCls = getBruteCombatClass(actorBrute);
      const actorDir = ev.actor === 'left' ? 1 : -1;

      // Weapon anticipation glint star on heavy/crit/special wind-ups!
      if (
        ev.type === 'furie' ||
        ev.type === 'execution' ||
        ev.type === 'heavy_attack' ||
        ev.type === 'shield_charge' ||
        ev.type === 'blood_whirl' ||
        ev.isCrit
      ) {
        this.glintStars.push({
          x: actorPose.x + actorDir * 24,
          y: this.groundY - 112,
          radius: ev.type === 'execution' || ev.type === 'furie' ? 38 : 26,
          color: ev.type === 'execution' ? '#EF4444' : ev.type === 'furie' ? '#FB923C' : '#FACC15',
          t: 0,
          duration: 0.3,
        });
      }

      // Comic Technique Cut-In Banner + subtle arena spotlight dim on ultimates
      if (ev.type === 'execution' || ev.type === 'furie' || ev.type === 'shield_charge' || ev.type === 'blood_whirl') {
        const title =
          ev.type === 'execution'
            ? 'EXÉCUTION FATALE !'
            : ev.type === 'furie'
            ? 'FURIE DE L’ARÈNE !'
            : ev.type === 'shield_charge'
            ? 'CHARGE DU BASTION !'
            : 'TOURBILLON DE SANG !';
        this.cutInBanner = {
          title,
          subtitle: `${actorBrute.name} · ${actorCls.name}`,
          color: ev.type === 'execution' ? '#EF4444' : ev.type === 'furie' ? '#FB923C' : actorCls.accentColor,
          t: 0,
          duration: 0.85,
        };
        this.arenaDimAlpha = 0.28;
      }

      if (ev.type === 'furie' || ev.type === 'execution' || ev.type === 'heavy_attack' || ev.type === 'shield_charge') {
        actorPose.scaleX = 1.18;
        actorPose.scaleY = 0.82;
        this.spawnDust(actorPose.x, 5);
      }
    }

    // Spawn spinning ground cast rune for spells, specials & stances
    if (
      ev.type === 'fireball' ||
      ev.type === 'lightning' ||
      ev.type === 'frost_nova' ||
      ev.type === 'blade_rain' ||
      ev.type === 'quake' ||
      ev.type === 'arcane_meteor' ||
      ev.type === 'mana_barrier' ||
      ev.type === 'arrow_volley' ||
      ev.type === 'shadow_step' ||
      ev.type === 'class_special' ||
      ev.type === 'aegis' ||
      ev.type === 'potion' ||
      ev.type === 'use_item' ||
      ev.type === 'roar' ||
      ev.type === 'feint' ||
      ev.type === 'buff' ||
      ev.type === 'debuff'
    ) {
      const casterX = ev.actor === 'left' ? this.leftPose.x : this.rightPose.x;
      const runeColor =
        ev.skillId && ev.fxColor
          ? ev.fxColor
          : ev.type === 'arcane_meteor'
          ? '#A855F7'
          : ev.type === 'mana_barrier'
          ? '#38BDF8'
          : ev.type === 'arrow_volley'
          ? '#22C55E'
          : ev.type === 'shadow_step'
          ? '#06B6D4'
          : ev.type === 'class_special'
          ? '#FACC15'
          : ev.type === 'fireball'
          ? ev.weaponId === 'sceptre_givre'
            ? '#38BDF8'
            : '#F97316'
          : ev.type === 'lightning' || ev.type === 'frost_nova'
          ? '#38BDF8'
          : ev.type === 'blade_rain'
          ? '#E2E8F0'
          : ev.type === 'quake'
          ? '#D97706'
          : ev.type === 'feint'
          ? '#06B6D4'
          : ev.type === 'aegis'
          ? '#FBBF24'
          : ev.type === 'potion'
          ? '#34D399'
          : ev.type === 'use_item'
          ? ev.consumableId === 'potion_soin'
            ? '#34D399'
            : ev.consumableId === 'elixir_furie'
            ? '#FB923C'
            : '#4ADE80'
          : '#FB923C';
      this.castRunes.push({
        x: casterX,
        radius: ev.type === 'class_special' || ev.type === 'arcane_meteor' ? 70 : 56,
        color: runeColor,
        t: 0,
        duration: 0.65,
      });
    }
    if (this.announceTimer <= 0) this.launchEvent(ev);
  }

  /** Prépare l'annonce d'un coup important (rien pour les coups ordinaires). */
  private beginAnnounce(ev: CombatEvent): void {
    this.announceTimer = 0;
    this.announcedP = 0;
    const a = ev.skillId && ev.fxLabel ? { text: ev.fxLabel, color: ev.fxColor ?? '#FACC15' } : ANNOUNCED[ev.type];
    if (!a || ev.actorIsPet) return;
    const brute = ev.actor === 'left' ? this.session.left.brute : this.session.right.brute;
    const cls = getBruteCombatClass(brute);
    let text = a.text;
    let color = a.color;
    if (ev.type === 'class_special') {
      text = cls.specialName;
      color = cls.auraColor;
    } else if (!ev.skillId && ev.type === 'fireball' && ev.weaponId === 'sceptre_givre') {
      text = 'Orbe de givre';
      color = '#38BDF8';
    }
    const dur = ev.type === 'heavy_attack' ? 0.34 : 0.5;
    this.announceTimer = dur;
    this.announceDur = dur;
    this.callout = { side: ev.actor, text, color, t: 0, dur: dur + 0.2 };
    const pose = ev.actor === 'left' ? this.leftPose : this.rightPose;
    pose.scaleX = 1.1;
    pose.scaleY = 0.9;
    pose.expression = 'fierce';
  }

  /** Pendant l'annonce : il prend la pose (sort) ou se ramasse en tremblant (corps à corps). */
  private updateAnnounce(simDt: number): void {
    const ev = this.activeEvent!;
    this.announceTimer -= simDt;
    const pose = ev.actor === 'left' ? this.leftPose : this.rightPose;
    const home = ev.actor === 'left' ? this.leftHomeX : this.rightHomeX;
    const u = Math.min(1, 1 - Math.max(0, this.announceTimer) / this.announceDur);
    pose.expression = 'fierce';
    pose.act = ev.type;
    if (MELEE_WINDUP.has(ev.type)) {
      pose.actP = 0;
      pose.x += (home - pose.x) * Math.min(1, simDt * 10) + Math.sin(this.elapsed * 70) * 0.9 * u;
      pose.scaleY = 1 - 0.07 * u;
      pose.scaleX = 1 + 0.06 * u;
      this.announcedP = 0;
    } else {
      this.announcedP = 0.1 * (1 - (1 - u) * (1 - u));
      pose.actP = this.announcedP;
    }
    if (this.announceTimer <= 0) {
      this.announceTimer = 0;
      this.launchEvent(ev);
    }
  }

  /** L'action part vraiment (après l'annonce s'il y en a une). */
  private launchEvent(ev: CombatEvent): void {
    this.eventTimer = this.announcedP * this.eventDuration;
    if (ev.type === 'lightning') {
      const target = ev.target === 'left' ? this.leftPose : this.rightPose;
      this.lightnings.push({ x: target.x, t: 0, duration: 0.75, strike: 0.4 });
    }
  }

  private updateActiveEvent(simDt: number): void {
    const ev = this.activeEvent!;
    this.eventTimer += simDt;
    const p = Math.min(1, this.eventTimer / this.eventDuration);

    const attackerPose = ev.actor === 'left' ? this.leftPose : this.rightPose;
    const defenderPose = ev.target === 'left' ? this.leftPose : this.rightPose;
    const attackerHome = ev.actor === 'left' ? this.leftHomeX : this.rightHomeX;
    const defenderHome = ev.target === 'left' ? this.leftHomeX : this.rightHomeX;
    const dir = ev.actor === 'left' ? 1 : -1;
    if (ev.type !== 'dot_tick' && ev.type !== 'pet_attack') {
      attackerPose.act = ev.type;
      attackerPose.actP = p;
      attackerPose.actVar = ev.comboIndex;
    }
    if ((ev.type === 'shield_charge' || ev.type === 'blood_whirl' || ev.type === 'shadow_step') && p > 0.15 && p < 0.75) {
      this.camTargetZoom = Math.max(this.camTargetZoom, this.portraitStage ? 1.22 : 1.06);
      this.camTargetX = (attackerPose.x + defenderPose.x) * 0.5;
    }

    if (ev.type === 'dot_tick') {
      if (!this.impactFired && p >= 0.35) {
        this.impactFired = true;
        defenderPose.hitFlash = 0.75;
        const isBurn = ev.statusApplied === 'burn';
        const isPoison = ev.statusApplied === 'poison';
        this.spawnBurst(
          defenderPose.x,
          this.groundY - 68,
          10,
          isBurn ? '#F97316' : isPoison ? '#4ADE80' : '#DC2626',
          isBurn ? 'ember' : 'spark'
        );
        this.addMinorText(
          defenderPose.x,
          this.groundY - 132,
          isBurn ? 'BRÛLURE' : isPoison ? 'POISON' : 'SAIGNEMENT',
          ev.damage,
          isBurn ? '#FB923C' : isPoison ? '#4ADE80' : '#F87171'
        );
        this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'use_item') {
      attackerPose.expression = 'victory';
      attackerPose.scaleX = 1 + Math.sin(p * Math.PI) * 0.12;
      attackerPose.scaleY = 1 - Math.sin(p * Math.PI) * 0.08;
      if (!this.impactFired && p >= 0.36) {
        this.impactFired = true;
        soundEngine.playRelicPickup();
        const isHeal = ev.consumableId === 'potion_soin';
        const isFurie = ev.consumableId === 'elixir_furie';
        const col = isHeal ? '#34D399' : isFurie ? '#FB923C' : '#4ADE80';
        const label = isHeal
          ? `+${ev.heal ?? 0} PV !`
          : isFurie
          ? '+50% FURIE !'
          : 'LAME EMPOISONNÉE !';
        this.spawnShockwave(attackerPose.x, 86, col);
        this.spawnBurst(attackerPose.x, this.groundY - 72, 18, col, isHeal ? 'heal' : 'star');
        this.addFloatingText(attackerPose.x, this.groundY - 142, label, col, 1.15);
        this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'guard' || ev.type === 'aegis') {
      attackerPose.expression = 'fierce';
      attackerPose.armSwing = -1.1;
      attackerPose.scaleX = 1.08;
      attackerPose.scaleY = 0.94;
      if (!this.impactFired && p >= 0.35) {
        this.impactFired = true;
        soundEngine.playShield();
        this.spawnShockwave(attackerPose.x, 75, '#FBBF24');
        this.spawnBurst(attackerPose.x, this.groundY - 65, 12, '#FDE047', 'spark');
        this.addFloatingText(
          attackerPose.x,
          this.groundY - 138,
          ev.type === 'aegis' ? 'ÉGIDE DE FER !' : 'GARDE +25 POSTURE',
          '#FBBF24',
          1.05
        );
        this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'feint') {
      attackerPose.expression = 'dodge';
      attackerPose.y = Math.sin(p * Math.PI) * 34;
      attackerPose.x = attackerHome - dir * Math.sin(p * Math.PI) * 42;
      attackerPose.bodyLean = -dir * 0.25 * Math.sin(p * Math.PI);
      if (Math.random() < 0.45) {
        this.afterimages.push({
          x: attackerPose.x,
          y: attackerPose.y,
          facing: attackerPose.facing,
          alpha: 0.45,
          color: '#06B6D4',
        });
      }
      if (!this.impactFired && p >= 0.35) {
        this.impactFired = true;
        soundEngine.playDodge();
        this.spawnShockwave(defenderPose.x, 80, '#06B6D4');
        this.spawnBurst(defenderPose.x, this.groundY - 82, 14, '#22D3EE', 'star');
        this.addFloatingText(defenderPose.x, this.groundY - 140, 'EXPOSÉ ! (CRIT)', '#22D3EE', 1.08);
        this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'relic_pickup') {
      attackerPose.expression = 'victory';
      const relicX = 500;
      if (p < 0.5) {
        const t = p / 0.5;
        attackerPose.x = attackerHome + (relicX - attackerHome) * this.easeOutCubic(t);
        attackerPose.y = Math.sin(t * Math.PI) * 32;
      } else {
        const t = (p - 0.5) / 0.5;
        attackerPose.x = relicX + (attackerHome - relicX) * t;
        attackerPose.y = Math.sin(t * Math.PI) * 20;
      }
      if (!this.impactFired && p >= 0.48) {
        this.impactFired = true;
        soundEngine.playRelicPickup();
        const rColor =
          ev.relicKind === 'vitality' ? '#34D399' : ev.relicKind === 'rage' ? '#FB923C' : '#FACC15';
        const rText =
          ev.relicKind === 'vitality'
            ? `+${ev.heal ?? 0} PV !`
            : ev.relicKind === 'rage'
            ? '+45% FURIE !'
            : 'LAME AFFÛTÉE !';
        this.spawnShockwave(relicX, 110, rColor);
        this.spawnBurst(relicX, this.groundY - 68, 22, rColor, 'star');
        this.addFloatingText(relicX, this.groundY - 145, rText, rColor, 1.25);
        this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'draw_weapon') {
      attackerPose.expression = 'fierce';
      attackerPose.armSwing = -1.6 + Math.sin(p * Math.PI) * -0.9;
      if (!this.impactFired && p >= 0.45) {
        this.impactFired = true;
        if (ev.actor === 'left') this.leftWeapon = ev.weaponId ?? null;
        else this.rightWeapon = ev.weaponId ?? null;
        const wName = ev.weaponId ? WEAPONS[ev.weaponId].name : 'Arme';
        this.addFloatingText(attackerPose.x, this.groundY - 135, wName, '#FACC15', 0.92);
        this.spawnBurst(attackerPose.x + dir * 24, this.groundY - 78, 8, '#FDE047', 'spark');
        this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'potion') {
      attackerPose.expression = 'victory';
      attackerPose.armSwing = -2.0;
      if (!this.impactFired && p >= 0.5) {
        this.impactFired = true;
        soundEngine.playHeal();
        this.spawnBurst(attackerPose.x, this.groundY - 65, 18, '#34D399', 'heal');
        this.addFloatingText(attackerPose.x, this.groundY - 135, `+${ev.heal ?? 0} PV`, '#34D399', 1.15);
        this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'buff') {
      const col = ev.fxColor ?? '#FACC15';
      const isPhase2 = Boolean(ev.fxLabel && ev.fxLabel.startsWith('PHASE 2'));
      attackerPose.expression = 'fierce';
      attackerPose.armSwing = isPhase2 ? -2.4 : -1.8;
      if (isPhase2) {
        attackerPose.y = Math.sin(p * Math.PI) * 34;
        attackerPose.scaleX = 1 + Math.sin(p * Math.PI) * 0.16;
        attackerPose.scaleY = 1 - Math.sin(p * Math.PI) * 0.1;
        this.camTargetX = attackerPose.x;
        this.camTargetZoom = this.portraitStage ? 1.1 : 1.18;
      } else {
        attackerPose.scaleX = 1 + Math.sin(p * Math.PI) * 0.1;
        attackerPose.scaleY = 1 - Math.sin(p * Math.PI) * 0.07;
      }
      if (!this.impactFired && p >= (isPhase2 ? 0.34 : 0.42)) {
        this.impactFired = true;
        if (isPhase2) {
          soundEngine.playQuake();
          this.addTrauma(0.72);
          this.phase2Bursts.push({ x: attackerPose.x, color: col, t: 0, duration: 0.72 });
          this.spawnShockwave(attackerPose.x, 185, col);
          this.spawnShockwave(attackerPose.x, 125, '#FFF8E8');
          this.speedLineColor = col;
          this.speedLineAlpha = 0.94;
          this.skyFlashColor =
            ev.fxTint === 'frost'
              ? '125, 211, 252'
              : ev.fxTint === 'poison'
              ? '74, 222, 128'
              : ev.fxTint === 'arcane'
              ? '192, 132, 252'
              : '251, 146, 60';
          this.skyFlashAlpha = 0.42;
          const decalKind = ev.fxTint === 'frost' ? 'frost' : ev.fxTint === 'blood' || ev.statusApplied === 'burn' ? 'scorch' : 'crack';
          this.groundDecals.push({ x: attackerPose.x, kind: decalKind, alpha: 0.88, scale: 1.25 });
          this.spawnBurst(attackerPose.x, this.groundY - 76, 32, col, 'star');
          this.spawnDust(attackerPose.x, 12);
          this.addFloatingText(attackerPose.x, this.groundY - 165, ev.fxLabel ?? 'PHASE 2 !', col, 1.38);
          if (ev.heal) this.addFloatingText(attackerPose.x, this.groundY - 125, `+${ev.heal} PV`, '#34D399', 1.1);
        } else {
          if (ev.heal) soundEngine.playHeal();
          else soundEngine.playRelicPickup();
          this.spawnShockwave(attackerPose.x, 90, col);
          this.spawnBurst(attackerPose.x, this.groundY - 70, 16, col, ev.heal ? 'heal' : 'star');
          if (ev.heal) this.addFloatingText(attackerPose.x, this.groundY - 150, `+${ev.heal} PV`, '#34D399', 1.05);
        }
        this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'debuff') {
      // Affaiblissement : il lance le sceau, l'onde frappe l'adversaire.
      const col = ev.fxColor ?? '#A5B4FC';
      attackerPose.expression = 'fierce';
      attackerPose.armSwing = -2.2 + p * 1.6;
      if (!this.impactFired && p >= 0.45) {
        soundEngine.playLightning();
        this.spawnShockwave(defenderPose.x, 105, col);
        this.spawnBurst(defenderPose.x, this.groundY - 84, 14, col, 'star');
        if ((ev.damage ?? 0) > 0) {
          this.fireImpact(ev, defenderPose, dir);
        } else {
          this.impactFired = true;
          if (ev.isResisted) this.addFloatingText(defenderPose.x, this.groundY - 150, 'RÉSISTE !', '#E2E8F0', 1);
          this.syncHudFromEvent(ev);
        }
        if (!ev.isResisted) {
          const word =
            ev.statusApplied === 'silence' ? 'SILENCE !' : ev.statusApplied === 'mark' ? 'MARQUÉ !' : ev.isDisarm ? 'DÉSARMÉ !' : '';
          if (word) this.addFloatingText(defenderPose.x, this.groundY - 172, word, col, 1);
        }
      }
    } else if (ev.type === 'roar') {
      attackerPose.expression = 'fierce';
      attackerPose.bodyLean = -0.22;
      attackerPose.scaleX = 1.14;
      attackerPose.scaleY = 0.9;
      if (!this.impactFired && p >= 0.4) {
        this.impactFired = true;
        soundEngine.playFurie();
        this.addTrauma(0.45);
        this.spawnShockwave(attackerPose.x, 115, '#FB923C');
        this.spawnBurst(attackerPose.x + dir * 20, this.groundY - 88, 16, '#FB923C', 'star');
        this.addFloatingText(attackerPose.x, this.groundY - 140, 'CRI DE GUERRE !', '#FB923C', 1.15);
        this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'net') {
      attackerPose.expression = 'fierce';
      attackerPose.armSwing = -1.9 + p * 2.2;
      if (!this.impactFired && p >= 0.5) {
        this.impactFired = true;
        soundEngine.playWhoosh(true);
        defenderPose.hitFlash = 0.7;
        if (!ev.isResisted) this.addFloatingText(defenderPose.x, this.groundY - 135, 'PIÉGÉ !', '#38BDF8', 1.1);
        this.spawnBurst(defenderPose.x, this.groundY - 70, 12, '#C9A875', 'dust');
        if ((ev.damage ?? 0) > 0) this.fireImpact(ev, defenderPose, dir);
        else this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'lightning') {
      attackerPose.expression = 'fierce';
      attackerPose.armSwing = -2.4;
      attackerPose.y = Math.sin(p * Math.PI) * 16;
      if (!this.impactFired && p >= 0.36) {
        soundEngine.playLightning();
        this.skyFlashColor = '186, 230, 253';
        this.skyFlashAlpha = 0.55;
        this.spawnShockwave(defenderPose.x, 120, '#38BDF8');
        this.groundDecals.push({ x: defenderPose.x, kind: 'scorch', alpha: 0.72, scale: 1 });
        this.fireImpact(ev, defenderPose, dir);
      }
    } else if (ev.type === 'frost_nova') {
      attackerPose.expression = 'fierce';
      attackerPose.armSwing = -2.2 + p * 1.4;
      attackerPose.y = Math.sin(p * Math.PI) * 20;
      if (!this.impactFired && p >= 0.34) {
        soundEngine.playFrost();
        this.skyFlashColor = '186, 230, 253';
        this.skyFlashAlpha = 0.42;
        this.frostNovas.push({ x: defenderPose.x, t: 0, duration: 0.62 });
        this.spawnShockwave(defenderPose.x, 130, '#38BDF8');
        this.spawnBurst(defenderPose.x, this.groundY - 56, 26, '#BAE6FD', 'star');
        this.groundDecals.push({ x: defenderPose.x, kind: 'frost', alpha: 0.8, scale: 1.1 });
        this.fireImpact(ev, defenderPose, dir);
      }
    } else if (ev.type === 'blade_rain') {
      attackerPose.expression = 'fierce';
      attackerPose.armSwing = -2.3;
      attackerPose.y = Math.sin(p * Math.PI) * 18;
      if (!this.impactFired && p >= 0.2 && this.fallingBlades.length === 0) {
        soundEngine.playWhoosh(true);
        for (let b = 0; b < 7; b++) {
          this.fallingBlades.push({
            x: defenderPose.x + (b - 3) * 22 + (Math.random() - 0.5) * 10,
            y: this.groundY - 360 - b * 36,
            vy: 1220 + Math.random() * 160,
            rot: (Math.random() - 0.5) * 0.25,
            life: 0.55,
          });
        }
      }
      if (!this.impactFired && p >= 0.44) {
        for (let s = 0; s < 2; s++) {
          this.slashes.push({
            x: defenderPose.x + (s === 0 ? -18 : 18),
            y: this.groundY - 72 + s * 14,
            facing: (s === 0 ? 1 : -1) as 1 | -1,
            radius: 74,
            color: '#E2E8F0',
            isCrit: true,
            t: 0,
            duration: 0.24,
          });
        }
        this.spawnShockwave(defenderPose.x, 115, '#E2E8F0');
        this.fireImpact(ev, defenderPose, dir);
      }
    } else if (ev.type === 'quake') {
      attackerPose.expression = 'fierce';
      if (p < 0.38) {
        const t = p / 0.38;
        attackerPose.y = Math.sin(t * Math.PI * 0.5) * 92;
        attackerPose.armSwing = -2.6 * t;
        attackerPose.bodyLean = -0.2 * t;
      } else if (p < 0.52) {
        const t = (p - 0.38) / 0.14;
        attackerPose.y = 92 * (1 - t);
        attackerPose.armSwing = -2.6 + t * 3.8;
        attackerPose.bodyLean = 0.45 * t;
      } else {
        attackerPose.y = 0;
        attackerPose.armSwing = 1.2 * (1 - (p - 0.52) / 0.48);
        attackerPose.bodyLean = 0.45 * (1 - (p - 0.52) / 0.48);
      }
      if (!this.impactFired && p >= 0.5) {
        soundEngine.playQuake();
        this.speedLineColor = '#F59E0B';
        this.speedLineAlpha = 0.85;
        attackerPose.scaleX = 1.24;
        attackerPose.scaleY = 0.78;
        this.spawnShockwave(attackerPose.x, 155, '#D97706');
        this.spawnShockwave(defenderPose.x, 130, '#F59E0B');
        this.groundDecals.push({ x: attackerPose.x + dir * 24, kind: 'crack', alpha: 0.85, scale: 1.25 });
        this.groundDecals.push({ x: defenderPose.x, kind: 'crack', alpha: 0.78, scale: 1.05 });
        this.spawnDust(attackerPose.x, 12);
        this.spawnDust(defenderPose.x, 10);
        this.fireImpact(ev, defenderPose, dir);
      }
    } else if (ev.type === 'mana_barrier') {
      attackerPose.expression = 'victory';
      attackerPose.armSwing = -2.2;
      attackerPose.y = Math.sin(p * Math.PI) * 26;
      if (!this.impactFired && p >= 0.36) {
        this.impactFired = true;
        soundEngine.playShield();
        this.skyFlashColor = '125, 211, 252';
        this.skyFlashAlpha = 0.25;
        this.spawnShockwave(attackerPose.x, 115, '#38BDF8');
        this.spawnBurst(attackerPose.x, this.groundY - 70, 22, '#7DD3FC', 'star');
        this.addFloatingText(attackerPose.x, this.groundY - 148, 'BARRIÈRE DE MANA !', '#7DD3FC', 1.2);
        this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'shield_charge') {
      attackerPose.expression = 'fierce';
      const strikeX = defenderHome - dir * 56;
      if (p < 0.42) {
        const t = p / 0.42;
        attackerPose.x = attackerHome + (strikeX - attackerHome) * this.easeOutCubic(t);
        attackerPose.bodyLean = 0.38;
        attackerPose.armSwing = -1.2;
        if (Math.random() < 0.55) {
          this.afterimages.push({
            x: attackerPose.x,
            y: 0,
            facing: attackerPose.facing,
            alpha: 0.48,
            color: '#F59E0B',
          });
        }
      } else if (p < 0.62) {
        attackerPose.x = strikeX;
        attackerPose.bodyLean = 0.46;
        if (!this.impactFired) {
          soundEngine.playShield();
          this.speedLineColor = '#FACC15';
          this.speedLineAlpha = 0.78;
          this.shieldWaves.push({
            x: strikeX + dir * 24,
            y: this.groundY - 68,
            facing: dir as 1 | -1,
            t: 0,
            duration: 0.36,
          });
          this.spawnShockwave(defenderPose.x, 135, '#FACC15');
          this.groundDecals.push({ x: defenderPose.x, kind: 'crack', alpha: 0.8, scale: 1.05 });
          this.fireImpact(ev, defenderPose, dir);
        }
      } else {
        const t = (p - 0.62) / 0.38;
        attackerPose.x = strikeX + (attackerHome - strikeX) * t;
        attackerPose.bodyLean = 0.4 * (1 - t);
      }
    } else if (ev.type === 'blood_whirl') {
      attackerPose.expression = 'fierce';
      const strikeX = defenderHome - dir * 48;
      if (this.parryEligibleEvent && !this.impactFired && this.announceTimer <= 0 && this.parryLockoutTimer <= 0) {
        const winStart = 0.14;
        const winEnd = 0.425;
        const inWindow = p >= winStart && p < winEnd;
        const nextProgress = inWindow ? Math.max(0, Math.min(1, 1 - (p - winStart) / (winEnd - winStart))) : 0;
        if (inWindow !== this.parryWindowOpen || Math.abs(nextProgress - this.parryWindowProgress) > 0.04) {
          this.parryWindowOpen = inWindow;
          this.parryWindowProgress = nextProgress;
          this.emitHud();
        }
      }

      if (p < 0.36) {
        const t = p / 0.36;
        attackerPose.x = attackerHome + (strikeX - attackerHome) * this.easeOutCubic(t);
        attackerPose.y = Math.sin(t * Math.PI) * 56;
        attackerPose.armSwing = -2.4 + t * 4.2;
        if (Math.random() < 0.6) {
          this.afterimages.push({
            x: attackerPose.x,
            y: attackerPose.y,
            facing: attackerPose.facing,
            alpha: 0.52,
            color: '#DC2626',
          });
        }
      } else if (p < 0.66) {
        attackerPose.x = strikeX;
        attackerPose.y = 12;
        attackerPose.armSwing = Math.sin(p * 42) * 2.2;
        if (!this.impactFired) {
          this.whirlwinds.push({ x: defenderPose.x, t: 0, duration: 0.44 });
          this.speedLineColor = '#EF4444';
          this.speedLineAlpha = 0.82;
          this.spawnShockwave(defenderPose.x, 140, '#DC2626');
          this.spawnBurst(defenderPose.x, this.groundY - 68, 26, '#EF4444', 'spark');
          this.fireImpact(ev, defenderPose, dir);
        }
      } else {
        const t = (p - 0.66) / 0.34;
        attackerPose.x = strikeX + (attackerHome - strikeX) * t;
        attackerPose.y = Math.sin(t * Math.PI) * 22;
      }
    } else if (ev.type === 'arrow_volley') {
      attackerPose.expression = 'fierce';
      if (p < 0.42) {
        const t = p / 0.42;
        // Acrobatic backflip leap firing 3 emerald arrows!
        attackerPose.y = Math.sin(t * Math.PI) * 86;
        attackerPose.x = attackerHome - dir * Math.sin(t * Math.PI) * 34;
        attackerPose.armSwing = -1.9;
        if (t >= 0.25 && this.flyingObjects.filter((f) => f.kind === 'arrow').length < 3) {
          soundEngine.playArrow();
          for (let a = 0; a < 3; a++) {
            this.flyingObjects.push({
              kind: 'arrow',
              facing: dir as 1 | -1,
              x: attackerPose.x + dir * (22 + a * 18),
              y: this.groundY - 102 + a * 16,
              vx: dir * (1320 + a * 90),
              vy: 42 - a * 18,
              rot: 0,
              vrot: 0,
              life: 0.34,
              isProjectile: true,
              bounces: 0,
            });
          }
        }
      } else {
        attackerPose.y = 0;
        attackerPose.x = attackerHome;
        if (!this.impactFired && p >= 0.56) {
          this.speedLineColor = '#22C55E';
          this.speedLineAlpha = 0.65;
          this.spawnShockwave(defenderPose.x, 120, '#22C55E');
          this.spawnBurst(defenderPose.x, this.groundY - 76, 22, '#4ADE80', 'star');
          this.fireImpact(ev, defenderPose, dir);
        }
      }
    } else if (ev.type === 'arcane_meteor') {
      attackerPose.expression = 'fierce';
      attackerPose.armSwing = -2.5;
      attackerPose.y = Math.sin(p * Math.PI) * 36;
      if (p >= 0.14 && this.meteors.length === 0 && !this.impactFired) {
        soundEngine.playFireball();
        this.meteors.push({
          x: defenderPose.x - dir * 200,
          y: this.groundY - 430,
          vx: dir * 610,
          vy: 1120,
          radius: 30,
          life: 0.42,
        });
      }
      if (!this.impactFired && p >= 0.5) {
        soundEngine.playQuake();
        this.skyFlashColor = '192, 132, 252';
        this.skyFlashAlpha = 0.58;
        this.speedLineColor = '#A855F7';
        this.speedLineAlpha = 0.92;
        this.spawnShockwave(defenderPose.x, 165, '#A855F7');
        this.spawnShockwave(defenderPose.x, 120, '#FACC15');
        this.spawnBurst(defenderPose.x, this.groundY - 68, 34, '#C084FC', 'star');
        this.groundDecals.push({ x: defenderPose.x, kind: 'scorch', alpha: 0.9, scale: 1.3 });
        this.fireImpact(ev, defenderPose, dir);
      }
    } else if (ev.type === 'shadow_step') {
      attackerPose.expression = 'fierce';
      const behindX = Math.max(120, Math.min(880, defenderHome + dir * 74));
      if (p < 0.35) {
        // Vanish in cyan smoke + spawn 4 phantom trail ghosts
        const t = p / 0.35;
        attackerPose.x = attackerHome + (behindX - attackerHome) * t;
        attackerPose.y = Math.sin(t * Math.PI) * 34;
        attackerPose.scaleX = 0.72;
        if (Math.random() < 0.75) {
          this.afterimages.push({
            x: attackerPose.x,
            y: attackerPose.y,
            facing: attackerPose.facing,
            alpha: 0.62,
            color: '#06B6D4',
          });
        }
      } else if (p < 0.66) {
        attackerPose.x = behindX;
        attackerPose.facing = (-dir) as 1 | -1;
        attackerPose.armSwing = -2.2 + ((p - 0.35) / 0.31) * 3.4;
        if (!this.impactFired && p >= 0.44) {
          this.speedLineColor = '#22D3EE';
          this.speedLineAlpha = 0.85;
          this.slashes.push({
            x: defenderPose.x,
            y: this.groundY - 76,
            facing: 1,
            radius: 96,
            color: '#22D3EE',
            isCrit: true,
            style: 'x_cross',
            t: 0,
            duration: 0.3,
          });
          this.slashes.push({
            x: defenderPose.x,
            y: this.groundY - 68,
            facing: -1,
            radius: 96,
            color: '#A855F7',
            isCrit: true,
            style: 'x_cross',
            t: 0,
            duration: 0.3,
          });
          this.spawnShockwave(defenderPose.x, 125, '#06B6D4');
          this.fireImpact(ev, defenderPose, dir);
        }
      } else {
        const t = (p - 0.66) / 0.34;
        attackerPose.facing = dir as 1 | -1;
        attackerPose.x = behindX + (attackerHome - behindX) * t;
        attackerPose.y = Math.sin(t * Math.PI) * 28;
      }
    } else if (ev.type === 'class_special') {
      const cls = getBruteCombatClass(
        ev.actor === 'left' ? this.session.left.brute : this.session.right.brute
      ).id;
      attackerPose.expression = 'fierce';
      const strikeX = defenderHome - dir * 58;
      if (cls === 'arcaniste') {
        attackerPose.y = Math.sin(p * Math.PI) * 48;
        attackerPose.armSwing = -2.6;
        if (p >= 0.14 && this.meteors.length === 0 && !this.impactFired) {
          this.meteors.push({
            x: defenderPose.x - dir * 180,
            y: this.groundY - 430,
            vx: dir * 560,
            vy: 1100,
            radius: 34,
            life: 0.42,
          });
        }
        if (!this.impactFired && p >= 0.48) {
          soundEngine.playLightning();
          this.skyFlashColor = '192, 132, 252';
          this.skyFlashAlpha = 0.64;
          this.speedLineColor = '#C084FC';
          this.speedLineAlpha = 0.96;
          this.lightnings.push({ x: defenderPose.x, t: 0, duration: 0.5 });
          this.spawnShockwave(defenderPose.x, 180, '#A855F7');
          this.groundDecals.push({ x: defenderPose.x, kind: 'scorch', alpha: 0.92, scale: 1.35 });
          this.fireImpact(ev, defenderPose, dir);
        }
      } else if (cls === 'archer') {
        attackerPose.y = Math.sin(Math.min(1, p * 2.2) * Math.PI) * 95;
        attackerPose.armSwing = -2.0;
        if (p >= 0.18 && this.flyingObjects.filter((f) => f.kind === 'arrow').length < 4 && !this.impactFired) {
          soundEngine.playArrow();
          for (let i = 0; i < 4; i++) {
            this.flyingObjects.push({
              kind: 'arrow',
              tint: '#22C55E',
              facing: dir as 1 | -1,
              x: attackerPose.x + dir * (16 + i * 20),
              y: this.groundY - 110 + i * 14,
              vx: dir * (1450 + i * 80),
              vy: 30 - i * 12,
              rot: 0,
              vrot: 0,
              life: 0.34,
              isProjectile: true,
              bounces: 0,
            });
          }
        }
        if (!this.impactFired && p >= 0.5) {
          this.skyFlashColor = '74, 222, 128';
          this.skyFlashAlpha = 0.38;
          this.speedLineColor = '#22C55E';
          this.speedLineAlpha = 0.92;
          this.spawnShockwave(defenderPose.x, 160, '#22C55E');
          this.spawnBurst(defenderPose.x, this.groundY - 76, 32, '#4ADE80', 'star');
          this.fireImpact(ev, defenderPose, dir);
        }
      } else if (cls === 'assassin') {
        // Assassin : téléportation éclair derrière la cible + triple lacération en X cyan/violet !
        const behindX = Math.max(120, Math.min(880, defenderHome + dir * 78));
        if (p < 0.34) {
          const t = p / 0.34;
          attackerPose.x = attackerHome + (behindX - attackerHome) * this.easeOutCubic(t);
          attackerPose.y = Math.sin(t * Math.PI) * 44;
          attackerPose.scaleX = 0.72;
          if (Math.random() < 0.85) {
            this.afterimages.push({
              x: attackerPose.x,
              y: attackerPose.y,
              facing: attackerPose.facing,
              alpha: 0.68,
              color: Math.random() < 0.5 ? '#22D3EE' : '#A855F7',
            });
          }
        } else if (p < 0.68) {
          attackerPose.x = behindX;
          attackerPose.facing = (-dir) as 1 | -1;
          attackerPose.y = 0;
          attackerPose.armSwing = 1.3;
          if (!this.impactFired) {
            this.skyFlashColor = '34, 211, 238';
            this.skyFlashAlpha = 0.36;
            this.speedLineColor = '#22D3EE';
            this.speedLineAlpha = 0.96;
            this.slashes.push({ x: defenderPose.x, y: this.groundY - 82, facing: 1, radius: 112, color: '#22D3EE', isCrit: true, style: 'x_cross', t: 0, duration: 0.34 });
            this.slashes.push({ x: defenderPose.x, y: this.groundY - 62, facing: -1, radius: 108, color: '#C084FC', isCrit: true, style: 'x_cross', t: 0, duration: 0.32 });
            this.slashes.push({ x: defenderPose.x, y: this.groundY - 72, facing: 1, radius: 98, color: '#FAF1E2', isCrit: true, style: 'sweep', t: 0, duration: 0.26 });
            this.spawnShockwave(defenderPose.x, 170, '#06B6D4');
            this.spawnBurst(defenderPose.x, this.groundY - 74, 30, '#22D3EE', 'spark');
            this.fireImpact(ev, defenderPose, dir);
          }
        } else {
          const t = (p - 0.68) / 0.32;
          attackerPose.facing = dir as 1 | -1;
          attackerPose.x = behindX + (attackerHome - behindX) * t;
          attackerPose.y = Math.sin(t * Math.PI) * 28;
        }
      } else {
        // Gladiateur / Berserker heroic signature dash-finisher
        const col = cls === 'gladiateur' ? '#F59E0B' : '#EF4444';
        if (p < 0.38) {
          const t = p / 0.38;
          attackerPose.x = attackerHome + (strikeX - attackerHome) * this.easeOutCubic(t);
          attackerPose.y = Math.sin(t * Math.PI) * (cls === 'berserker' ? 98 : 48);
          attackerPose.armSwing = -2.5 * t;
          if (Math.random() < 0.72) {
            this.afterimages.push({
              x: attackerPose.x,
              y: attackerPose.y,
              facing: attackerPose.facing,
              alpha: 0.65,
              color: col,
            });
          }
        } else if (p < 0.66) {
          attackerPose.x = strikeX;
          attackerPose.y = 0;
          attackerPose.armSwing = 1.2;
          if (!this.impactFired) {
            this.speedLineColor = col;
            this.speedLineAlpha = 0.96;
            if (cls === 'gladiateur') {
              this.skyFlashColor = '250, 204, 21';
              this.skyFlashAlpha = 0.34;
              this.shieldWaves.push({ x: strikeX + dir * 26, y: this.groundY - 70, facing: dir as 1 | -1, t: 0, duration: 0.44 });
              this.groundDecals.push({ x: defenderPose.x, kind: 'crack', alpha: 0.85, scale: 1.15 });
              this.spawnBurst(defenderPose.x, this.groundY - 72, 26, '#FACC15', 'star');
            } else {
              this.skyFlashColor = '239, 68, 68';
              this.skyFlashAlpha = 0.38;
              this.whirlwinds.push({ x: defenderPose.x, t: 0, duration: 0.48 });
              this.slashes.push({ x: defenderPose.x, y: this.groundY - 74, facing: dir as 1 | -1, radius: 112, color: '#EF4444', isCrit: true, style: 'blunt_slam', t: 0, duration: 0.32 });
              this.groundDecals.push({ x: defenderPose.x, kind: 'crack', alpha: 0.92, scale: 1.35 });
              this.spawnBurst(defenderPose.x, this.groundY - 72, 32, '#EF4444', 'ember');
            }
            this.spawnShockwave(defenderPose.x, 175, col);
            this.fireImpact(ev, defenderPose, dir);
          }
        } else {
          const t = (p - 0.66) / 0.34;
          attackerPose.x = strikeX + (attackerHome - strikeX) * t;
          attackerPose.y = Math.sin(t * Math.PI) * 24;
        }
      }
    } else if (ev.type === 'fireball' || ev.type === 'arrow' || ev.type === 'throw') {
      attackerPose.expression = 'fierce';
      const wProf = this.resolveWeaponProfile(ev.weaponId, ev);
      const isFrostOrb = ev.type === 'fireball' && (wProf.element === 'frost' || ev.weaponId === 'sceptre_givre');
      const isArcaneBolt =
        ev.type === 'fireball' &&
        !isFrostOrb &&
        (ev.fxTint === 'arcane' ||
          ev.fxTint === 'poison' ||
          ev.fxTint === 'blood' ||
          (wProf.isArcane && wProf.element !== 'fire'));
      const boltColor =
        ev.fxTint === 'poison'
          ? '#84CC16'
          : ev.fxTint === 'blood'
          ? '#EF4444'
          : wProf.accentColor;
      const thrown = ev.fxProjectile ?? ev.weaponId ?? 'shurikens';
      const isChakram = ev.type === 'throw' && thrown === 'chakram_solaire';
      const isShuriken = ev.type === 'throw' && (thrown === 'shurikens' || WEAPONS[thrown]?.visualKey === 'shurikens');
      const arrowTint =
        wProf.element === 'frost'
          ? '#38BDF8'
          : wProf.element === 'poison'
          ? '#84CC16'
          : wProf.element === 'bleed'
          ? '#F43F5E'
          : wProf.element === 'fire'
          ? '#F97316'
          : ev.isCrit
          ? '#FACC15'
          : '#22C55E';

      if (p < 0.32) {
        attackerPose.armSwing = -2.1 * (p / 0.32);
      } else {
        attackerPose.armSwing = -2.1 + ((p - 0.32) / 0.68) * 2.4;
        if (!this.impactFired && p >= 0.34 && p < 0.42 && this.flyingObjects.every((f) => !f.isProjectile) && this.cannonBlasts.length === 0) {
          if (ev.type === 'fireball') {
            if (isFrostOrb) soundEngine.playFrost();
            else soundEngine.playFireball();
            this.flyingObjects.push({
              kind: isFrostOrb ? 'frost_orb' : isArcaneBolt ? 'arcane_bolt' : 'fireball',
              tint: boltColor,
              facing: dir as 1 | -1,
              ...this.castFrom(attackerPose, dir, 0.36),
              vx: dir * (isArcaneBolt ? 1160 : 1050),
              rot: 0,
              vrot: 0,
              life: 0.36,
              isProjectile: true,
              bounces: 0,
            });
          } else if (ev.type === 'arrow') {
            if (wProf.isCannon) {
              soundEngine.playQuake();
              const muzzle = this.castFrom(attackerPose, dir, 0.3, this.groundY - 82);
              this.cannonBlasts.push({
                x: muzzle.x,
                y: muzzle.y,
                facing: dir as 1 | -1,
                t: 0,
                duration: 0.36,
              });
              attackerPose.x -= dir * 24;
              attackerPose.bodyLean = -0.28;
              this.addTrauma(0.32, -dir);
              this.spawnDust(attackerPose.x, 5);
            } else {
              soundEngine.playArrow();
              attackerPose.y = 14;
              this.flyingObjects.push({
                kind: 'arrow',
                tint: arrowTint,
                facing: dir as 1 | -1,
                ...this.castFrom(attackerPose, dir, 0.3, this.groundY - 80),
                vx: dir * 1380,
                rot: 0,
                vrot: 0,
                life: 0.3,
                isProjectile: true,
                bounces: 0,
              });
            }
          } else {
            soundEngine.playWhoosh(isChakram);
            const origin = this.castFrom(attackerPose, dir, isChakram ? 0.56 : 0.35);
            this.flyingObjects.push({
              kind: isChakram ? 'chakram' : 'weapon',
              weaponId: thrown,
              facing: dir as 1 | -1,
              ...origin,
              vx: dir * (isChakram ? 1140 : 1060),
              rot: 0,
              vrot: dir * 32,
              life: isChakram ? 0.56 : 0.35,
              maxLife: isChakram ? 0.56 : 0.35,
              isProjectile: true,
              bounces: 0,
            });
            if (isShuriken) {
              // Rafale de 2 étoiles décalées pour le feeling ninja !
              this.flyingObjects.push({
                kind: 'weapon',
                weaponId: thrown,
                facing: dir as 1 | -1,
                x: origin.x - dir * 22,
                y: origin.y - 16,
                vx: dir * 1140,
                vy: origin.vy + 45,
                rot: 0.7,
                vrot: dir * 38,
                life: 0.34,
                maxLife: 0.34,
                isProjectile: true,
                bounces: 0,
              });
            }
          }
        }
        if (!this.impactFired && p >= 0.64) {
          if (ev.type === 'fireball') {
            this.starbursts.push({
              x: defenderPose.x,
              y: this.groundY - 80,
              maxRadius: isFrostOrb ? 54 : isArcaneBolt ? 52 : 48,
              color: isFrostOrb ? '#7FE6FF' : isArcaneBolt ? boltColor : '#F97316',
              t: 0,
              duration: 0.48,
              boom: !isFrostOrb && !isArcaneBolt,
            });
            this.spawnShockwave(defenderPose.x, 118, isFrostOrb ? '#38BDF8' : isArcaneBolt ? boltColor : '#F97316');
            this.spawnBurst(
              defenderPose.x,
              this.groundY - 74,
              24,
              isFrostOrb ? '#BAE6FD' : isArcaneBolt ? boltColor : '#F97316',
              isFrostOrb || isArcaneBolt ? 'star' : 'ember'
            );
            this.groundDecals.push({
              x: defenderPose.x,
              kind: isFrostOrb ? 'frost' : 'scorch',
              alpha: 0.72,
              scale: 0.95,
            });
          } else if (ev.type === 'arrow' && wProf.isCannon) {
            this.starbursts.push({ x: defenderPose.x, y: this.groundY - 78, maxRadius: 56, color: '#F97316', t: 0, duration: 0.42, boom: true });
            this.spawnShockwave(defenderPose.x, 125, '#F97316');
            this.spawnBurst(defenderPose.x, this.groundY - 76, 22, '#FACC15', 'ember');
            this.groundDecals.push({ x: defenderPose.x, kind: 'scorch', alpha: 0.76, scale: 1.0 });
          } else if (ev.type === 'arrow') {
            this.spawnBurst(defenderPose.x, this.groundY - 78, 12, arrowTint, 'spark');
          } else if (isChakram) {
            this.spawnBurst(defenderPose.x, this.groundY - 76, 18, '#FACC15', 'star');
          } else if (isShuriken) {
            this.slashes.push({ x: defenderPose.x, y: this.groundY - 76, facing: dir as 1 | -1, radius: 56, color: '#60A5FA', isCrit: ev.isCrit, style: 'x_cross', t: 0, duration: 0.22 });
          }
          if (ev.fxTint && ev.type !== 'fireball') {
            const tint = { frost: '#BAE6FD', blood: '#DC2626', poison: '#84CC16', arcane: '#C084FC' }[ev.fxTint];
            this.spawnBurst(defenderPose.x, this.groundY - 76, 14, tint, ev.fxTint === 'frost' ? 'star' : 'spark');
          }
          this.fireImpact(ev, defenderPose, dir);
        }
      }
    } else if (ev.type === 'pet_attack') {
      const petPose = ev.actor === 'left' ? this.leftPetPose : this.rightPetPose;
      const petHome = this.petHomeX(ev.actor);
      const strikeX = defenderPose.x - dir * 55;
      petPose.runCycle += simDt * 24;
      if (p > 0.25 && p < 0.72) {
        this.camTargetX = (petPose.x + defenderPose.x) * 0.5;
        this.camTargetZoom = this.portraitStage ? 1.2 : 1.08;
      }
      if (p < 0.45) {
        const t = p / 0.45;
        petPose.x = petHome + (strikeX - petHome) * t;
        petPose.y = Math.sin(t * Math.PI) * 68;
        petPose.biteOpen = t;
      } else if (p < 0.65) {
        // Morsure : il s'accroche et secoue la tête.
        petPose.x = strikeX + Math.sin(this.eventTimer * 70) * 6;
        petPose.y = 14 + Math.abs(Math.sin(this.eventTimer * 35)) * 4;
        petPose.biteOpen = 0.2;
        petPose.scaleX = 1.12;
        petPose.scaleY = 0.9;
        if (!this.impactFired) {
          this.spawnDust(strikeX, 4);
          this.fireImpact(ev, defenderPose, dir);
        }
      } else {
        const t = (p - 0.65) / 0.35;
        petPose.x = strikeX + (petHome - strikeX) * t;
        petPose.y = Math.sin(t * Math.PI) * 30;
        petPose.biteOpen = 0;
      }
    } else if (ev.type === 'ko') {
      const loserPose = defenderPose;
      const winnerPose = attackerPose;
      winnerPose.expression = 'victory';
      winnerPose.y = Math.sin(p * Math.PI * 2) * 26 * (1 - p * 0.4);
      winnerPose.armSwing = -2.4;

      loserPose.expression = 'ko';
      loserPose.koAngle = Math.min(Math.PI / 2, p * Math.PI * 0.65);
      loserPose.x += dir * simDt * 180 * Math.max(0, 1 - p * 1.4);
      // Il glisse, mais sans sortir du cadre : jamais plus de 90 unités au-delà de sa place.
      loserPose.x =
        dir > 0 ? Math.min(loserPose.x, this.rightHomeX + 90) : Math.max(loserPose.x, this.leftHomeX - 90);
      loserPose.y = Math.max(0, Math.sin(Math.min(1, p * 1.4) * Math.PI) * 75);

      if (!this.impactFired && p >= 0.1) {
        this.impactFired = true;
        this.koLandingBurstFired = false;
        this.slowMoTimer = Math.max(this.slowMoTimer, 1.1);
        this.addTrauma(0.85);
        // Sur téléphone, on garde les deux combattants dans le cadre.
        this.camTargetZoom = this.portraitStage ? 0.92 : 1.24;
        this.camTargetX = (winnerPose.x + loserPose.x) * 0.5;
        this.spawnShockwave(loserPose.x, 165, '#EF4444');
        this.addFloatingText(loserPose.x, this.groundY - 148, 'K.O. FINAL !', '#EF4444', 1.72);
        this.spawnBurst(winnerPose.x, this.groundY - 110, 34, '#FACC15', 'confetti');
        this.syncHudFromEvent(ev);
        if (ev.actor === 'left') soundEngine.playVictory();
        else soundEngine.playDefeat();
      }
      if (this.impactFired) {
        this.camTargetX = (winnerPose.x + loserPose.x) * 0.5;
        if (p >= 0.65) this.camTargetZoom = this.portraitStage ? 0.86 : 1.08;
      }
      if (!this.koLandingBurstFired && p >= 0.65) {
        this.koLandingBurstFired = true;
        this.spawnDust(loserPose.x, 12);
        this.spawnShockwave(loserPose.x, 125, '#F59E0B');
        this.groundDecals.push({ x: loserPose.x, kind: 'crack', alpha: 0.78, scale: 1.18 });
        this.addTrauma(0.45);
      }
    } else {
      // Melee attack, Heavy Guard-Break, Furie, or Execution finisher
      const isExec = ev.type === 'execution';
      const isFurie = ev.type === 'furie' || isExec;
      const isHeavy = ev.type === 'heavy_attack';
      const targetPosX = ev.targetIsPet
        ? ev.target === 'left'
          ? this.leftPetPose.x
          : this.rightPetPose.x
        : defenderHome;
      const weaponReach = ev.weaponId ? WEAPONS[ev.weaponId].reach : 1;
      const stopDist = 66 + (weaponReach - 1) * 34;
      const strikeX = targetPosX - dir * stopDist;

      attackerPose.expression = 'fierce';
      if (p > 0.18 && p < 0.7 && !ev.targetIsPet) {
        // On se rapproche pendant l'échange (surtout sur téléphone), on recule entre deux.
        this.camTargetZoom = Math.max(this.camTargetZoom, this.portraitStage ? 1.22 : 1.06);
        this.camTargetX = (attackerPose.x + defenderPose.x) * 0.5;
      }

      const wProf = this.resolveWeaponProfile(ev.weaponId, ev);
      const actorCls = getBruteCombatClass(
        ev.actor === 'left' ? this.session.left.brute : this.session.right.brute
      ).id;
      const isPolearm = wProf.isPolearm;
      const isHeavyBlunt = wProf.isBlunt || wProf.slashStyle === 'overhead';
      const isTwinBlade = wProf.isTwin;

      if (this.parryEligibleEvent && !this.impactFired && this.announceTimer <= 0 && this.parryLockoutTimer <= 0) {
        const winStart = 0.14;
        const winEnd = 0.425;
        const inWindow = p >= winStart && p < winEnd;
        const nextProgress = inWindow ? Math.max(0, Math.min(1, 1 - (p - winStart) / (winEnd - winStart))) : 0;
        if (inWindow !== this.parryWindowOpen || Math.abs(nextProgress - this.parryWindowProgress) > 0.04) {
          this.parryWindowOpen = inWindow;
          this.parryWindowProgress = nextProgress;
          this.emitHud();
        }
      }

      if (p < 0.36) {
        const t = p / 0.36;
        if (p < 0.11) {
          // Anticipation (coil arrière avant l'élan)
          const ct = p / 0.11;
          const coil = Math.sin(ct * Math.PI * 0.5);
          attackerPose.x = attackerHome - dir * coil * 14;
          attackerPose.bodyLean = -0.18 * coil;
          attackerPose.scaleX = 1 + coil * 0.08;
          attackerPose.scaleY = 1 - coil * 0.09;
          attackerPose.armSwing = isPolearm ? -0.95 * coil : -1.8 * coil;
        } else {
          const lt = (p - 0.11) / 0.25;
          const prevX = attackerPose.x;
          const startX = attackerHome - dir * 14;
          attackerPose.x = startX + (strikeX - startX) * this.easeOutCubic(lt);
          attackerPose.walkCycle += Math.abs(attackerPose.x - prevX) * 0.08;
          attackerPose.bodyLean = isPolearm ? -0.18 + 0.52 * lt : -0.18 + 0.43 * lt;
          attackerPose.armSwing = isPolearm ? -0.95 - 0.65 * lt : -1.8 - 0.7 * lt;
        }
        const shouldGhost =
          isFurie || isHeavy || isHeavyBlunt || isTwinBlade || actorCls === 'assassin';
        if (shouldGhost) {
          if (isFurie || isHeavy || wProf.isBlunt) {
            attackerPose.y = Math.sin(t * Math.PI) * (isExec ? 86 : isFurie ? 68 : isHeavy ? 44 : 28);
          }
          if (Math.random() < (actorCls === 'assassin' || isTwinBlade ? 0.6 : 0.48)) {
            this.afterimages.push({
              x: attackerPose.x,
              y: attackerPose.y,
              facing: attackerPose.facing,
              alpha: actorCls === 'assassin' ? 0.52 : 0.42,
              color: isExec
                ? '#EF4444'
                : isFurie
                ? '#F97316'
                : actorCls === 'assassin'
                ? '#22D3EE'
                : wProf.accentColor,
            });
          }
        } else if (Math.random() < 0.3) {
          this.spawnDust(attackerPose.x, 1);
        }
      } else if (p < 0.62) {
        const t = (p - 0.36) / 0.26;
        attackerPose.x = strikeX + (isPolearm ? dir * Math.sin(t * Math.PI) * 28 : 0);
        attackerPose.y = isFurie || isHeavy || wProf.isBlunt ? (1 - t) * 26 : 0;
        attackerPose.bodyLean = isPolearm ? 0.48 : 0.38;
        attackerPose.armSwing = isPolearm ? -1.55 + t * 2.15 : -2.5 + t * 3.5;

        if (!this.impactFired && t >= 0.25) {
          if (this.parryWindowOpen) {
            this.parryWindowOpen = false;
          }
          const slashColor = isExec
            ? '#EF4444'
            : isFurie
            ? '#FB923C'
            : isHeavy
            ? '#FACC15'
            : wProf.accentColor;
          const slashStyle: SlashStyle = wProf.slashStyle;
          const variant = ev.type === 'attack' && ev.comboIndex >= 2 ? (ev.comboIndex - 2) % 3 : -1;
          this.slashes.push({
            x: attackerPose.x + dir * (isPolearm ? 48 : wProf.isWhip ? 32 : 42),
            y: this.groundY - (variant === 0 ? 42 : variant === 1 ? 60 : variant === 2 ? 92 : 72),
            facing: dir as 1 | -1,
            radius: isExec ? 114 : isFurie ? 98 : isHeavy ? 86 : ev.weaponId ? 72 : 52,
            color: slashColor,
            isCrit: ev.isCrit || isFurie || isHeavy,
            style: slashStyle,
            t: 0,
            duration: slashStyle === 'blunt_slam' ? 0.32 : 0.28,
          });
          if (isTwinBlade) {
            // Second X-cross twin-blade flash
            this.slashes.push({
              x: attackerPose.x + dir * 42,
              y: this.groundY - 62,
              facing: -dir as 1 | -1,
              radius: 68,
              color: '#FAF1E2',
              isCrit: ev.isCrit,
              style: 'x_cross',
              t: 0,
              duration: 0.22,
            });
          } else if (wProf.isShield) {
            this.shieldWaves.push({
              x: attackerPose.x + dir * 24,
              y: this.groundY - 68,
              facing: dir as 1 | -1,
              t: 0,
              duration: 0.3,
            });
          } else if (wProf.isBlunt) {
            this.groundDecals.push({ x: defenderPose.x, kind: 'crack', alpha: 0.68, scale: isHeavy || isFurie ? 1.15 : 0.82 });
            this.spawnDust(defenderPose.x, 7);
          }
          if (isFurie || isHeavy || ev.isCrit) {
            this.spawnShockwave(
              defenderPose.x,
              isExec ? 160 : isFurie ? 135 : 95,
              isExec ? '#EF4444' : isFurie ? '#FB923C' : slashColor
            );
            if (isHeavyBlunt || isExec || isFurie) {
              this.groundDecals.push({ x: defenderPose.x, kind: 'crack', alpha: 0.72, scale: isExec ? 1.2 : 0.9 });
            }
          }
          this.fireImpact(ev, defenderPose, dir);
        }
      } else {
        const nextEv = this.eventQueue[0];
        const stayInPlace = nextEv && nextEv.actor === ev.actor && nextEv.comboIndex > ev.comboIndex;
        const t = (p - 0.62) / 0.38;
        if (!stayInPlace) {
          attackerPose.x = strikeX + (attackerHome - strikeX) * t;
          attackerPose.y = Math.sin(t * Math.PI) * 24;
          attackerPose.bodyLean = 0.38 * (1 - t);
          attackerPose.armSwing = 1.0 * (1 - t) - 0.35 * t;
        } else {
          attackerPose.armSwing = -1.6 * t;
        }
      }
    }

    if (this.impactFired && ev.type !== 'ko') {
      const targetHome = ev.target === 'left' ? this.leftHomeX : this.rightHomeX;
      defenderPose.x += (targetHome - defenderPose.x) * Math.min(1, simDt * 7);
      defenderPose.y = Math.max(0, defenderPose.y - simDt * 240);
      if (p > 0.88) {
        defenderPose.expression = 'idle';
        defenderPose.bodyLean *= Math.pow(0.6, simDt * 30);
      }
    }

    if (p >= 1) {
      this.activeEvent = null;
      this.eventGap = this.mode === 'auto' ? 0.32 : 0.08;
      this.parryWindowOpen = false;
      this.camTargetZoom = 1;
      this.camTargetX = 500;
      if (ev.type !== 'ko') {
        attackerPose.expression = 'idle';
        attackerPose.bodyLean = 0;
        attackerPose.y = 0;
      }
      // Refresh HUD in case manual input is now unblocked
      this.emitHud();
    }
  }

  private fireImpact(ev: CombatEvent, defenderPose: FighterPose, dir: number): void {
    this.impactFired = true;
    this.parryWindowOpen = false;
    const attackerPose = ev.actor === 'left' ? this.leftPose : this.rightPose;
    const impactX = ev.targetIsPet
      ? ev.target === 'left'
        ? this.leftPetPose.x
        : this.rightPetPose.x
      : defenderPose.x;
    const impactY = this.groundY - (ev.targetIsPet ? 42 : 78);

    if (ev.isPerfectParry) {
      // Visuals already fired at instant of Perfect Parry! Just knock attacker back slightly.
      attackerPose.x -= dir * 32;
      attackerPose.scaleX = 0.88;
      attackerPose.scaleY = 1.12;
      this.syncHudFromEvent(ev);
      return;
    }

    if (ev.isResisted) {
      this.addFloatingText(impactX, impactY - 96, 'RÉSISTE !', '#E2E8F0', 0.95);
    }

    if (ev.isDodged) {
      soundEngine.playDodge();
      defenderPose.react = 'dodge';
      defenderPose.reactAt = defenderPose.breath;
      defenderPose.expression = 'dodge';
      defenderPose.x += dir * 68;
      defenderPose.y = 48;
      defenderPose.bodyLean = -dir * 0.45;
      defenderPose.scaleX = 0.84;
      defenderPose.scaleY = 1.2;
      this.afterimages.push({
        x: impactX,
        y: 12,
        facing: defenderPose.facing,
        alpha: 0.4,
        color: '#38BDF8',
      });
      this.addFloatingText(impactX, impactY - 58, 'ESQUIVE !', '#38BDF8', 1.05);
      this.spawnDust(impactX, 5);
    } else if (ev.isBlocked) {
      soundEngine.playBlock();
      defenderPose.react = 'block';
      defenderPose.reactAt = defenderPose.breath;
      defenderPose.x += dir * 20;
      defenderPose.scaleX = 1.18;
      defenderPose.scaleY = 0.84;
      this.addTrauma(0.28);
      this.clashFlares.push({
        x: impactX - dir * 18,
        y: impactY,
        color: '#FACC15',
        t: 0,
        duration: 0.28,
        isPerfect: false,
      });
      this.spawnBurst(impactX - dir * 14, impactY, 16, '#FDE047', 'spark');
      // Le bouclier encaisse : éclat blanc sur le métal, petit arrêt sur image.
      this.starbursts.push({ x: impactX - dir * 22, y: impactY - 4, maxRadius: 38, color: '#F8FAFC', t: 0, duration: 0.24 });
      this.glintStars.push({ x: impactX - dir * 26, y: impactY - 14, radius: 24, color: '#F8FAFC', t: 0, duration: 0.3 });
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.05);
      this.spawnDust(defenderPose.x, 4);
      this.addFloatingText(impactX, impactY - 58, ev.damage > 0 ? `PARÉ -${ev.damage}` : 'PARÉ !', '#E2E8F0', 0.85);
      if (ev.reflectDamage && ev.reflectDamage > 0) {
        attackerPose.hitFlash = 0.7;
        this.addMinorText(attackerPose.x, impactY - 62, 'ÉPINES', ev.reflectDamage, '#FBBF24');
      }
    } else {
      if (!ev.targetIsPet) {
        defenderPose.react = 'hit';
        defenderPose.reactAt = defenderPose.breath;
        if (ev.type === 'lightning' || ev.type === 'arcane_meteor' || (ev.type === 'fireball' && ev.weaponId !== 'sceptre_givre')) {
          defenderPose.sootAt = defenderPose.breath;
        }
      }
      const isExec = ev.type === 'execution';
      const isLethalHit = !ev.targetIsPet && this.eventQueue[0]?.type === 'ko';
      const heavy =
        isExec ||
        isLethalHit ||
        ev.isCrit ||
        ev.isGuardShatter ||
        ev.isPostureBreak ||
        ev.type === 'furie' ||
        ev.type === 'heavy_attack' ||
        ev.type === 'lightning' ||
        ev.damage >= 22;
      soundEngine.playHit(heavy, ev.isCrit || ev.type === 'furie' || isExec || isLethalHit);
      if (ev.isPostureBreak || ev.isGuardShatter) {
        soundEngine.playPostureBreak();
      }
      this.hitstopTimer =
        isExec || isLethalHit
          ? 0.16
          : ev.type === 'furie' || ev.type === 'lightning'
          ? 0.12
          : ev.isPostureBreak || ev.isGuardShatter
          ? 0.1
          : ev.isCrit
          ? 0.11
          : heavy
          ? 0.06
          : 0.03;
      this.addTrauma(
        isExec || isLethalHit || ev.type === 'furie' || ev.type === 'lightning'
          ? 0.85
          : ev.isPostureBreak || ev.isGuardShatter
          ? 0.65
          : ev.isCrit
          ? 0.56
          : heavy
          ? 0.36
          : 0.2,
        ev.actor === 'left' ? 1 : -1
      );

      if (isExec || isLethalHit) {
        this.slowMoTimer = Math.max(this.slowMoTimer, 1.15);
        this.camTargetZoom = this.portraitStage ? 1.08 : 1.28;
        this.camTargetX = (attackerPose.x + defenderPose.x) * 0.5;
        this.speedLineColor = isExec ? '#EF4444' : '#FACC15';
        this.speedLineAlpha = 1.0;
        this.finisherFlashAlpha = 0.42;
        this.arenaDimAlpha = Math.max(this.arenaDimAlpha, 0.46);
        this.cutInBanner = {
          title: isExec ? 'COUP DE GRÂCE !' : 'K.O. FINAL !',
          subtitle: ev.actor === 'left' ? this.session.left.brute.name : this.session.right.brute.name,
          color: isExec ? '#EF4444' : '#FACC15',
          t: 0,
          duration: 1.05,
        };
      } else if (ev.isCrit || ev.isPostureBreak || ev.type === 'furie' || ev.type === 'lightning' || ev.type === 'quake') {
        this.camTargetZoom = ev.type === 'furie' || ev.type === 'quake' ? 1.18 : 1.12;
        this.camTargetX = (this.leftPose.x + this.rightPose.x) * 0.5;
        this.speedLineColor = ev.type === 'lightning' ? '#38BDF8' : '#FACC15';
        this.speedLineAlpha = Math.max(this.speedLineAlpha, ev.type === 'furie' ? 0.9 : 0.62);
      }

      if (ev.targetIsPet) {
        const petPose = ev.target === 'left' ? this.leftPetPose : this.rightPetPose;
        petPose.hitFlash = 1;
        petPose.x += dir * 34;
        // Il gémit et fait un bond en arrière.
        petPose.y = 26;
        petPose.scaleX = 0.86;
        petPose.scaleY = 1.14;
        soundEngine.playWhine();
        if ((ev.target === 'left' ? ev.leftPetHpAfter : ev.rightPetHpAfter) <= 0) {
          petPose.koAlpha = 0;
          this.addFloatingText(impactX, impactY - 40, 'COMPAGNON K.O.', '#F87171', 1.0);
        }
      } else {
        defenderPose.hitFlash = 1;
        defenderPose.expression = 'hurt';
        // Recul selon la part de vie perdue : une égratignure le fait tanguer, un gros coup le projette.
        const maxHp = ev.target === 'left' ? this.session.left.maxHp : this.session.right.maxHp;
        const force = Math.min(1, (ev.damage / Math.max(1, maxHp)) * 7) + (ev.isCrit ? 0.25 : 0);
        const home = ev.target === 'left' ? this.leftHomeX : this.rightHomeX;
        defenderPose.x += dir * (16 + 76 * Math.min(1.2, force));
        defenderPose.x = dir > 0 ? Math.min(defenderPose.x, home + 95) : Math.max(defenderPose.x, home - 95);
        defenderPose.y = 4 + 30 * Math.min(1, force);
        if (force > 0.6) this.spawnDust(defenderPose.x, 5);
        defenderPose.bodyLean = -0.35;
        defenderPose.scaleX = 0.8;
        defenderPose.scaleY = 1.24;
      }

      const particleCount = isExec || ev.type === 'furie' || ev.type === 'lightning' ? 30 : ev.isCrit || ev.isPostureBreak ? 24 : 12;
      const pColor =
        isExec
          ? '#EF4444'
          : ev.type === 'lightning'
          ? '#38BDF8'
          : ev.isCrit || ev.isPostureBreak
          ? '#FACC15'
          : '#FB923C';
      this.spawnBurst(impactX, impactY, particleCount, pColor, ev.isCrit || ev.isPostureBreak ? 'star' : 'spark');
      this.spawnDust(impactX, heavy ? 7 : 3);
      if (isExec || ev.isCrit || ev.isPostureBreak || ev.isGuardShatter || ev.type === 'furie' || ev.type === 'heavy_attack' || ev.type === 'lightning') {
        this.starbursts.push({
          x: impactX,
          y: impactY,
          maxRadius: isExec ? 78 : ev.type === 'furie' ? 68 : ev.type === 'lightning' ? 62 : 54,
          color: isExec ? '#EF4444' : ev.type === 'lightning' ? '#38BDF8' : ev.type === 'furie' ? '#FB923C' : '#FACC15',
          t: 0,
          duration: 0.3,
        });
      }

      const label =
        isExec
          ? `EXÉCUTION ! -${ev.damage}`
          : ev.type === 'class_special'
          ? `SPÉCIAL ! -${ev.damage}`
          : ev.type === 'arcane_meteor'
          ? `MÉTÉORE ! -${ev.damage}`
          : ev.type === 'arrow_volley'
          ? `VOLÉE ! -${ev.damage}`
          : ev.type === 'shield_charge'
          ? `CHARGE ! -${ev.damage}`
          : ev.type === 'blood_whirl'
          ? `TOURBILLON ! -${ev.damage}`
          : ev.type === 'shadow_step'
          ? `OMBRE ! -${ev.damage}`
          : ev.type === 'furie'
          ? `FURIE ! -${ev.damage}`
          : ev.type === 'lightning'
          ? `FOUDRE ! -${ev.damage}`
          : ev.type === 'frost_nova'
          ? `NOVA GIVRE ! -${ev.damage}`
          : ev.type === 'blade_rain'
          ? `PLUIE DE LAMES ! -${ev.damage}`
          : ev.type === 'quake'
          ? `SÉISME ! -${ev.damage}`
          : ev.isGuardShatter
          ? `GARDE BRISÉE ! -${ev.damage}`
          : ev.type === 'heavy_attack'
          ? `BRISE-GARDE ! -${ev.damage}`
          : ev.isCounter
          ? `CONTRE ! -${ev.damage}`
          : ev.isCrit
          ? `CRITIQUE ! -${ev.damage}`
          : `-${ev.damage}`;
      const color =
        isExec
          ? '#FCA5A5'
          : ev.type === 'class_special'
          ? '#FDE047'
          : ev.type === 'arcane_meteor'
          ? '#D8B4FE'
          : ev.type === 'arrow_volley'
          ? '#4ADE80'
          : ev.type === 'shadow_step'
          ? '#22D3EE'
          : ev.type === 'blood_whirl'
          ? '#F87171'
          : ev.type === 'shield_charge'
          ? '#FBBF24'
          : ev.type === 'lightning' || ev.type === 'frost_nova'
          ? '#7DD3FC'
          : ev.type === 'blade_rain'
          ? '#E2E8F0'
          : ev.type === 'quake'
          ? '#F59E0B'
          : ev.type === 'furie'
          ? '#FB923C'
          : ev.isGuardShatter || ev.isCrit
          ? '#FACC15'
          : ev.isCounter
          ? '#C084FC'
          : '#FFF7ED';
      this.addFloatingText(
        impactX,
        impactY - 58,
        label,
        color,
        isExec || ev.type === 'furie' || ev.type === 'class_special' || ev.type === 'arcane_meteor' || ev.type === 'lightning'
          ? 1.46
          : ev.isGuardShatter || ev.isCrit
          ? 1.28
          : 1.02
      );

      if (ev.isPostureBreak) {
        this.spawnShockwave(impactX, 130, '#EF4444');
        this.addFloatingText(impactX, impactY - 96, 'POSTURE BRISÉE !', '#F87171', 1.24);
      }

      // Vampirism / Lifesteal drain orbs flying from victim back to attacker!
      if (ev.heal && ev.heal > 0) {
        const orbCol = ev.fxTint === 'blood' || (ev.weaponId && WEAPONS[ev.weaponId]?.lifestealRatio) ? '#F43F5E' : '#34D399';
        for (let o = 0; o < 4; o++) {
          this.drainOrbs.push({
            x0: impactX + (Math.random() - 0.5) * 20,
            y0: impactY + (Math.random() - 0.5) * 22,
            x1: attackerPose.x,
            y1: this.groundY - 78,
            cpY: this.groundY - 160 - o * 22,
            color: orbCol,
            t: -o * 0.05,
            duration: 0.42,
          });
        }
        this.spawnBurst(attackerPose.x, this.groundY - 70, 10, '#34D399', 'heal');
        this.addFloatingText(attackerPose.x, this.groundY - 125, `+${ev.heal} PV`, '#34D399', 0.92);
      }

      // Thorns / gear reflect damage popup on attacker
      if (ev.reflectDamage && ev.reflectDamage > 0) {
        attackerPose.hitFlash = 0.65;
        this.addMinorText(attackerPose.x, impactY - 64, 'ÉPINES', ev.reflectDamage, '#FBBF24');
      }

      // Elemental weapon & status application feedback (Frost / Poison / Burn / Bleed / Stun)
      const hitProf = this.resolveWeaponProfile(ev.weaponId, ev);
      if (ev.statusApplied === 'frost') {
        this.spawnBurst(impactX, impactY, 14, '#7DD3FC', 'star');
        this.groundDecals.push({ x: impactX, kind: 'frost', alpha: 0.65, scale: 0.85 });
        this.addFloatingText(impactX, impactY - 90, 'GIVRE !', '#7DD3FC', 1.05);
      } else if (ev.statusApplied === 'poison') {
        this.spawnBurst(impactX, impactY, 12, '#4ADE80', 'spark');
        this.addFloatingText(impactX, impactY - 90, 'POISON !', '#4ADE80', 1.02);
      } else if (ev.statusApplied === 'burn') {
        this.spawnBurst(impactX, impactY, 14, '#FB923C', 'ember');
        this.groundDecals.push({ x: impactX, kind: 'scorch', alpha: 0.55, scale: 0.78 });
        this.addFloatingText(impactX, impactY - 90, 'BRÛLURE !', '#FB923C', 1.02);
      } else if (ev.statusApplied === 'bleed') {
        this.spawnBurst(impactX, impactY, 12, '#F43F5E', 'spark');
        this.addFloatingText(impactX, impactY - 90, 'SAIGNEMENT !', '#F87171', 1.0);
      } else if (ev.statusApplied === 'stun') {
        this.spawnBurst(impactX, impactY - 16, 14, '#FACC15', 'star');
        this.addFloatingText(impactX, impactY - 94, 'ÉTOURDI !', '#FACC15', 1.08);
      } else if (hitProf.element !== 'none') {
        const elemCol = hitProf.accentColor;
        this.spawnBurst(impactX, impactY, 8, elemCol, hitProf.element === 'fire' ? 'ember' : hitProf.element === 'frost' ? 'star' : 'spark');
      }

      // Disarm flying physics
      if (ev.isDisarm && ev.disarmedWeapon) {
        soundEngine.playDisarm();
        this.flyingObjects.push({
          kind: 'weapon',
          weaponId: ev.disarmedWeapon,
          facing: dir as 1 | -1,
          x: impactX,
          y: impactY,
          vx: dir * (160 + Math.random() * 100),
          vy: -360,
          rot: 0,
          vrot: dir * 16,
          life: 2.2,
          isProjectile: false,
          bounces: 0,
        });
        this.addFloatingText(impactX, impactY - 96, 'DÉSARMÉ !', '#F43F5E', 1.15);
      }
    }

    this.syncHudFromEvent(ev);
  }

  private syncHudFromEvent(ev: CombatEvent): void {
    this.displayLeftHp = ev.leftHpAfter;
    this.displayRightHp = ev.rightHpAfter;
    this.displayLeftPetHp = ev.leftPetHpAfter;
    this.displayRightPetHp = ev.rightPetHpAfter;
    this.displayLeftRage = ev.leftRageAfter;
    this.displayRightRage = ev.rightRageAfter;
    this.displayLeftPosture = ev.leftPostureAfter;
    this.displayRightPosture = ev.rightPostureAfter;
    this.displayComboStreak = ev.comboStreakAfter;
    this.leftWeapon = ev.leftWeaponAfter;
    this.rightWeapon = ev.rightWeaponAfter;
    this.leftStatus = ev.leftStatusAfter;
    this.rightStatus = ev.rightStatusAfter;
    this.lastMessage = ev.message;
    this.emitHud();
  }

  private returnActorsHome(simDt: number): void {
    this.leftPose.x += (this.leftHomeX - this.leftPose.x) * Math.min(1, simDt * 8);
    this.rightPose.x += (this.rightHomeX - this.rightPose.x) * Math.min(1, simDt * 8);
    this.leftPose.y = Math.max(0, this.leftPose.y - simDt * 300);
    this.rightPose.y = Math.max(0, this.rightPose.y - simDt * 300);
    this.leftPose.armSwing += (-0.35 - this.leftPose.armSwing) * Math.min(1, simDt * 8);
    this.rightPose.armSwing += (-0.35 - this.rightPose.armSwing) * Math.min(1, simDt * 8);
  }

  private updateEffects(simDt: number): void {
    // Ambient drifting dust motes / embers
    for (const m of this.ambientMotes) {
      m.x += m.vx * simDt;
      m.y += m.vy * simDt;
      if (m.y < 50) {
        m.y = 460;
        m.x = Math.random() * this.worldW;
      }
      if (m.x < 0) m.x = this.worldW;
      if (m.x > this.worldW) m.x = 0;
    }

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= simDt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * simDt;
      p.y += p.vy * simDt;
      p.rot += p.vrot * simDt;
      if (p.kind === 'dust') {
        p.vx *= Math.pow(0.94, simDt * 30);
        p.vy *= Math.pow(0.95, simDt * 30);
        p.size += simDt * 12;
      } else if (p.kind === 'heal' || p.kind === 'ember') {
        p.vy -= 55 * simDt;
      } else {
        p.vy += 460 * simDt;
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= simDt;
      ft.y += ft.vy * simDt;
      ft.vy *= Math.pow(0.92, simDt * 30);
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.flyingObjects.length - 1; i >= 0; i--) {
      const fo = this.flyingObjects[i];
      fo.life -= simDt;
      fo.x += fo.vx * simDt;
      fo.y += fo.vy * simDt;
      fo.rot += fo.vrot * simDt;
      if (fo.kind === 'fireball' && Math.random() < 0.7 * Math.min(1, simDt * 30)) {
        this.spawnParticle(fo.x, fo.y, -fo.vx * 0.1, -30, 6, 0.25, '#FB923C', 'ember');
      } else if (fo.kind === 'frost_orb' && Math.random() < 0.7 * Math.min(1, simDt * 30)) {
        this.spawnParticle(fo.x, fo.y, -fo.vx * 0.08, -20, 5, 0.24, '#BAE6FD', 'star');
      } else if (fo.kind === 'arcane_bolt' && Math.random() < 0.75 * Math.min(1, simDt * 30)) {
        this.spawnParticle(fo.x, fo.y, -fo.vx * 0.09, (Math.random() - 0.5) * 40, 5, 0.24, fo.tint ?? '#C084FC', 'star');
      } else if (fo.kind === 'chakram' && fo.maxLife && fo.life < fo.maxLife * 0.48) {
        // Boomerang return acceleration
        fo.vx -= fo.facing * 5200 * simDt;
      }
      if (!fo.isProjectile) {
        fo.vy += 900 * simDt;
        if (fo.y >= this.groundY - 6) {
          fo.y = this.groundY - 6;
          fo.vy = -fo.vy * 0.42;
          fo.vx *= 0.65;
          fo.vrot *= 0.6;
          fo.bounces++;
          if (fo.bounces <= 2) this.spawnDust(fo.x, 3);
        }
      }
      if (fo.life <= 0) this.flyingObjects.splice(i, 1);
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].t += simDt;
      if (this.slashes[i].t >= this.slashes[i].duration) this.slashes.splice(i, 1);
    }

    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      this.lightnings[i].t += simDt;
      if (this.lightnings[i].t >= this.lightnings[i].duration) this.lightnings.splice(i, 1);
    }

    for (let i = this.frostNovas.length - 1; i >= 0; i--) {
      this.frostNovas[i].t += simDt;
      if (this.frostNovas[i].t >= this.frostNovas[i].duration) this.frostNovas.splice(i, 1);
    }

    for (let i = this.fallingBlades.length - 1; i >= 0; i--) {
      const fb = this.fallingBlades[i];
      fb.life -= simDt;
      fb.y += fb.vy * simDt;
      if (fb.y >= this.groundY - 10) {
        fb.y = this.groundY - 10;
        fb.vy = 0;
      }
      if (fb.life <= 0) this.fallingBlades.splice(i, 1);
    }

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.life -= simDt;
      m.x += m.vx * simDt;
      m.y += m.vy * simDt;
      if (Math.random() < 0.85) {
        this.spawnParticle(m.x, m.y, (Math.random() - 0.5) * 90, -80, 6, 0.25, '#C084FC', 'ember');
      }
      if (m.life <= 0 || m.y >= this.groundY - 20) this.meteors.splice(i, 1);
    }

    for (let i = this.shieldWaves.length - 1; i >= 0; i--) {
      this.shieldWaves[i].t += simDt;
      if (this.shieldWaves[i].t >= this.shieldWaves[i].duration) this.shieldWaves.splice(i, 1);
    }

    for (let i = this.whirlwinds.length - 1; i >= 0; i--) {
      this.whirlwinds[i].t += simDt;
      if (this.whirlwinds[i].t >= this.whirlwinds[i].duration) this.whirlwinds.splice(i, 1);
    }

    for (let i = this.groundDecals.length - 1; i >= 0; i--) {
      this.groundDecals[i].alpha -= simDt * 0.085;
      if (this.groundDecals[i].alpha <= 0) this.groundDecals.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= simDt;
      const prog = 1 - sw.life / sw.maxLife;
      sw.radius = 14 + prog * sw.maxRadius;
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= simDt * 2.2;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.castRunes.length - 1; i >= 0; i--) {
      this.castRunes[i].t += simDt;
      if (this.castRunes[i].t >= this.castRunes[i].duration) this.castRunes.splice(i, 1);
    }

    for (let i = this.starbursts.length - 1; i >= 0; i--) {
      this.starbursts[i].t += simDt;
      if (this.starbursts[i].t >= this.starbursts[i].duration) this.starbursts.splice(i, 1);
    }

    for (let i = this.glintStars.length - 1; i >= 0; i--) {
      this.glintStars[i].t += simDt;
      if (this.glintStars[i].t >= this.glintStars[i].duration) this.glintStars.splice(i, 1);
    }

    for (let i = this.clashFlares.length - 1; i >= 0; i--) {
      this.clashFlares[i].t += simDt;
      if (this.clashFlares[i].t >= this.clashFlares[i].duration) this.clashFlares.splice(i, 1);
    }

    for (let i = this.cannonBlasts.length - 1; i >= 0; i--) {
      this.cannonBlasts[i].t += simDt;
      if (this.cannonBlasts[i].t >= this.cannonBlasts[i].duration) this.cannonBlasts.splice(i, 1);
    }

    for (let i = this.drainOrbs.length - 1; i >= 0; i--) {
      this.drainOrbs[i].t += simDt;
      if (this.drainOrbs[i].t >= this.drainOrbs[i].duration) this.drainOrbs.splice(i, 1);
    }

    for (let i = this.phase2Bursts.length - 1; i >= 0; i--) {
      this.phase2Bursts[i].t += simDt;
      if (this.phase2Bursts[i].t >= this.phase2Bursts[i].duration) this.phase2Bursts.splice(i, 1);
    }

    // Subtle ambient status particles on afflicted fighters (lightweight & throttled for 60fps mobile)
    this.statusAmbientTimer += simDt;
    if (this.statusAmbientTimer >= 0.28) {
      this.statusAmbientTimer = 0;
      const emitStatus = (pose: FighterPose, st: StatusSnapshot) => {
        if (pose.koAngle > 0.2) return;
        const rx = pose.x + (Math.random() - 0.5) * 34;
        const ry = this.groundY - 45 - Math.random() * 55;
        if (st.burnTurns > 0) this.spawnParticle(rx, ry, (Math.random() - 0.5) * 24, -45, 4.5, 0.42, '#FB923C', 'ember');
        if (st.poisonTurns > 0) this.spawnParticle(rx, ry, (Math.random() - 0.5) * 18, -36, 4.2, 0.44, '#4ADE80', 'spark');
        if (st.frostTurns > 0) this.spawnParticle(rx, ry, (Math.random() - 0.5) * 14, -18, 4.5, 0.45, '#BAE6FD', 'star');
        if (st.bleedTurns > 0) this.spawnParticle(rx, ry, (Math.random() - 0.5) * 22, 35, 3.6, 0.36, '#EF4444', 'spark');
      };
      emitStatus(this.leftPose, this.leftStatus);
      emitStatus(this.rightPose, this.rightStatus);
    }

    if (this.cutInBanner) {
      this.cutInBanner.t += simDt;
      if (this.cutInBanner.t >= this.cutInBanner.duration) {
        this.cutInBanner = null;
      }
    }

    if (this.arenaDimAlpha > 0) {
      this.arenaDimAlpha = Math.max(0, this.arenaDimAlpha - simDt * 0.75);
    }
  }

  private easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3);
  }

  public render(ctx: CanvasRenderingContext2D, canvasW: number, canvasH: number): void {
    ctx.save();

    const scaleX = canvasW / this.worldW;
    const scaleY = canvasH / this.worldH;
    const fitScale = Math.min(scaleX, scaleY);
    const isCompact = canvasW < 640 || canvasW < canvasH;
    this.portraitStage = isCompact;

    const shakeMag = this.trauma * this.trauma * 18;
    const dirKick = this.shakeDirX * shakeMag * 0.55 * Math.cos(this.elapsed * 55);
    const shakeX = dirKick + (Math.random() * 2 - 1) * shakeMag * 0.65;
    const shakeY = (Math.random() * 2 - 1) * shakeMag * 0.65;
    if (this.trauma < 0.02) this.shakeDirX = 0;

    const arena = ARENAS[this.arenaId];
    setInkScene(this.arenaId);
    setInkShadow(this.arenaId === 'dojo' ? 'rgba(12,10,32,.45)' : this.arenaId === 'canyon' ? 'rgba(95,35,18,.36)' : 'rgba(80,45,20,.32)');
    // Lock fighter boots directly onto the painted sand/stone plane of the upper arena stage
    // (command deck is docked cleanly below the canvas, so characters get full stage visibility!)
    const targetGroundRatio = isCompact ? 0.86 : 0.85;
    const parallaxOffsetX = (500 - this.camX) * 0.16 * (canvasW / this.worldW);
    const layout = computeStageGroundLayout({
      canvasW,
      canvasH,
      imgGroundRatio: arena.groundYRatio,
      targetGroundRatio,
      zoom: this.camZoom,
      parallaxOffsetX,
      shakeX,
      shakeY,
    });

    if (this.bgLoaded && this.bgImage) {
      ctx.drawImage(
        this.bgImage,
        layout.bgLeft,
        layout.bgTop,
        layout.bgWidth,
        layout.bgHeight
      );

      // Seamless foreground arena sand/stone extension below image bottom (e.g. behind mobile Manual Deck)
      if (layout.foregroundFloorTop < canvasH + 2) {
        const srcStripY = Math.floor(this.bgImage.naturalHeight * 0.88);
        const srcStripH = Math.max(2, this.bgImage.naturalHeight - srcStripY);
        const extH = canvasH - layout.foregroundFloorTop + 4;
        ctx.drawImage(
          this.bgImage,
          0,
          srcStripY,
          this.bgImage.naturalWidth,
          srcStripH,
          layout.bgLeft,
          layout.foregroundFloorTop - 2,
          layout.bgWidth,
          extH
        );
        // Subtle warm foreground grounding vignette behind thumb controls
        const fgGrad = ctx.createLinearGradient(0, layout.foregroundFloorTop - 10, 0, canvasH);
        fgGrad.addColorStop(0, 'rgba(20, 12, 8, 0)');
        fgGrad.addColorStop(1, 'rgba(18, 11, 7, 0.48)');
        ctx.fillStyle = fgGrad;
        ctx.fillRect(0, layout.foregroundFloorTop - 10, canvasW, canvasH - layout.foregroundFloorTop + 10);
      }
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, canvasH);
      grad.addColorStop(0, arena.skyTop);
      grad.addColorStop(Math.max(0.1, targetGroundRatio - 0.08), arena.skyBottom);
      grad.addColorStop(targetGroundRatio, arena.dustColor);
      grad.addColorStop(1, '#6E492B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    ctx.fillStyle = arena.ambientTint;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Éclairage d'ambiance propre à chaque arène (rayons dorés Colisée, rim orange Canyon, lune + brasiers Dojo)
    ctx.save();
    if (this.arenaId === 'colosseum') {
      const sunRay = ctx.createLinearGradient(0, 0, canvasW * 0.75, canvasH * 0.85);
      sunRay.addColorStop(0, 'rgba(255, 232, 160, 0.13)');
      sunRay.addColorStop(0.55, 'rgba(255, 214, 110, 0.04)');
      sunRay.addColorStop(1, 'rgba(255, 214, 110, 0)');
      ctx.fillStyle = sunRay;
      ctx.fillRect(0, 0, canvasW, canvasH);
    } else if (this.arenaId === 'canyon') {
      const rim = ctx.createLinearGradient(0, canvasH * 0.25, canvasW, canvasH * 0.85);
      rim.addColorStop(0, 'rgba(249, 115, 22, 0.14)');
      rim.addColorStop(0.5, 'rgba(234, 88, 12, 0.05)');
      rim.addColorStop(1, 'rgba(124, 45, 18, 0.12)');
      ctx.fillStyle = rim;
      ctx.fillRect(0, 0, canvasW, canvasH);
    } else if (this.arenaId === 'dojo') {
      const moon = ctx.createLinearGradient(0, 0, 0, canvasH * 0.65);
      moon.addColorStop(0, 'rgba(56, 189, 248, 0.11)');
      moon.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = moon;
      ctx.fillRect(0, 0, canvasW, canvasH * 0.65);
      const flicker = 0.08 + Math.sin(this.elapsed * 9.5) * 0.025 + Math.sin(this.elapsed * 17) * 0.015;
      const brazier = ctx.createLinearGradient(0, canvasH * 0.62, 0, canvasH);
      brazier.addColorStop(0, 'rgba(251, 146, 60, 0)');
      brazier.addColorStop(1, `rgba(251, 146, 60, ${flicker.toFixed(3)})`);
      ctx.fillStyle = brazier;
      ctx.fillRect(0, canvasH * 0.62, canvasW, canvasH * 0.38);
    }
    ctx.restore();

    // Sky flash (Lightning / Parry / Execution) & dramatic special spotlight dim
    if (this.arenaDimAlpha > 0.01) {
      ctx.fillStyle = `rgba(12, 8, 6, ${this.arenaDimAlpha})`;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }
    if (this.skyFlashAlpha > 0.01) {
      ctx.fillStyle = `rgba(${this.skyFlashColor}, ${this.skyFlashAlpha})`;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    const topScrim = ctx.createLinearGradient(0, 0, 0, canvasH * 0.25);
    topScrim.addColorStop(0, 'rgba(20, 12, 8, 0.58)');
    topScrim.addColorStop(1, 'rgba(20, 12, 8, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, canvasW, canvasH * 0.25);

    // Caméra adaptative mobile : bonne taille lisible avec marge de sécurité quand les persos gonflent / sautent
    const actorSpan = Math.abs(this.rightPose.x - this.leftPose.x) + 195;
    const mobileSafeScale = canvasW / Math.max(410, actorSpan);
    const effectiveZoom = isCompact ? Math.min(1.08, this.camZoom) : this.camZoom;
    const worldScale = isCompact
      ? Math.min(canvasH / 275, mobileSafeScale, Math.max(fitScale * 1.65, canvasW / 445)) * effectiveZoom
      : fitScale * effectiveZoom;
    const dynamicCenterX = isCompact
      ? (this.leftPose.x + this.rightPose.x) * 0.5 * 0.62 + this.camX * 0.38
      : this.camX;
    ctx.translate(canvasW / 2 + shakeX, layout.screenGroundY + shakeY);
    ctx.scale(worldScale, worldScale);
    ctx.translate(-dynamicCenterX, -this.groundY);

    // Ambient atmosphere motes (dust/embers) — batched in a single pass
    const moteColor =
      this.arenaId === 'canyon' ? '#FDBA74' : this.arenaId === 'dojo' ? '#FDE047' : '#FFF7D6';
    ctx.save();
    ctx.fillStyle = moteColor;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    for (const m of this.ambientMotes) {
      ctx.moveTo(m.x + m.size, m.y);
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();

    // Ground Spell Cast Runes
    for (const cr of this.castRunes) {
      drawCastRune(ctx, cr.x, this.groundY, cr.radius, cr.color, cr.t / cr.duration);
    }

    // Persistent fading ground decals (cracks, scorch craters, frost rings)
    for (const gd of this.groundDecals) {
      drawGroundDecal(ctx, gd.x, this.groundY, gd.kind, gd.alpha, gd.scale);
    }

    // Ground Shockwave Rings
    for (const sw of this.shockwaves) {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      drawInkRing(ctx, sw.x, sw.y, sw.radius, sw.radius * 0.2, sw.color, 1.4 + 1.6 * alpha);
      ctx.restore();
    }

    // Afterimages : silhouette stylisée + filets de vitesse teintés (remplace les traits simples)
    for (const ghost of this.afterimages) {
      ctx.save();
      const gy = this.groundY - ghost.y;
      ctx.globalAlpha = Math.min(0.65, ghost.alpha * 1.25);
      ctx.fillStyle = ghost.color;
      ctx.beginPath();
      // Tête + torse en silhouette fluide
      ctx.arc(ghost.x, gy - 102, 16, 0, Math.PI * 2);
      ctx.roundRect(ghost.x - 16, gy - 86, 32, 46, 12);
      ctx.roundRect(ghost.x - 14, gy - 42, 11, 38, 5);
      ctx.roundRect(ghost.x + 3, gy - 42, 11, 38, 5);
      ctx.fill();
      ctx.strokeStyle = ghost.color;
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.6;
      const trailDir = -ghost.facing;
      for (const [dy, l] of [[-102, 26], [-72, 38], [-38, 24]]) {
        ctx.beginPath();
        ctx.moveTo(ghost.x, gy + dy);
        ctx.lineTo(ghost.x + trailDir * l, gy + dy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Pets (grounded directly on arena floor)
    if (this.session.left.petId) {
      drawPet(ctx, this.session.left.petId, this.leftPetPose, this.groundY + 4, 1);
    }
    if (this.session.right.petId) {
      drawPet(ctx, this.session.right.petId, this.rightPetPose, this.groundY + 4, 1);
    }

    // Floating Arena Relic at center sand (every ~4 turns)
    const relic = this.session.activeRelic;
    if (relic) {
      const rx = 500;
      const bob = Math.sin(this.elapsed * 4.5) * 6;
      const ry = this.groundY - 46 + bob;
      ctx.save();
      ctx.fillStyle = 'rgba(42,24,16,.3)';
      ctx.beginPath();
      ctx.ellipse(rx, this.groundY + 1, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.75 + Math.sin(this.elapsed * 6) * 0.25;
      drawInkRing(ctx, rx, this.groundY + 1, 28 + Math.sin(this.elapsed * 5) * 4, 7, relic.color, 2);
      ctx.globalAlpha = 1;
      ctx.translate(rx, ry);
      drawRelicGem(ctx, relic.color);
      ctx.restore();
    }

    // Active Perfect Parry golden reflex halo around player
    if (this.parryWindowOpen) {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 26);
      ctx.save();
      ctx.globalAlpha = 0.72 + pulse * 0.28;
      ctx.beginPath();
      ctx.arc(this.leftPose.x, this.groundY - 70, 56 + pulse * 10, 0, Math.PI * 2);
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#2A1810';
      ctx.stroke();
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = '#FFD54A';
      ctx.stroke();
      ctx.restore();
    }

    // Subtle Panoply Resonance ground ring for 4pc / 6pc Armor Set wearers
    if (this.leftSetAura) {
      drawSetAura(ctx, this.leftPose.x, this.groundY, this.leftSetAura.color, this.leftSetAura.tier, this.elapsed);
    }
    if (this.rightSetAura) {
      drawSetAura(ctx, this.rightPose.x, this.groundY, this.rightSetAura.color, this.rightSetAura.tier, this.elapsed);
    }

    // Boss Phase 2 towering power pillars behind/around transforming champions
    for (const p2 of this.phase2Bursts) {
      drawPhase2Burst(ctx, p2.x, this.groundY, p2.color, p2.t / p2.duration);
    }

    // Diegetic Class Ambient Auras (Frénésie flames, Bastion chevrons, Arcane runes, Shadow motes, Wind drafts)
    if (this.leftPose.koAngle === 0) {
      drawClassAmbientAura(
        ctx,
        this.leftPose.x,
        this.groundY,
        this.session.left.combatClass.id,
        this.leftStatus.classCharges,
        this.leftStatus.classMaxCharges,
        this.elapsed
      );
    }
    if (this.rightPose.koAngle === 0) {
      drawClassAmbientAura(
        ctx,
        this.rightPose.x,
        this.groundY,
        this.session.right.combatClass.id,
        this.rightStatus.classCharges,
        this.rightStatus.classMaxCharges,
        this.elapsed
      );
    }

    // Brutes (with equipped gear visuals, socketed gems/enchants & weapon upgrade gleam)
    const leftUpgrade = this.leftWeapon
      ? (this.session.left.brute.weaponUpgrades?.[this.leftWeapon] ?? 0)
      : 0;
    const rightUpgrade = this.rightWeapon
      ? (this.session.right.brute.weaponUpgrades?.[this.rightWeapon] ?? 0)
      : 0;
    const leftCraft = {
      gems: this.session.left.brute.gearGems,
      enchants: this.session.left.brute.gearEnchants,
    };
    const rightCraft = {
      gems: this.session.right.brute.gearGems,
      enchants: this.session.right.brute.gearEnchants,
    };
    const rightOnTop = this.activeEvent?.actor === 'right';
    if (rightOnTop) {
      drawBrute(
        ctx,
        this.leftPose,
        this.session.left.brute.appearance,
        this.leftWeapon,
        this.groundY,
        1.28,
        this.session.left.brute.equippedGear,
        leftUpgrade,
        leftCraft
      );
      drawBrute(
        ctx,
        this.rightPose,
        this.session.right.brute.appearance,
        this.rightWeapon,
        this.groundY,
        1.28,
        this.session.right.brute.equippedGear,
        rightUpgrade,
        rightCraft
      );
    } else {
      drawBrute(
        ctx,
        this.rightPose,
        this.session.right.brute.appearance,
        this.rightWeapon,
        this.groundY,
        1.28,
        this.session.right.brute.equippedGear,
        rightUpgrade,
        rightCraft
      );
      drawBrute(
        ctx,
        this.leftPose,
        this.session.left.brute.appearance,
        this.leftWeapon,
        this.groundY,
        1.28,
        this.session.left.brute.equippedGear,
        leftUpgrade,
        leftCraft
      );
    }

    // Diegetic Enemy Intent Crest above rival when player is planning their move
    if (!this.session.finished && this.session.awaitingPlayerInput && !this.activeEvent) {
      const intent = this.session.rightIntent;
      const ix = this.rightPose.x;
      const iy = this.groundY - 188 + Math.sin(this.elapsed * 4.2) * 3;
      const crestColor =
        intent.kind === 'heavy'
          ? '#EF4444'
          : intent.kind === 'guard'
          ? '#3B82F6'
          : intent.kind === 'spell'
          ? '#A855F7'
          : '#F59E0B';
      const symbol =
        intent.kind === 'heavy'
          ? '!'
          : intent.kind === 'guard'
          ? '◈'
          : intent.kind === 'spell'
          ? '✦'
          : '⚔';
      ctx.save();
      ctx.translate(ix, iy);
      ctx.fillStyle = '#1E140E';
      ctx.strokeStyle = crestColor;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = crestColor;
      ctx.font = '800 17px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(symbol, 0, 1);
      ctx.restore();
    }

    // Hunter Mark pulsing target reticle on marked fighters!
    if (this.rightStatus.hunterMarks > 0 && this.rightPose.koAngle === 0) {
      drawHunterReticle(ctx, this.rightPose.x, this.groundY - 82 - this.rightPose.y, this.rightStatus.hunterMarks, this.elapsed);
    }
    if (this.leftStatus.hunterMarks > 0 && this.leftPose.koAngle === 0) {
      drawHunterReticle(ctx, this.leftPose.x, this.groundY - 82 - this.leftPose.y, this.leftStatus.hunterMarks, this.elapsed);
    }

    // Comic Impact Starbursts, Anticipation Glints & Metallic X-Clash Flares
    for (const sb of this.starbursts) {
      if (sb.boom) drawInkBoom(ctx, sb.x, sb.y, sb.maxRadius, sb.t / sb.duration);
      else drawImpactStarburst(ctx, sb.x, sb.y, sb.maxRadius, sb.color, sb.t / sb.duration);
    }
    for (const gl of this.glintStars) {
      drawGlintStar(ctx, gl.x, gl.y, gl.radius, gl.color, gl.t / gl.duration);
    }
    for (const cf of this.clashFlares) {
      drawClashFlare(ctx, cf.x, cf.y, cf.color, cf.t / cf.duration, cf.isPerfect);
    }

    // Slash Arcs & Shield Waves & Whirlwinds
    for (const sl of this.slashes) {
      drawSlashArc(ctx, sl.x, sl.y, sl.facing, sl.radius, sl.t / sl.duration, sl.color, sl.isCrit, sl.style ?? 'sweep');
    }
    for (const sw of this.shieldWaves) {
      drawShieldWave(ctx, sw.x, sw.y, sw.facing, sw.t / sw.duration);
    }
    for (const wh of this.whirlwinds) {
      drawBloodWhirlwind(ctx, wh.x, this.groundY, wh.t / wh.duration);
    }

    // Sky Lightning Bolts, Frost Spikes, Falling Blades & Arcane Meteors
    for (const lt of this.lightnings) {
      drawLightningBolt(ctx, lt.x, this.groundY, lt.t / lt.duration, lt.strike ?? 0);
    }
    for (const fn of this.frostNovas) {
      drawFrostSpikes(ctx, fn.x, this.groundY, fn.t / fn.duration);
    }
    for (const fb of this.fallingBlades) {
      drawFallingBlade(ctx, fb.x, fb.y, fb.rot);
    }
    for (const mt of this.meteors) {
      drawArcaneMeteor(ctx, mt.x, mt.y, mt.radius);
    }

    // Cannon Muzzle Blasts & Shrapnel
    for (const cb of this.cannonBlasts) {
      drawCannonBlast(ctx, cb.x, cb.y, cb.facing, cb.t / cb.duration);
    }

    // Flying Weapons, Arrows, Fireballs, Frost Orbs, Arcane Bolts, Chakrams
    for (const fo of this.flyingObjects) {
      if (fo.kind === 'fireball') {
        drawFireball(ctx, fo.x, fo.y, 20, fo.facing);
      } else if (fo.kind === 'frost_orb') {
        drawFrostOrb(ctx, fo.x, fo.y, 20);
      } else if (fo.kind === 'arcane_bolt') {
        drawArcaneBolt(ctx, fo.x, fo.y, fo.facing, fo.tint ?? '#A855F7', 19);
      } else if (fo.kind === 'chakram') {
        drawChakram(ctx, fo.x, fo.y, fo.rot);
      } else if (fo.kind === 'arrow') {
        drawArrow(ctx, fo.x, fo.y, fo.facing, fo.tint ?? '#C83E25');
      } else if (fo.weaponId) {
        ctx.save();
        ctx.translate(fo.x, fo.y);
        ctx.rotate(fo.rot);
        drawWeapon(ctx, fo.weaponId, 1.0, 0);
        ctx.restore();
      }
    }

    // Curved Lifesteal / Vampirism Drain Orbs flying back to the attacker
    for (const orb of this.drainOrbs) {
      if (orb.t < 0) continue;
      const u = Math.min(1, orb.t / orb.duration);
      const inv = 1 - u;
      const ox = inv * inv * orb.x0 + 2 * inv * u * ((orb.x0 + orb.x1) * 0.5) + u * u * orb.x1;
      const oy = inv * inv * orb.y0 + 2 * inv * u * orb.cpY + u * u * orb.y1;
      drawDrainOrb(ctx, ox, oy, orb.color, 7.5 * (1 - u * 0.35));
    }

    // Pooled Particles
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      if (p.kind === 'dust') {
        drawInkPuff(ctx, p.size * 0.85, p.color, undefined, 1.8);
      } else if (p.kind === 'ember' || p.kind === 'spark') {
        const speed = Math.hypot(p.vx, p.vy);
        const stretch = Math.min(3.2, 1.55 + speed / 260);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        drawInkSpark(ctx, p.size * stretch, Math.max(1.6, p.size * 0.5), p.color);
      } else if (p.kind === 'star') {
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#2A1810';
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const a = (k * Math.PI * 2) / 5;
          ctx.lineTo(Math.cos(a) * p.size, Math.sin(a) * p.size);
          ctx.lineTo(Math.cos(a + Math.PI / 5) * p.size * 0.42, Math.sin(a + Math.PI / 5) * p.size * 0.42);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'confetti') {
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.7, -p.size * 0.4, p.size * 1.4, p.size * 0.8);
      } else {
        // soin : petite croix cerclée d'encre
        const s = p.size * 0.7;
        const cross = new Path2D('M' + -s / 3 + ' ' + -s + 'h' + (2 * s) / 3 + 'v' + (2 * s) / 3 + 'h' + (2 * s) / 3 + 'v' + (2 * s) / 3 + 'h' + (-2 * s) / 3 + 'v' + (2 * s) / 3 + 'h' + (-2 * s) / 3 + 'v' + (-2 * s) / 3 + 'h' + (-2 * s) / 3 + 'v' + (-2 * s) / 3 + 'h' + (2 * s) / 3 + 'z');
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#2A1810';
        ctx.stroke(cross);
        ctx.fillStyle = p.color;
        ctx.fill(cross);
      }
      ctx.restore();
    }

    // Bulle d'annonce du coup qui arrive
    if (this.callout) {
      const c = this.callout;
      const pose = c.side === 'left' ? this.leftPose : this.rightPose;
      const head = inkHeadTop(pose);
      const k = Math.max(0, Math.min(1, c.t / 0.14, (c.dur - c.t) / 0.22));
      const viewHalf = canvasW / 2 / worldScale;
      const margin = 95;
      const cx = Math.min(dynamicCenterX + viewHalf - margin, Math.max(dynamicCenterX - viewHalf + margin, pose.x));
      ctx.save();
      ctx.translate(cx, (head ? head.y : this.groundY - 170) - 18);
      drawCallout(ctx, c.text, c.color, k);
      ctx.restore();
    }

    // Floating Comic Popups
    for (const ft of this.floatingTexts) {
      const progress = 1 - ft.life / ft.maxLife;
      const pop =
        progress < 0.16 ? 0.6 + (progress / 0.16) * 0.65 : 1.25 - Math.min(0.25, (progress - 0.16) * 0.5);
      const alpha = ft.life < 0.28 ? ft.life / 0.28 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      // Garde le texte dans le cadre visible (écrans étroits : la caméra rogne les côtés)
      const k = ft.scale * pop;
      ctx.font = '800 24px "Bricolage Grotesque", sans-serif';
      const halfW = (ctx.measureText(ft.text).width / 2 + 6) * k;
      const viewHalf = canvasW / 2 / worldScale;
      const minX = dynamicCenterX - viewHalf + halfW + 4 / worldScale;
      const maxX = dynamicCenterX + viewHalf - halfW - 4 / worldScale;
      const tx = minX > maxX ? dynamicCenterX : Math.min(maxX, Math.max(minX, ft.x));
      ctx.translate(tx, ft.y);
      ctx.scale(k, k);
      drawInkText(ctx, ft.text, ft.color, 24);
      ctx.restore();
    }

    ctx.restore();

    // Warm impact flash on lethal finisher
    if (this.finisherFlashAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 248, 225, ${this.finisherFlashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, canvasW, canvasH);
      ctx.restore();
    }

    // Screen-space anime impact speed lines on Crit / Furie / Execution / Séisme / KO Finisher
    if (this.speedLineAlpha > 0.02) {
      drawSpeedLines(ctx, canvasW, canvasH, this.speedLineAlpha, this.speedLineColor);
    }

    // Cinematic Letterbox Bars during Slow-Mo KO & Finisher
    if (this.koLetterboxAlpha > 0.02) {
      const barH = Math.min(38, canvasH * 0.085) * this.koLetterboxAlpha;
      ctx.save();
      ctx.fillStyle = '#0F0A07';
      ctx.fillRect(0, 0, canvasW, barH);
      ctx.fillRect(0, canvasH - barH, canvasW, barH);
      ctx.fillStyle = '#E6A229';
      ctx.globalAlpha = 0.72 * this.koLetterboxAlpha;
      ctx.fillRect(0, barH - 2, canvasW, 2);
      ctx.fillRect(0, canvasH - barH, canvasW, 2);
      ctx.restore();
    }

    // Slanted comic-book Technique Cut-In Banner in the upper sky (never covers fighters)
    if (this.cutInBanner) {
      drawCutInBanner(
        ctx,
        canvasW,
        this.cutInBanner.title,
        this.cutInBanner.subtitle,
        this.cutInBanner.color,
        this.cutInBanner.t / this.cutInBanner.duration
      );
    }
    // les autres écrans dessinent dans la cour
    setInkScene('cour');
    setInkShadow('rgba(80,45,20,.32)');
  }
}
