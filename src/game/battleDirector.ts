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
  drawChakram,
  drawClashFlare,
  drawCutInBanner,
  drawDrop,
  drawFallingBlade,
  drawFireball,
  drawIceShard,
  drawFrostSpikes,
  drawGlintStar,
  drawGroundDecal,
  drawImpactStarburst,
  drawLightningBolt,
  drawPet,
  drawPhase2Burst,
  drawShieldWave,
  drawSpeedLines,
  drawWeapon,
  FighterPose,
  PetPose,
} from './fighterArt';
import { computeActiveGearSets } from './gearSets';
import { inkQuality } from './ink/core';
import { drawCrowd } from './ink/crowd';
import { inkChest, inkFamily, inkHeadTop, inkStrike, inkWeaponTip, setInkShadow } from './ink/fighter';
import { fermerLot, Ghost, ouvrirLot, setInkFlat, takeGhosts } from './ink/finish';
import { calloutWidth, drawCallout, drawGroundWave, drawInkBoom, drawInkPuff, drawInkSpark, drawInkText, drawRelicGem, drawSurge } from './ink/fx';
import { damageHalfWidth, drawDamage, drawHit, drawImpactField, HitKind } from './ink/impact';
import { setInkScene } from './ink/palette';
import type { GripFamily } from './ink/rig';
import { hpPct, STORY } from './fightStory';
import { getPetLevel, getPetStage } from './pets';
import { PROPERTIES } from './properties';
import { soundEngine } from './soundEngine';
import type { Conduct } from './stances';

/** Même interface que le moteur sonore, sans rien jouer. */
const MUTE = new Proxy({}, { get: () => () => undefined }) as typeof soundEngine;

import { computeStageGroundLayout, frameFighters, poserDecor } from './stageLayout';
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
  /** nombre de dégâts : gros chiffres, intitulé au-dessus, état infligé en dessous ; il suit la victime dans son recul */
  dmg?: { label?: string; shade: string; px: number; tag?: string; tagColor?: string; side?: 'left' | 'right'; off?: number };
  vx?: number;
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

/** Éclat d'un coup qui porte (entaille, choc, percée…). */
interface ActiveHit {
  kind: HitKind;
  x: number;
  y: number;
  ang: number;
  size: number;
  color: string;
  t: number;
  duration: number;
  seed: number;
}
/** Image d'impact : tout se fige en silhouettes sur un aplat, le temps de quelques images. */
interface ImpactFrame {
  t: number;
  dur: number;
  lethal: boolean;
  x: number;
  y: number;
  accent: string;
  seed: number;
}
/** Élan donné par un coup : le corps part vite, puis freine. */
interface Knock {
  vx: number;
  vy: number;
  air: boolean;
}
/** Distance entre les deux corps au moment du coup, selon la longueur de l'arme. */
const STRIKE_GAP: Record<GripFamily, number> = {
  blade: 84, heavy: 90, pole: 120, twin: 72, fist: 60, bow: 62, staff: 92, book: 74, throw: 74, whip: 118, gun: 84, shieldw: 66,
};
const reducedMotion = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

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

/** Silhouette laissée derrière un combattant rapide. */
interface Afterimage {
  ghost: Ghost;
  alpha: number;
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
  /** « ia » : en mode Auto, le combattant choisit lui-même sa posture */
  playerConduct: Conduct;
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
/** Avancement du geste auquel la foudre frappe. */
const LIGHTNING_HITS = 0.36;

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
  private readonly groundY = 462;
  /** places des combattants : plus serrées sur téléphone (voir `render`) */
  private leftHomeX = 345;
  private rightHomeX = 655;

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
  private callout: { side: 'left' | 'right'; text: string; color: string; t: number; dur: number; above?: boolean; y?: number } | null = null;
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
  /** écart et milieu des deux combattants, lissés : la caméra les suit sans à-coup */
  private camSpan = 310;
  private camMid = 500;
  /** centre du cadre au dernier rendu, et l'instant de ce rendu */
  private camCenter = 500;
  private camAt = -1;
  /** vitesse de lecture demandée (×1, ×2…) : la caméra suit au même pas */
  private playSpeed = 1;
  /** Scène plus haute que large (téléphone) : mis à jour à chaque rendu. */
  private portraitStage = false;
  /**
   * Combat d'affiche (accueil) : `margin`, place gardée derrière chacun sur grand écran (240 : un familier entier) ;
   * `close`, les combattants se tiennent plus près, donc plus grands, même dans un cadre large.
   */
  public poster: { margin: number; close?: boolean } | null = null;
  /** le décor est chargé (une image figée doit l'attendre) */
  public get sceneReady(): boolean {
    return this.bgLoaded;
  }
  /** l'action en train de se jouer */
  public get playing(): CombatEvent | null {
    return this.activeEvent;
  }
  /** hauteur du monde visible en haut du cadre, sous les barres de vie (les textes ne la dépassent pas) */
  private viewTop = 0;
  /** place prise en haut de la scène par les barres de vie (pixels d'écran), suivie sans à-coup */
  private topInset = 0;
  private elapsed = 0;
  /** position de l'attaquant au départ de son action */
  private actX0 = 345;
  private knocks: Record<'left' | 'right', Knock> = { left: { vx: 0, vy: 0, air: false }, right: { vx: 0, vy: 0, air: false } };
  /** celui qui tremble pendant l'arrêt sur image */
  private hitVictim: 'left' | 'right' | null = null;
  private impactFrame: ImpactFrame | null = null;
  private lastImpactAt = -9;
  /** l'attaquant finit son geste pendant que l'autre tombe */
  private follow: { act: string; p0: number; dur: number; variant: number } | null = null;
  private koFeet = false;
  private ghostAt = 0;
  /** ferveur du public (0 à 1) : elle monte sur les coups critiques et les K.O. */
  private cheer = 0;

  private particles: PooledParticle[] = [];
  private particleCursor = 0;
  private ambientMotes: AmbientMote[] = [];
  private floatingTexts: FloatingText[] = [];
  private flyingObjects: FlyingObject[] = [];
  private hits: ActiveHit[] = [];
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
  /** plus gros retard de chaque camp depuis qu'il est passé derrière, en points de PV */
  private worstDeficit = { left: 0, right: 0 };
  /** 0 : rien ; au-dessus, un combattant ne tient plus qu'à un fil (1 : presque à terre) */
  private brink = 0;
  private heartTimer = 0;
  private cutInBanner: { title: string; subtitle: string; color: string; t: number; duration: number } | null = null;
  private arenaDimAlpha = 0;
  private koLetterboxAlpha = 0;
  private koLandingBurstFired = false;
  /** panoplies complètes, annoncées à l'entrée */
  private fullSets: { x: number; name: string; color: string }[] = [];
  private speedLineAlpha = 0;
  private speedLineColor = '#FACC15';

  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;

  private onHudUpdate: (snap: BattleHudSnapshot) => void;
  private onComplete: () => void;

  /** combat de démonstration : aucun son */
  public silent = false;
  private get snd(): typeof soundEngine {
    return this.silent ? MUTE : soundEngine;
  }

  constructor(
    playerBrute: Brute,
    opponentBrute: Brute,
    arenaId: ArenaId,
    seed: number,
    onHudUpdate: (snap: BattleHudSnapshot) => void,
    onComplete: () => void,
    session = new CombatSession(playerBrute, opponentBrute, arenaId, seed)
  ) {
    this.arenaId = arenaId;
    this.session = session;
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
    this.leftStatus = this.session.snapshotStatus(this.session.left);
    this.rightStatus = this.session.snapshotStatus(this.session.right);

    // Start slightly outside home spots for dramatic entrance leap onto the arena sand
    this.leftPose = this.createInitialPose(this.leftHomeX - 210, 1);
    this.rightPose = this.createInitialPose(this.rightHomeX + 210, -1);
    this.leftPose.classId = getBruteCombatClass(this.session.left.brute).id;
    this.rightPose.classId = getBruteCombatClass(this.session.right.brute).id;
    for (const side of ['left', 'right'] as const) {
      const full = computeActiveGearSets(this.session[side].brute).find((s) => s.equippedCount >= 6);
      if (full) this.fullSets.push({ x: side === 'left' ? this.leftHomeX : this.rightHomeX, name: full.set.shortName, color: full.set.accentColor });
    }
    this.leftPetPose = this.createInitialPetPose(this.leftHomeX - 360, 1, this.session.left.petId !== null);
    this.rightPetPose = this.createInitialPetPose(this.rightHomeX + 360, -1, this.session.right.petId !== null);
    for (const side of ['left', 'right'] as const) {
      const f = this.session[side];
      if (f.petId) this.petPoseOf(side).stage = getPetStage(getPetLevel(f.brute, f.petId));
    }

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
      t: 0,
      ko: 0,
      hurt: 0,
      stage: 0,
    };
  }
  private poseOf(side: 'left' | 'right'): FighterPose {
    return side === 'left' ? this.leftPose : this.rightPose;
  }
  private petPoseOf(side: 'left' | 'right'): PetPose {
    return side === 'left' ? this.leftPetPose : this.rightPetPose;
  }
  private homeOf(side: 'left' | 'right'): number {
    return side === 'left' ? this.leftHomeX : this.rightHomeX;
  }

  /** Éclat d'un coup. `dir` : sens de l'attaque ; `deg` : 0 = droit devant, positif vers le bas. */
  private hit(kind: HitKind, x: number, y: number, dir: number, deg: number, size: number, color: string, duration = 0.24): void {
    const a = (deg * Math.PI) / 180;
    this.hits.push({ kind, x, y, ang: dir >= 0 ? a : Math.PI - a, size, color, t: 0, duration, seed: this.hits.length * 31 + Math.floor(this.elapsed * 60) });
  }
  /** Sillage : une silhouette teintée toutes les trois images environ. */
  private ghostTrail(pose: FighterPose, color: string, every = 0.036): void {
    if (this.elapsed - this.ghostAt < every) return;
    this.ghostAt = this.elapsed;
    pose.ghost = color;
  }
  private flashImpact(x: number, y: number, accent: string, lethal: boolean): void {
    if (reducedMotion || inkQuality() === 'low') return;
    if (!lethal && this.elapsed - this.lastImpactAt < 1.1) return;
    this.lastImpactAt = this.elapsed;
    this.impactFrame = { t: 0, dur: lethal ? 0.15 : 0.062, lethal, x, y, accent, seed: Math.floor(this.elapsed * 997) };
  }
  /** Projection : le corps part de `dist` unités puis revient ; `up` : décolle du sol. */
  private knock(side: 'left' | 'right', dir: number, dist: number, up = 0): void {
    const k = this.knocks[side];
    k.vx = dir * dist * 21;
    if (up > 0) {
      k.vy = up;
      k.air = true;
    }
  }
  private stepKnocks(simDt: number): void {
    for (const side of ['left', 'right'] as const) {
      const k = this.knocks[side];
      const pose = this.poseOf(side);
      if (Math.abs(k.vx) > 1) {
        const home = this.homeOf(side);
        pose.x = Math.max(home - 100, Math.min(home + 100, pose.x + k.vx * simDt));
        k.vx *= Math.exp(-12 * simDt);
      } else k.vx = 0;
      if (k.air) {
        pose.y += k.vy * simDt;
        k.vy -= 1700 * simDt;
        if (pose.y <= 0) {
          pose.y = 0;
          k.air = false;
          k.vy = 0;
          pose.scaleX = 1.05;
          pose.scaleY = 0.95;
          this.spawnDust(pose.x, 3);
        }
      }
    }
  }
  /** Temps de vol calculé pour toucher la cible pile à l'instant du choc. */
  private shot(x0: number, y0: number, x1: number, y1: number, flight: number): { x: number; y: number; vx: number; vy: number; life: number } {
    const f = Math.max(0.06, flight);
    return { x: x0, y: y0, vx: (x1 - x0) / f, vy: (y1 - y0) / f, life: f };
  }

  public performManualAction(action: ManualAction): boolean {
    if (this.session.finished || !this.session.awaitingPlayerInput) return false;
    const emitted = this.session.executeManualAction(action);
    if (emitted.length === 0) return false;
    this.eventQueue.push(...emitted);
    this.emitHud();
    return true;
  }

  public setPlayerStance(stance: Conduct): void {
    if (this.session.finished) return;
    this.session.setPlayerStance(stance);
    this.snd.playClick();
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
    this.snd.playFurie();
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
        this.addFloatingText(this.leftPose.x, this.groundY - 148, 'TROP TÔT !', '#F87171', 0.95);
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
    this.snd.playParryPerfect();
    this.skyFlashColor = '253, 224, 71';
    this.skyFlashAlpha = 0.35;
    this.hitstopTimer = 0.11;
    this.hitVictim = 'right';
    this.cheer = Math.max(this.cheer, 0.7);
    this.leftPose.react = 'block';
    this.leftPose.reactAt = this.leftPose.breath;
    this.leftPose.scaleX = 1.06;
    this.leftPose.scaleY = 0.95;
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
      this.snd.playPostureBreak();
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
    const won = this.session.winner === 'left' ? 'left' : 'right';
    const lost = won === 'left' ? 'right' : 'left';
    this.poseOf(won).expression = 'victory';
    this.poseOf(won).act = undefined;
    this.poseOf(lost).expression = 'ko';
    this.poseOf(lost).koAngle = Math.PI / 2;
    for (const side of ['left', 'right'] as const) if (this.session[side].petId && this.session[side].petHp <= 0) this.petPoseOf(side).ko = 1;
    this.petPoseOf(won).howl = true;
    this.impactFrame = null;
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.brink = 0;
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
      playerConduct: this.session.playerConduct,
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

  /** Le moment de parer : l'éclat part du bouclier ou de la lame, sans rien dessiner autour du combattant. */
  private parryGlint(): void {
    const c = inkChest(this.leftPose);
    this.glintStars.push({ x: (c ? c.x : this.leftPose.x) + 30, y: (c ? c.y : this.groundY - 84) - 6, radius: 46, color: '#FFD54A', t: 0, duration: 0.3 });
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
      if (!o.minor && !o.dmg && o.maxLife - o.life < 0.55 && Math.abs(o.x - x) < 120) lane++;
    }
    // Près d'un combattant, le texte se pose au-dessus de sa tête, jamais sur son visage.
    for (const pose of [this.leftPose, this.rightPose]) {
      const head = Math.abs(pose.x - x) < 60 && pose.koAngle === 0 ? inkHeadTop(pose) : null;
      if (head) y = Math.min(y, head.y - 16);
    }
    this.floatingTexts.push({
      x,
      y: y - Math.min(lane, 3) * 26,
      vy: -58,
      text,
      color,
      scale,
      life: 1.08,
      maxLife: 1.08,
    });
  }

  /** Nombre de dégâts : il jaillit dans le dos de la victime et suit son recul, jamais sur son visage. */
  private addDamage(
    x: number,
    y: number,
    dir: number,
    damage: number,
    share: number,
    color: string,
    shade: string,
    label?: string,
    big = false,
    side?: 'left' | 'right',
    tag?: [string, string]
  ): void {
    const recent = this.floatingTexts.filter((o) => o.dmg && o.maxLife - o.life < 0.4 && Math.abs(o.x - x) < 110).length;
    const px = 20 + 13 * Math.min(1, share * 3) + (big ? 4 : 0);
    const off = dir * ((side ? 40 : 20) + px * 0.3 * Math.max(2, String(damage).length) + recent * 12);
    this.floatingTexts.push({
      x: x + off,
      y: y - recent * 24,
      vx: side ? 0 : dir * 30,
      vy: -84,
      text: String(damage),
      color,
      scale: 1,
      life: 0.95,
      maxLife: 0.95,
      dmg: { label, shade, px, tag: tag?.[0], tagColor: tag?.[1], side, off },
    });
  }

  /** Petits dégâts (saignement, épines…) : plus discrets, et cumulés en un seul chiffre s'ils se suivent. */
  private addMinorText(x: number, y: number, label: string, amount: number, color: string, sign: '−' | '+' = '−'): void {
    const prev = this.floatingTexts.find((o) => o.minor === label && Math.abs(o.x - x) < 150 && o.life > 0.3);
    if (prev) {
      prev.amount = (prev.amount ?? 0) + amount;
      prev.text = `${label} ${sign}${prev.amount}`;
      prev.life = Math.max(prev.life, 0.85);
      return;
    }
    // au sol, sous les pieds : jamais sur le visage ni par-dessus les gros chiffres
    void y;
    const lane = this.floatingTexts.filter((o) => o.minor && Math.abs(o.x - x) < 90).length;
    this.floatingTexts.push({ x, y: this.groundY + 25 + lane * 15, vy: -3, text: `${label} ${sign}${amount}`, color, scale: 0.56, life: 1.1, maxLife: 1.1, minor: label, amount });
  }

  private petHomeX(side: 'left' | 'right'): number {
    // Sur téléphone, les familiers se rapprochent pour rester dans le cadre.
    const id = this.session[side].petId;
    const off = this.portraitStage ? 62 : id === 'ours' ? 136 : id === 'chien' ? 108 : 120;
    return side === 'left' ? this.leftHomeX - off : this.rightHomeX + off;
  }

  /** Les familiers reviennent à leur place après un coup reçu ou une attaque. */
  private settlePets(simDt: number): void {
    const ev = this.activeEvent;
    for (const side of ['left', 'right'] as const) {
      const pp = this.petPoseOf(side);
      const facing = (side === 'left' ? 1 : -1) as 1 | -1;
      pp.t = (pp.t ?? 0) + simDt;
      pp.hurt = Math.max(0, (pp.hurt ?? 0) - simDt * 2.4);
      pp.scaleX += (1 - pp.scaleX) * Math.min(1, simDt * 10);
      pp.scaleY += (1 - pp.scaleY) * Math.min(1, simDt * 10);
      if ((pp.ko ?? 0) > 0) {
        // hors de combat : il s'affaisse et reste couché là
        pp.ko = Math.min(1, pp.ko! + simDt / 0.75);
        pp.y = Math.max(0, pp.y - simDt * 260);
        pp.facing = facing;
        continue;
      }
      if (this.introTimer > 0) continue;
      if (ev && this.announceTimer <= 0) {
        if (ev.type === 'pet_attack' && ev.actor === side) continue;
        if (ev.targetIsPet && ev.target === side && !this.impactFired) {
          // il s'interpose devant son maître
          const front = this.homeOf(side) + facing * 52;
          pp.x += (front - pp.x) * Math.min(1, simDt * 11);
          pp.facing = facing;
          pp.y = Math.max(0, pp.y - simDt * 200);
          continue;
        }
      }
      const gap = this.petHomeX(side) - pp.x;
      const step = Math.sign(gap) * Math.min(Math.abs(gap), Math.max(60, Math.abs(gap) * 5) * simDt);
      pp.x += step;
      pp.facing = Math.abs(gap) > 24 && (pp.hurt ?? 0) <= 0 ? (Math.sign(gap) as 1 | -1) : facing;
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
    this.playSpeed = Math.max(1, speedMultiplier);
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    this.trauma = Math.max(0, this.trauma - dt * 2.1);
    this.skyFlashAlpha = Math.max(0, this.skyFlashAlpha - dt * 3.8);
    this.speedLineAlpha = Math.max(0, this.speedLineAlpha - dt * 2.8);
    this.cheer = Math.max(this.brink > 0 ? 0.35 : 0, this.cheer - dt * 0.45);
    if (this.brink > 0 && !this.session.awaitingPlayerInput && (this.heartTimer -= dt) <= 0) {
      this.heartTimer = 1.05 - this.brink * 0.4;
      this.snd.playHeartbeat(0.55 + this.brink * 0.45);
    }
    if (this.impactFrame && (this.impactFrame.t += dt) >= this.impactFrame.dur) this.impactFrame = null;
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
    const camK = Math.min(1, dt * 5.5);
    this.camSpan += (Math.abs(this.rightPose.x - this.leftPose.x) - this.camSpan) * camK;
    this.camMid += ((this.rightPose.x + this.leftPose.x) / 2 - this.camMid) * camK;

    this.updateEffects(simDt);
    this.stepKnocks(simDt);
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
      const hop = Math.sin(Math.min(1, prog) * Math.PI) * 46;
      this.leftPose.y = hop;
      this.rightPose.y = hop;
      this.leftPose.bodyLean = 0.22 * (1 - prog);
      this.rightPose.bodyLean = 0.22 * (1 - prog);
      // les familiers arrivent au galop, un peu après leur maître
      const run = 260 * (1 - this.easeOutCubic(Math.max(0, prog * 1.15 - 0.15)));
      this.leftPetPose.x = this.petHomeX('left') - run;
      this.rightPetPose.x = this.petHomeX('right') + run;
      this.leftPose.expression = 'fierce';
      this.rightPose.expression = 'fierce';
      if (this.introTimer === 0 && !this.introBannerAnnounced) {
        this.introBannerAnnounced = true;
        this.leftPose.y = 0;
        this.rightPose.y = 0;
        this.leftPose.scaleX = 1.08;
        this.leftPose.scaleY = 0.92;
        this.rightPose.scaleX = 1.08;
        this.rightPose.scaleY = 0.92;
        this.cheer = 0.6;
        this.leftPose.expression = 'idle';
        this.rightPose.expression = 'idle';
        this.spawnDust(this.leftHomeX, 7);
        this.spawnDust(this.rightHomeX, 7);
        this.spawnShockwave(this.leftHomeX, 65, ARENAS[this.arenaId].dustColor);
        this.spawnShockwave(this.rightHomeX, 65, ARENAS[this.arenaId].dustColor);
        // le premier coup attend que « COMBAT ! » se soit effacé : les deux textes ne se croisent pas
        this.floatingTexts.push({ x: 500, y: this.groundY - 128, vy: -24, text: 'COMBAT !', color: '#FACC15', scale: 1.5, life: 0.82, maxLife: 0.82 });
        this.eventGap = Math.max(this.eventGap, 0.7);
        // sous ses pieds : au-dessus de sa tête s'affiche déjà le nom de son premier coup
        for (const { x, name, color } of this.poster ? [] : this.fullSets) {
          this.floatingTexts.push({
            x,
            y: this.groundY + 27,
            vy: -2,
            text: `PANOPLIE ${name.toUpperCase()}`,
            color,
            scale: 0.6,
            life: 1.7,
            maxLife: 1.7,
            minor: 'panoplie',
          });
        }
        this.snd.playWhoosh(true);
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
      // Combat guidé : juste avant le choc, l'assaut reste suspendu tant que le joueur n'a pas paré.
      const held = this.session.waitsForParry && this.parryWindowOpen && this.parryWindowProgress <= 0.35;
      if (!held) this.updateActiveEvent(simDt);
    } else if (this.eventQueue.length > 0 && this.eventGap > 0 && this.eventQueue[0].type !== 'ko') {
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
          // Le début du tour a rendu du Mana (ou de l’Énergie) et de la Posture : le bandeau montre ce que l'on a vraiment.
          this.leftStatus = this.session.snapshotStatus(this.session.left);
          this.rightStatus = this.session.snapshotStatus(this.session.right);
          this.displayLeftPosture = this.session.left.posture;
          this.displayRightPosture = this.session.right.posture;
          this.lastMessage = 'Choisissez votre action !';
          this.emitHud();
        }
      }
    } else {
      // Fin du combat : le vainqueur se campe, lève son arme, son familier hurle.
      const won = this.session.winner === 'left' ? 'left' : 'right';
      const winnerPose = this.poseOf(won);
      const loserPose = this.poseOf(won === 'left' ? 'right' : 'left');
      const wt = this.finishHoldTimer;
      winnerPose.expression = 'victory';
      winnerPose.act = undefined;
      winnerPose.y = Math.max(0, winnerPose.y - dt * 300);
      if (wt > 0.2) this.petPoseOf(won).howl = true;
      if (wt >= 0.45 && !this.victoryRaised) {
        this.victoryRaised = true;
        this.cheer = 1;
        const tip = inkWeaponTip(winnerPose);
        this.glintStars.push({ x: tip ? tip.x : winnerPose.x, y: tip ? tip.y : this.groundY - 160, radius: 40, color: '#FACC15', t: 0, duration: 0.5 });
        this.spawnBurst(winnerPose.x, this.groundY - 170, 26, '#FACC15', 'confetti');
        this.spawnBurst(winnerPose.x, this.groundY - 190, 14, '#E4483A', 'confetti');
        winnerPose.scaleX = 0.96;
        winnerPose.scaleY = 1.05;
        this.snd.playRelicPickup();
      }
      // Le vaincu est allongé vers l’extérieur : on cadre le milieu de son corps, puis on se resserre sur le vainqueur.
      const loserBodyX = loserPose.x - loserPose.facing * 60;
      const onWinner = Math.min(1, Math.max(0, (wt - 0.45) / 0.6));
      const ease = onWinner * onWinner * (3 - 2 * onWinner);
      this.camTargetZoom = this.portraitStage ? 0.96 + 0.14 * ease : 1.06 + 0.16 * ease;
      this.camTargetX = (winnerPose.x + loserBodyX) * 0.5 * (1 - ease) + (winnerPose.x * 0.78 + loserBodyX * 0.22) * ease;
      this.finishHoldTimer += dt;
      if (this.finishHoldTimer > 2.1 && !this.battleOverAnnounced) {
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

  /** Projectile parti de l'arme, réglé pour toucher `targetX` après `flight` secondes, à `h` unités du sol. */
  private aimed(pose: FighterPose, dir: number, targetX: number, flight: number, h = 80) {
    const o = this.castFrom(pose, dir, 1);
    return this.shot(o.x, o.y, targetX, this.groundY - h, flight);
  }
  /** Élan d'un assaut : il démarre, file, puis arrive en freinant sur sa cible. */
  private dash(t: number): number {
    const u = Math.min(1, Math.max(0, t));
    return u < 0.42 ? (u * u) / 0.42 : 1 - ((1 - u) * (1 - u)) / 0.58;
  }
  /** Retour en garde : un bond souple en arrière. */
  private stepBack(pose: FighterPose, from: number, home: number, t: number, hop = 18): void {
    const u = Math.min(1, Math.max(0, t));
    const e = u * u * (3 - 2 * u);
    pose.x = from + (home - from) * e;
    pose.y = Math.sin(e * Math.PI) * hop;
  }

  /** Résout le style visuel, l'élément et la teinte propres à chaque arme et attaque. */
  private resolveWeaponProfile(weaponId: WeaponId | null | undefined, ev: CombatEvent): {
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
    // le geste suit la façon dont l'arme se tient (la même que sur le dessin)
    const geste = inkFamily(weaponId);
    const isUnarmedOrFist = !w || geste === 'fist';
    const isCannon = vk === 'canon_mitraille' || weaponId === 'canon_mitraille';
    const isShield = w?.type === 'shield' || vk === 'bouclier_pique';
    const isWhip = w?.type === 'whip' || vk === 'fouet' || vk === 'kusarigama';
    // une faux se tient comme une arme d'hast, mais elle fauche au lieu de piquer
    const isPolearm = geste === 'pole' || (geste !== 'heavy' && (w?.type === 'polearm' || fam === 'polearm'));
    const isBlunt = w?.type === 'blunt' || fam === 'blunt';
    const isArcane = w?.type === 'arcane' || vk === 'faux_ombre' || vk === 'faux_cristal';
    const isTwin = Boolean(w?.guaranteedDouble) || geste === 'twin' || Boolean(weaponId?.includes('dague'));

    let element: 'fire' | 'frost' | 'poison' | 'bleed' | 'lightning' | 'arcane' | 'blood' | 'none' = 'none';
    if (ev.fxTint === 'frost' || ev.statusApplied === 'frost' || w?.inflictsFrost) element = 'frost';
    else if (ev.fxTint === 'poison' || ev.statusApplied === 'poison' || w?.inflictsPoison) element = 'poison';
    else if (ev.fxTint === 'blood' || (w?.lifestealRatio && w.lifestealRatio > 0)) element = 'blood';
    else if (ev.statusApplied === 'burn' || w?.inflictsBurn) element = 'fire';
    else if (ev.statusApplied === 'bleed' || w?.inflictsBleed) element = 'bleed';
    else if (ev.statusApplied === 'stun' || w?.inflictsStun) element = 'lightning';
    else if (ev.fxTint === 'arcane' || isArcane) element = 'arcane';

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
    this.follow = null;
    const doer = this.poseOf(ev.actor);
    this.actX0 = doer.x;
    if (ev.type !== 'pet_attack' && ev.type !== 'dot_tick' && ev.type !== 'ko') {
      // le geste varie d'un tour à l'autre, et prend de l'ampleur sur un coup critique ou fatal
      doer.actSeed = ev.id;
      doer.actBig = ev.isCrit || this.isLethal(ev);
    }
    this.beginAnnounce(ev);

    const canOpenParry =
      combatMode === 'manual' &&
      this.session.parryable &&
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
      if (ev.type === 'draw_weapon') this.snd.playClick();
    } else if (ev.type === 'guard' || ev.type === 'aegis' || ev.type === 'feint' || ev.type === 'use_item' || ev.type === 'mana_barrier') {
      this.eventDuration = 0.58;
    } else if (ev.type === 'relic_pickup') {
      this.eventDuration = 0.64;
    } else if (isBossPhase2) {
      this.eventDuration = 1.12;
      const actorBrute = ev.actor === 'left' ? this.session.left.brute : this.session.right.brute;
      const actorPose = ev.actor === 'left' ? this.leftPose : this.rightPose;
      const col = ev.fxColor ?? '#F59E0B';
      this.snd.playClassSpecial();
      this.glintStars.push({
        x: actorPose.x,
        y: this.groundY - 122,
        radius: 48,
        color: col,
        t: 0,
        duration: 0.45,
      });
      this.cutInBanner = {
        title: `${(ev.fxLabel ?? 'PHASE 2').toUpperCase()} !`,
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
      const actorCls = getBruteCombatClass(ev.actor === 'left' ? this.session.left.brute : this.session.right.brute);
      const actorPose = ev.actor === 'left' ? this.leftPose : this.rightPose;
      if (ev.type === 'class_special') this.snd.playClassSpecial();
      this.glintStars.push({
        x: actorPose.x,
        y: this.groundY - 118,
        radius: 40,
        color: actorCls.auraColor,
        t: 0,
        duration: 0.34,
      });
      this.arenaDimAlpha = 0.3;
    } else if (ev.type === 'fireball' || ev.type === 'arrow') {
      this.eventDuration = 0.72;
    } else if (ev.type === 'execution') {
      this.eventDuration = 0.96;
      this.skyFlashColor = '239, 68, 68';
      this.skyFlashAlpha = 0.35;
    } else if (ev.type === 'furie' || ev.type === 'heavy_attack') {
      this.eventDuration = canOpenParry ? 1.05 : 0.94;
    } else if (ev.type === 'ko') {
      this.eventDuration = 1.15;
    } else if (ev.type === 'pet_attack') {
      this.eventDuration = 1.15;
    } else if (ev.comboIndex > 1) {
      this.eventDuration = 0.54;
    } else {
      this.eventDuration = canOpenParry ? 0.92 : 0.82;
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
      this.snd.playWhoosh(
        ev.type === 'furie' ||
          ev.type === 'execution' ||
          ev.type === 'heavy_attack' ||
          ev.type === 'shield_charge' ||
          ev.type === 'blood_whirl' ||
          ev.isCrit
      );
      const actorPose = ev.actor === 'left' ? this.leftPose : this.rightPose;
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
        const tip = inkWeaponTip(actorPose);
        const near = !!tip && Math.abs(tip.x - actorPose.x) < 170;
        this.glintStars.push({
          x: near ? tip!.x : actorPose.x + actorDir * 24,
          y: near ? tip!.y : this.groundY - 112,
          radius: ev.type === 'execution' || ev.type === 'furie' ? 38 : 26,
          color: ev.type === 'execution' ? '#EF4444' : ev.type === 'furie' ? '#FB923C' : '#FACC15',
          t: 0,
          duration: 0.3,
        });
      }

      // Coup majeur : la lumière baisse sur l'arène (son nom est déjà dans la bulle)
      if (ev.type === 'execution' || ev.type === 'furie' || ev.type === 'shield_charge' || ev.type === 'blood_whirl') {
        this.arenaDimAlpha = 0.28;
      }

      if (ev.type === 'furie' || ev.type === 'execution' || ev.type === 'heavy_attack' || ev.type === 'shield_charge') {
        actorPose.scaleX = 1.07;
        actorPose.scaleY = 0.93;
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
    pose.scaleX = 1.05;
    pose.scaleY = 0.95;
    pose.expression = 'fierce';
  }
  /** Ce coup met-il l'adversaire K.O. ? */
  private isLethal(ev: CombatEvent): boolean {
    const next = this.eventQueue[0];
    return !ev.targetIsPet && !!next && next.type === 'ko' && next.target === ev.target;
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
    this.actX0 = this.poseOf(ev.actor).x;
    if (ev.type === 'lightning') {
      const target = ev.target === 'left' ? this.leftPose : this.rightPose;
      // le nuage se forme pendant le geste, et l'éclair tombe à l'instant même où le coup porte
      const fall = Math.max(0.05, (LIGHTNING_HITS - this.announcedP) * this.eventDuration - 0.02);
      this.lightnings.push({ x: target.x, t: 0, duration: fall + 0.45, strike: fall / (fall + 0.45) });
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
    /** ce que vise vraiment le coup : l'adversaire, ou son familier qui s'interpose */
    const victimX = ev.targetIsPet ? this.petPoseOf(ev.target).x : defenderPose.x;
    if (ev.type !== 'dot_tick' && ev.type !== 'pet_attack' && ev.type !== 'ko') {
      attackerPose.act = ev.type;
      attackerPose.actP = p;
      attackerPose.actVar = ev.comboIndex;
    }
    if ((ev.type === 'shield_charge' || ev.type === 'blood_whirl' || ev.type === 'shadow_step') && p > 0.15 && p < 0.75) {
      this.camTargetZoom = Math.max(this.camTargetZoom, this.portraitStage ? 1.05 : 1.12);
      this.camTargetX = (attackerPose.x + defenderPose.x) * 0.5;
    }

    if (ev.type === 'dot_tick') {
      if (!this.impactFired && p >= 0.35) {
        this.impactFired = true;
        if (ev.damage > 0) {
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
        }
        if (ev.heal) {
          // Siphon rend des PV à celui qui a posé l'état ; Récupération, à celui dont le tour commence.
          this.spawnBurst(attackerPose.x, this.groundY - 66, 7, '#34D399', 'heal');
          this.addMinorText(attackerPose.x, this.groundY - 132, ev.damage > 0 ? 'SIPHON' : 'RÉCUPÉRATION', ev.heal, '#4ADE80', '+');
        }
        this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'use_item') {
      attackerPose.expression = 'victory';
      attackerPose.scaleX = 1 + Math.sin(p * Math.PI) * 0.12;
      attackerPose.scaleY = 1 - Math.sin(p * Math.PI) * 0.08;
      if (!this.impactFired && p >= 0.36) {
        this.impactFired = true;
        this.snd.playRelicPickup();
        const isHeal = ev.consumableId === 'potion_soin';
        const isFurie = ev.consumableId === 'elixir_furie';
        const col = isHeal ? '#34D399' : isFurie ? '#FB923C' : '#4ADE80';
        const label = isHeal
          ? `+${ev.heal ?? 0} PV !`
          : isFurie
          ? '+50 FURIE !'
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
        this.snd.playShield();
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
      attackerPose.y = Math.sin(p * Math.PI) * 26;
      attackerPose.x = attackerHome - dir * Math.sin(p * Math.PI) * 42;
      if (p > 0.1 && p < 0.7) this.ghostTrail(attackerPose, '#06B6D4');
      if (!this.impactFired && p >= 0.35) {
        this.impactFired = true;
        this.snd.playDodge();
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
        this.snd.playRelicPickup();
        const rColor =
          ev.relicKind === 'vitality' ? '#34D399' : ev.relicKind === 'rage' ? '#FB923C' : '#FACC15';
        const rText =
          ev.relicKind === 'vitality'
            ? `+${ev.heal ?? 0} PV !`
            : ev.relicKind === 'rage'
            ? '+45 FURIE !'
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
        this.snd.playHeal();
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
          this.snd.playQuake();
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
          if (ev.heal) this.addFloatingText(attackerPose.x, this.groundY - 125, `+${ev.heal} PV`, '#34D399', 1.1);
        } else {
          if (ev.heal) this.snd.playHeal();
          else this.snd.playRelicPickup();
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
        this.snd.playLightning();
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
      if (!this.impactFired && p >= 0.4) {
        this.impactFired = true;
        this.snd.playFurie();
        this.addTrauma(0.45);
        this.cheer = Math.max(this.cheer, 0.55);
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
        this.snd.playWhoosh(true);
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
      if (!this.impactFired && p >= LIGHTNING_HITS) {
        this.snd.playLightning();
        this.skyFlashColor = '186, 230, 253';
        this.skyFlashAlpha = 0.55;
        this.spawnShockwave(defenderPose.x, 120, '#38BDF8');
        this.groundDecals.push({ x: defenderPose.x, kind: 'scorch', alpha: 0.72, scale: 1 });
        this.fireImpact(ev, defenderPose, dir);
      }
    } else if (ev.type === 'frost_nova') {
      attackerPose.expression = 'fierce';
      attackerPose.y = 0;
      if (!this.impactFired && p >= 0.34) {
        this.snd.playFrost();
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
        this.snd.playWhoosh(true);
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
        this.hit('cut', defenderPose.x - 20, this.groundY - 84, 1, 82, 66, '#DCE6F2', 0.26);
        this.hit('cut', defenderPose.x + 18, this.groundY - 66, 1, 98, 72, '#DCE6F2', 0.3);
        this.spawnShockwave(defenderPose.x, 115, '#E2E8F0');
        this.fireImpact(ev, defenderPose, dir);
      }
    } else if (ev.type === 'quake') {
      attackerPose.expression = 'fierce';
      // le saut est dans l'animation elle-même
      attackerPose.y = 0;
      if (!this.impactFired && p >= 0.5) {
        this.snd.playQuake();
        this.speedLineColor = '#F59E0B';
        this.speedLineAlpha = 0.85;
        this.hit('crush', attackerPose.x + dir * 58, this.groundY - 16, dir, 80, 74, '#F59E0B', 0.3);
        this.spawnShockwave(attackerPose.x, 155, '#D97706');
        this.spawnShockwave(defenderPose.x, 130, '#F59E0B');
        this.groundDecals.push({ x: attackerPose.x + dir * 24, kind: 'crack', alpha: 0.85, scale: 1.25 });
        this.groundDecals.push({ x: defenderPose.x, kind: 'crack', alpha: 0.78, scale: 1.05 });
        this.spawnDust(attackerPose.x, 12);
        this.spawnDust(defenderPose.x, 10);
        this.fireImpact(ev, defenderPose, dir);
      }
    } else if (ev.type === 'mana_barrier') {
      attackerPose.expression = 'fierce';
      if (!this.impactFired && p >= 0.36) {
        this.impactFired = true;
        this.snd.playShield();
        this.skyFlashColor = '125, 211, 252';
        this.skyFlashAlpha = 0.25;
        this.spawnShockwave(attackerPose.x, 115, '#38BDF8');
        this.spawnBurst(attackerPose.x, this.groundY - 70, 22, '#7DD3FC', 'star');
        this.addFloatingText(attackerPose.x, this.groundY - 148, 'BARRIÈRE DE MANA !', '#7DD3FC', 1.2);
        this.syncHudFromEvent(ev);
      }
    } else if (ev.type === 'shield_charge') {
      attackerPose.expression = 'fierce';
      const strikeX = defenderHome - dir * 62;
      if (p < 0.42) {
        attackerPose.x = this.actX0 + (strikeX - this.actX0) * this.dash(p / 0.42);
        if (p > 0.08) this.ghostTrail(attackerPose, '#F59E0B');
        if (Math.random() < 0.35) this.spawnDust(attackerPose.x - dir * 16, 1);
      } else if (p < 0.62) {
        attackerPose.x = strikeX;
        if (!this.impactFired) {
          this.hit('crush', defenderPose.x - dir * 18, this.groundY - 78, dir, 0, 92, '#FACC15', 0.3);
          this.snd.playShield();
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
        this.stepBack(attackerPose, strikeX, attackerHome, (p - 0.62) / 0.38);
      }
    } else if (ev.type === 'blood_whirl') {
      attackerPose.expression = 'fierce';
      const strikeX = defenderHome - dir * 70;
      if (this.parryEligibleEvent && !this.impactFired && this.announceTimer <= 0 && this.parryLockoutTimer <= 0) {
        const winStart = 0.14;
        const winEnd = 0.425;
        const inWindow = p >= winStart && p < winEnd;
        const nextProgress = inWindow ? Math.max(0, Math.min(1, 1 - (p - winStart) / (winEnd - winStart))) : 0;
        if (inWindow !== this.parryWindowOpen || Math.abs(nextProgress - this.parryWindowProgress) > 0.04) {
          if (inWindow && !this.parryWindowOpen) this.parryGlint();
          this.parryWindowOpen = inWindow;
          this.parryWindowProgress = nextProgress;
          this.emitHud();
        }
      }

      if (p < 0.36) {
        const t = p / 0.36;
        attackerPose.x = this.actX0 + (strikeX - this.actX0) * this.dash(t);
        attackerPose.y = Math.sin(t * Math.PI) * 22;
        if (p > 0.08) this.ghostTrail(attackerPose, '#DC2626');
      } else if (p < 0.66) {
        attackerPose.x = strikeX + dir * ((p - 0.36) / 0.3) * 16;
        attackerPose.y = 0;
        this.ghostTrail(attackerPose, '#DC2626', 0.05);
        if (!this.impactFired) {
          this.hit('cut', defenderPose.x - dir * 12, this.groundY - 96, dir, 8, 86, '#EF4444', 0.26);
          this.hit('cut', defenderPose.x - dir * 8, this.groundY - 58, dir, -10, 80, '#DC2626', 0.32);
          this.whirlwinds.push({ x: defenderPose.x, t: 0, duration: 0.44 });
          this.speedLineColor = '#EF4444';
          this.speedLineAlpha = 0.82;
          this.spawnShockwave(defenderPose.x, 140, '#DC2626');
          this.spawnBurst(defenderPose.x, this.groundY - 68, 26, '#EF4444', 'spark');
          this.fireImpact(ev, defenderPose, dir);
        }
      } else {
        this.stepBack(attackerPose, strikeX + dir * 16, attackerHome, (p - 0.66) / 0.34);
      }
    } else if (ev.type === 'arrow_volley') {
      attackerPose.expression = 'fierce';
      if (p < 0.42) {
        const t = p / 0.42;
        // Acrobatic backflip leap firing 3 emerald arrows!
        attackerPose.y = Math.sin(t * Math.PI) * 66;
        attackerPose.x = attackerHome - dir * Math.sin(t * Math.PI) * 34;
        if (t >= 0.25 && !this.flyingObjects.some((f) => f.kind === 'arrow')) {
          this.snd.playArrow();
          const tip = this.castFrom(attackerPose, dir, 0.3);
          for (let a = 0; a < 3; a++) {
            this.flyingObjects.push({
              kind: 'arrow',
              facing: dir as 1 | -1,
              ...this.shot(tip.x + dir * a * 16, tip.y + a * 9, victimX - dir * 6, this.groundY - 104 + a * 26, (0.56 - p) * this.eventDuration - a * 0.018),
              rot: 0,
              vrot: 0,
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
          for (let a = 0; a < 3; a++) this.hit('pierce', victimX - dir * (14 - a * 6), this.groundY - 104 + a * 26, dir, 4 - a * 3, 50, '#4ADE80', 0.22 + a * 0.04);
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
        this.snd.playFireball();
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
        this.snd.playQuake();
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
        attackerPose.x = this.actX0 + (behindX - this.actX0) * this.dash(t);
        attackerPose.y = Math.sin(t * Math.PI) * 30;
        this.ghostTrail(attackerPose, '#06B6D4', 0.028);
      } else if (p < 0.66) {
        attackerPose.x = behindX;
        attackerPose.y = 0;
        attackerPose.facing = (-dir) as 1 | -1;
        if (!this.impactFired && p >= 0.44) {
          this.speedLineColor = '#22D3EE';
          this.speedLineAlpha = 0.85;
          this.hit('cross', defenderPose.x + dir * 10, this.groundY - 80, -dir, 48, 86, '#22D3EE', 0.28);
          this.hit('cut', defenderPose.x + dir * 6, this.groundY - 70, -dir, -20, 74, '#A855F7', 0.34);

          this.spawnShockwave(defenderPose.x, 125, '#06B6D4');
          this.fireImpact(ev, defenderPose, dir);
        }
      } else {
        attackerPose.facing = dir as 1 | -1;
        this.ghostTrail(attackerPose, '#06B6D4', 0.05);
        this.stepBack(attackerPose, behindX, attackerHome, (p - 0.66) / 0.34, 40);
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
          this.snd.playLightning();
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
        attackerPose.y = Math.sin(Math.min(1, p * 2.2) * Math.PI) * 74;
        if (p >= 0.18 && !this.flyingObjects.some((f) => f.kind === 'arrow') && !this.impactFired) {
          this.snd.playArrow();
          const tip = this.castFrom(attackerPose, dir, 0.3);
          for (let i = 0; i < 4; i++) {
            this.flyingObjects.push({
              kind: 'arrow',
              tint: '#22C55E',
              facing: dir as 1 | -1,
              ...this.shot(tip.x + dir * i * 14, tip.y + i * 8, victimX - dir * 6, this.groundY - 112 + i * 22, (0.5 - p) * this.eventDuration - i * 0.014),
              rot: 0,
              vrot: 0,
              isProjectile: true,
              bounces: 0,
            });
          }
        }
        if (!this.impactFired && p >= 0.5) {
          this.skyFlashColor = '74, 222, 128';
          this.skyFlashAlpha = 0.2;
          this.speedLineColor = '#22C55E';
          this.speedLineAlpha = 0.92;
          for (let i = 0; i < 4; i++) this.hit('pierce', victimX - dir * (16 - i * 6), this.groundY - 112 + i * 22, dir, 6 - i * 4, 56, '#4ADE80', 0.22 + i * 0.03);
          this.spawnShockwave(defenderPose.x, 160, '#22C55E');
          this.spawnBurst(defenderPose.x, this.groundY - 76, 32, '#4ADE80', 'star');
          this.fireImpact(ev, defenderPose, dir);
        }
      } else if (cls === 'assassin') {
        // Assassin : téléportation éclair derrière la cible + triple lacération en X cyan/violet !
        const behindX = Math.max(120, Math.min(880, defenderHome + dir * 78));
        if (p < 0.34) {
          const t = p / 0.34;
          attackerPose.x = this.actX0 + (behindX - this.actX0) * this.dash(t);
          attackerPose.y = Math.sin(t * Math.PI) * 36;
          this.ghostTrail(attackerPose, Math.floor(this.elapsed * 20) % 2 ? '#22D3EE' : '#A855F7', 0.026);
        } else if (p < 0.68) {
          attackerPose.x = behindX;
          attackerPose.facing = (-dir) as 1 | -1;
          attackerPose.y = 0;
          if (!this.impactFired && p >= 0.38) {
            this.skyFlashColor = '34, 211, 238';
            this.skyFlashAlpha = 0.2;
            this.speedLineColor = '#22D3EE';
            this.speedLineAlpha = 0.96;
            this.hit('cross', defenderPose.x, this.groundY - 84, -dir, 46, 108, '#22D3EE', 0.3);
            this.hit('cut', defenderPose.x, this.groundY - 68, -dir, -8, 100, '#C084FC', 0.36);
            this.spawnShockwave(defenderPose.x, 170, '#06B6D4');
            this.spawnBurst(defenderPose.x, this.groundY - 74, 30, '#22D3EE', 'spark');
            this.fireImpact(ev, defenderPose, dir);
          }
        } else {
          attackerPose.facing = dir as 1 | -1;
          this.ghostTrail(attackerPose, '#22D3EE', 0.05);
          this.stepBack(attackerPose, behindX, attackerHome, (p - 0.68) / 0.32, 40);
        }
      } else {
        // Gladiateur / Berserker heroic signature dash-finisher
        const col = cls === 'gladiateur' ? '#F59E0B' : '#EF4444';
        if (p < 0.38) {
          const t = p / 0.38;
          attackerPose.x = this.actX0 + (strikeX - this.actX0) * this.dash(t);
          attackerPose.y = cls === 'berserker' ? Math.sin(t * Math.PI) * 26 : 0;
          if (p > 0.06) this.ghostTrail(attackerPose, col, 0.03);
        } else if (p < 0.66) {
          attackerPose.x = strikeX;
          attackerPose.y = 0;
          if (!this.impactFired) {
            this.hit('crush', defenderPose.x - dir * 12, this.groundY - (cls === 'gladiateur' ? 80 : 60), dir, cls === 'gladiateur' ? 0 : 78, 112, col, 0.34);
            this.speedLineColor = col;
            this.speedLineAlpha = 0.96;
            if (cls === 'gladiateur') {
              this.skyFlashColor = '250, 204, 21';
              this.skyFlashAlpha = 0.18;
              this.shieldWaves.push({ x: strikeX + dir * 26, y: this.groundY - 70, facing: dir as 1 | -1, t: 0, duration: 0.44 });
              this.groundDecals.push({ x: defenderPose.x, kind: 'crack', alpha: 0.85, scale: 1.15 });
              this.spawnBurst(defenderPose.x, this.groundY - 72, 26, '#FACC15', 'star');
            } else {
              this.skyFlashColor = '239, 68, 68';
              this.skyFlashAlpha = 0.2;
              this.groundDecals.push({ x: defenderPose.x, kind: 'crack', alpha: 0.92, scale: 1.35 });
              this.spawnBurst(defenderPose.x, this.groundY - 72, 32, '#EF4444', 'ember');
            }
            this.spawnShockwave(defenderPose.x, 175, col);
            this.fireImpact(ev, defenderPose, dir);
          }
        } else {
          this.stepBack(attackerPose, strikeX, attackerHome, (p - 0.66) / 0.34);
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
            if (isFrostOrb) this.snd.playFrost();
            else this.snd.playFireball();
            this.flyingObjects.push({
              kind: isFrostOrb ? 'frost_orb' : isArcaneBolt ? 'arcane_bolt' : 'fireball',
              tint: boltColor,
              facing: dir as 1 | -1,
              ...this.aimed(attackerPose, dir, victimX - dir * 14, (0.64 - p) * this.eventDuration, ev.targetIsPet ? 44 : 80),
              rot: 0,
              vrot: 0,
              isProjectile: true,
              bounces: 0,
            });
          } else if (ev.type === 'arrow') {
            if (wProf.isCannon) {
              this.snd.playQuake();
              const muzzle = this.castFrom(attackerPose, dir, 0.3, this.groundY - 82);
              this.cannonBlasts.push({
                x: muzzle.x,
                y: muzzle.y,
                facing: dir as 1 | -1,
                t: 0,
                duration: 0.36,
              });
              this.knock(ev.actor, -dir, 26);
              this.addTrauma(0.32, -dir);
              this.spawnDust(attackerPose.x, 5);
            } else {
              this.snd.playArrow();
              this.flyingObjects.push({
                kind: 'arrow',
                tint: arrowTint,
                facing: dir as 1 | -1,
                ...this.aimed(attackerPose, dir, victimX - dir * 14, (0.64 - p) * this.eventDuration, ev.targetIsPet ? 44 : 82),
                rot: 0,
                vrot: 0,
                isProjectile: true,
                bounces: 0,
              });
            }
          } else {
            this.snd.playWhoosh(isChakram);
            const flight = (0.64 - p) * this.eventDuration;
            const origin = this.aimed(attackerPose, dir, victimX - dir * 10, flight, ev.targetIsPet ? 44 : 80);
            this.flyingObjects.push({
              kind: isChakram ? 'chakram' : 'weapon',
              weaponId: thrown,
              facing: dir as 1 | -1,
              ...origin,
              rot: 0,
              vrot: dir * 32,
              // le chakram revient à son lanceur
              ...(isChakram ? { life: flight * 2.1 } : {}),
              maxLife: isChakram ? flight * 2.1 : flight,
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
                vx: origin.vx * 1.07,
                vy: origin.vy + 45,
                rot: 0.7,
                vrot: dir * 38,
                life: origin.life,
                maxLife: origin.life,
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
            this.spawnBurst(victimX, this.groundY - (ev.targetIsPet ? 44 : 80), 8, arrowTint, 'spark');
            if (!ev.isDodged && !ev.isBlocked) this.hit('pierce', victimX - dir * 14, this.groundY - (ev.targetIsPet ? 44 : 82), dir, 2, ev.isCrit ? 78 : 58, arrowTint);
          } else if (isChakram) {
            this.spawnBurst(victimX, this.groundY - 76, 12, '#FACC15', 'star');
            if (!ev.isDodged && !ev.isBlocked) this.hit('cut', victimX - dir * 10, this.groundY - 80, dir, 4, 74, '#FACC15');
          } else if (!ev.isDodged && !ev.isBlocked) {
            this.hit(isShuriken ? 'cross' : 'pierce', victimX - dir * 10, this.groundY - (ev.targetIsPet ? 44 : 78), dir, isShuriken ? 40 : 4, ev.isCrit ? 74 : 56, isShuriken ? '#60A5FA' : wProf.accentColor);
          }
          if (ev.fxTint && ev.type !== 'fireball') {
            const tint = { frost: '#BAE6FD', blood: '#DC2626', poison: '#84CC16', arcane: '#C084FC' }[ev.fxTint];
            this.spawnBurst(defenderPose.x, this.groundY - 76, 14, tint, ev.fxTint === 'frost' ? 'star' : 'spark');
          }
          this.fireImpact(ev, defenderPose, dir);
        }
      }
    } else if (ev.type === 'pet_attack') {
      // Galop, bond à la gorge, morsure secouée, puis retour au galop.
      const petPose = this.petPoseOf(ev.actor);
      const petHome = this.petHomeX(ev.actor);
      const strikeX = victimX - dir * 40;
      const take = strikeX - dir * 92;
      petPose.act = p;
      if (p > 0.12 && p < 0.72) {
        this.camTargetX = (petPose.x + defenderPose.x) * 0.5;
        this.camTargetZoom = this.portraitStage ? 1.04 : 1.1;
      }
      if (p < 0.3) {
        const t = p / 0.3;
        petPose.facing = dir as 1 | -1;
        petPose.x = petHome + (take - petHome) * (t < 0.3 ? (t * t) / 0.51 : (0.3 * (2 * t - 0.3)) / 0.51);
        petPose.y = 0;
        if (Math.random() < 0.3) this.spawnDust(petPose.x - dir * 20, 1);
      } else if (p < 0.45) {
        const t = (p - 0.3) / 0.15;
        petPose.x = take + (strikeX - take) * t;
        petPose.y = Math.sin(t * Math.PI * 0.5) * 34 + Math.sin(t * Math.PI) * 26;
        petPose.biteOpen = t;
      } else if (p < 0.62) {
        const t = (p - 0.45) / 0.17;
        petPose.x = strikeX + Math.sin(this.eventTimer * 62) * 3.5;
        petPose.y = 34 - t * 12;
        petPose.biteOpen = 0.2;
        if (!this.impactFired) this.fireImpact(ev, defenderPose, dir);
      } else {
        const t = (p - 0.62) / 0.36;
        petPose.y = Math.max(0, 22 * (1 - t * 5));
        const u = Math.min(1, Math.max(0, (t - 0.14) / 0.84));
        petPose.facing = (u > 0 && u < 0.97 ? -dir : dir) as 1 | -1;
        petPose.x = strikeX + (petHome - strikeX) * (u < 0.7 ? u / 0.85 : 1 - ((1 - u) * (1 - u)) / 0.51);
        petPose.biteOpen = 0;
      }
      if (p >= 1) petPose.act = undefined;
    } else if (ev.type === 'ko') {
      const loserPose = defenderPose;
      const winnerPose = attackerPose;
      // Le vainqueur va au bout de son geste, puis se redresse et lève son arme.
      const f = this.follow;
      const fp = f ? f.p0 + this.eventTimer / f.dur : 1;
      if (f && fp < 0.72 && p < 0.6) {
        winnerPose.act = f.act;
        winnerPose.actP = fp;
        winnerPose.actVar = f.variant;
        winnerPose.expression = 'fierce';
      } else {
        winnerPose.act = undefined;
        winnerPose.expression = p >= 0.62 ? 'victory' : 'fierce';
      }
      winnerPose.y = Math.max(0, winnerPose.y - simDt * 260);

      if (!this.impactFired) {
        this.impactFired = true;
        this.koLandingBurstFired = false;
        this.koFeet = false;
        loserPose.expression = 'ko';
        loserPose.react = undefined;
        this.addTrauma(0.3, dir);
        this.cheer = 1;
        this.camTargetZoom = this.portraitStage ? 1.02 : 1.2;
        this.syncHudFromEvent(ev);
        if (ev.actor === 'left') this.snd.playVictory();
        else this.snd.playDefeat();
      }
      // La chute elle-même (corps qui plie, décolle, retombe, rebondit) est dans le dessin : ici, il glisse vers l'extérieur.
      loserPose.koAngle = Math.max(0.02, Math.min(1, p / 0.86)) * (Math.PI / 2);
      loserPose.x += dir * simDt * 190 * Math.max(0, 1 - p * 1.35);
      loserPose.x = dir > 0 ? Math.min(loserPose.x, this.rightHomeX + 90) : Math.max(loserPose.x, this.leftHomeX - 90);
      this.camTargetX = (winnerPose.x + loserPose.x + dir * 40) * 0.5;
      if (p >= 0.67) this.camTargetZoom = this.portraitStage ? 0.96 : 1.08;
      if (!this.koLandingBurstFired && p >= 0.67) {
        this.koLandingBurstFired = true;
        const bodyX = loserPose.x + dir * 62;
        this.spawnDust(bodyX, 14);
        this.spawnDust(bodyX + dir * 40, 8);
        this.spawnShockwave(bodyX, 120, ARENAS[this.arenaId].dustColor);
        this.groundDecals.push({ x: bodyX, kind: 'crack', alpha: 0.7, scale: 1.1 });
        this.addTrauma(0.5);
        this.snd.playHit(true, false);
      }
      if (!this.koFeet && p >= 0.86) {
        this.koFeet = true;
        this.spawnDust(loserPose.x + dir * 30, 6);
      }
    } else {
      // Corps à corps : attaque, brise-garde, furie ou exécution.
      // Le geste (armé, frappe, saut) est dans l'animation ; ici on règle la course et l'instant du coup.
      const isExec = ev.type === 'execution';
      const isFurie = ev.type === 'furie' || isExec;
      const isHeavy = ev.type === 'heavy_attack';
      const wProf = this.resolveWeaponProfile(ev.weaponId, ev);
      const strike = inkStrike(attackerPose, ev.weaponId) ?? { kind: 'cut' as HitKind, ang: 40 };
      const reach = ev.weaponId ? WEAPONS[ev.weaponId].reach : 1;
      const gap = (strike.kind === 'punch' ? 62 : STRIKE_GAP[inkFamily(ev.weaponId)] + (reach - 1) * 20) - (ev.targetIsPet ? 16 : 0);
      const targetX = ev.targetIsPet ? defenderHome - dir * 52 : defenderHome;
      const strikeX = targetX - dir * gap;
      const near = Math.abs(this.actX0 - strikeX) < 60;

      attackerPose.expression = 'fierce';
      if (p > 0.14 && p < 0.7) {
        // On se rapproche pendant l'échange (surtout sur téléphone), on recule entre deux.
        this.camTargetZoom = Math.max(this.camTargetZoom, this.portraitStage ? 1.04 : 1.1);
        this.camTargetX = (attackerPose.x + defenderPose.x) * 0.5;
      }

      const actorCls = getBruteCombatClass(
        ev.actor === 'left' ? this.session.left.brute : this.session.right.brute
      ).id;

      if (this.parryEligibleEvent && !this.impactFired && this.announceTimer <= 0 && this.parryLockoutTimer <= 0) {
        const winStart = 0.14;
        const winEnd = 0.425;
        const inWindow = p >= winStart && p < winEnd;
        const nextProgress = inWindow ? Math.max(0, Math.min(1, 1 - (p - winStart) / (winEnd - winStart))) : 0;
        if (inWindow !== this.parryWindowOpen || Math.abs(nextProgress - this.parryWindowProgress) > 0.04) {
          if (inWindow && !this.parryWindowOpen) this.parryGlint();
          this.parryWindowOpen = inWindow;
          this.parryWindowProgress = nextProgress;
          this.emitHud();
        }
      }

      if (p < 0.425) {
        // Il se ramasse (0,08), court, et arrive sur sa cible à l'instant où le coup part.
        const back = near ? 3 : 10;
        if (p < 0.08) attackerPose.x = this.actX0 - dir * back * Math.sin((p / 0.08) * Math.PI * 0.5);
        else attackerPose.x = this.actX0 - dir * back + (strikeX - this.actX0 + dir * back) * this.dash((p - 0.08) / 0.32);
        const up = isExec ? 24 : isFurie ? 20 : 0;
        attackerPose.y = up ? Math.sin(Math.min(1, p / 0.42) * Math.PI) * up : 0;
        if (p > 0.1 && (isFurie || isHeavy || wProf.isTwin || actorCls === 'assassin')) {
          this.ghostTrail(attackerPose, isExec ? '#EF4444' : isFurie ? '#F97316' : actorCls === 'assassin' ? '#22D3EE' : wProf.accentColor, isFurie ? 0.03 : 0.042);
        }
        if (!near && p > 0.1 && Math.random() < 0.34) this.spawnDust(attackerPose.x - dir * 14, 1);
      } else if (p < 0.62) {
        attackerPose.x = strikeX;
        attackerPose.y = 0;
        if (!this.impactFired) {
          this.parryWindowOpen = false;
          const color = isExec ? '#EF4444' : isFurie ? '#FB923C' : isHeavy ? '#FACC15' : wProf.accentColor;
          const landed = !ev.isDodged && !ev.isBlocked && !ev.isPerfectParry;
          const x = ev.targetIsPet ? this.petPoseOf(ev.target).x : defenderPose.x;
          if (landed) {
            // nature de l'éclat : celle du geste, corrigée par ce que l'arme sait faire
            const kind: HitKind = wProf.isBlunt && strike.kind === 'cut' ? 'crush' : wProf.isUnarmedOrFist && strike.kind === 'cut' ? 'punch' : !wProf.isBlunt && strike.kind === 'crush' ? 'cut' : strike.kind;
            const size = isExec ? 118 : isFurie ? 100 : isHeavy ? 88 : ev.isCrit ? 84 : 62;
            const y = this.groundY - (ev.targetIsPet ? 40 : kind === 'punch' && strike.ang < -40 ? 104 : kind === 'punch' && strike.ang < -5 ? 62 : 80);
            this.hit(kind, x - dir * 12, y, dir, strike.ang, size, color, isExec || isFurie ? 0.32 : 0.25);
          }
          if (wProf.isShield) {
            this.shieldWaves.push({ x: attackerPose.x + dir * 24, y: this.groundY - 68, facing: dir as 1 | -1, t: 0, duration: 0.3 });
          } else if (landed && wProf.isBlunt) {
            this.groundDecals.push({ x, kind: 'crack', alpha: 0.68, scale: isHeavy || isFurie ? 1.15 : 0.82 });
            this.spawnDust(x, 7);
          }
          if (landed && (isFurie || isHeavy || ev.isCrit)) {
            this.spawnShockwave(x, isExec ? 160 : isFurie ? 135 : 95, color);
            if (isExec || isFurie) this.groundDecals.push({ x, kind: 'crack', alpha: 0.72, scale: isExec ? 1.2 : 0.9 });
          }
          this.fireImpact(ev, defenderPose, dir);
        }
      } else {
        const nextEv = this.eventQueue[0];
        const stayInPlace = nextEv && nextEv.actor === ev.actor && nextEv.comboIndex > ev.comboIndex;
        if (!stayInPlace) this.stepBack(attackerPose, strikeX, attackerHome, (p - 0.64) / 0.36);
      }
    }

    // Coup fatal : la chute commence aussitôt, pendant que l'attaquant finit son geste.
    if (this.impactFired && ev.type !== 'ko' && this.eventQueue[0]?.type === 'ko' && this.hitstopTimer <= 0) {
      const own = this.eventQueue[0].actor === ev.actor && ev.type !== 'dot_tick' && ev.type !== 'pet_attack';
      this.follow = own ? { act: ev.type, p0: p, dur: this.eventDuration, variant: ev.comboIndex } : null;
      const pet = this.petPoseOf(ev.actor);
      pet.act = undefined;
      this.eventGap = 0;
      this.parryWindowOpen = false;
      const keep = this.follow;
      this.startEvent(this.eventQueue.shift()!, this.mode);
      this.follow = keep;
      return;
    }

    if (this.impactFired && ev.type !== 'ko') {
      const targetHome = ev.target === 'left' ? this.leftHomeX : this.rightHomeX;
      defenderPose.x += (targetHome - defenderPose.x) * Math.min(1, simDt * 6);
      if (!this.knocks[ev.target].air) defenderPose.y = Math.max(0, defenderPose.y - simDt * 240);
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
      if (ev.type === 'pet_attack') this.petPoseOf(ev.actor).act = undefined;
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

    this.hitVictim = ev.targetIsPet ? null : ev.target;

    if (ev.isPerfectParry) {
      // L'éclat est parti à l'instant de la parade : l'attaquant est simplement repoussé.
      this.knock(ev.actor, -dir, 46);
      attackerPose.react = 'hit';
      attackerPose.reactAt = attackerPose.breath;
      attackerPose.reactK = 0.4;
      attackerPose.reactSeed = 0;
      this.syncHudFromEvent(ev);
      return;
    }

    if (ev.isResisted && (ev.isDodged || !ev.damage)) {
      this.addFloatingText(impactX, impactY - 96, 'RÉSISTE !', '#E2E8F0', 0.95);
    }

    if (ev.isDodged) {
      this.snd.playDodge();
      defenderPose.react = 'dodge';
      defenderPose.reactAt = defenderPose.breath;
      defenderPose.expression = 'dodge';
      this.knock(ev.target, dir, 62, 190);
      this.ghostAt = -1;
      this.ghostTrail(defenderPose, '#38BDF8');
      this.addFloatingText(impactX, impactY - 58, 'ESQUIVE !', '#7DD3FC', 0.92);
      this.spawnDust(impactX, 5);
    } else if (ev.isBlocked) {
      this.snd.playBlock();
      defenderPose.react = 'block';
      defenderPose.reactAt = defenderPose.breath;
      this.knock(ev.target, dir, 24);
      defenderPose.scaleX = 1.05;
      defenderPose.scaleY = 0.95;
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
      if (ev.damage > 0) this.addDamage(impactX, impactY - 20, dir, ev.damage, 0, '#E2E8F0', '#8FA0B4', 'Paré', false, ev.targetIsPet ? undefined : ev.target);
      else this.addFloatingText(impactX, impactY - 58, 'PARÉ !', '#E2E8F0', 0.85);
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
      const isLethalHit = this.isLethal(ev);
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
      this.snd.playHit(heavy, ev.isCrit || ev.type === 'furie' || isExec || isLethalHit);
      if (ev.isPostureBreak || ev.isGuardShatter) {
        this.snd.playPostureBreak();
      }
      this.hitstopTimer =
        isExec || isLethalHit
          ? 0.2
          : ev.type === 'furie' || ev.type === 'lightning'
          ? 0.13
          : ev.isPostureBreak || ev.isGuardShatter
          ? 0.12
          : ev.isCrit
          ? 0.13
          : heavy
          ? 0.09
          : 0.05;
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

      if (isLethalHit || ev.isCrit || isExec || ev.type === 'furie') {
        this.flashImpact(impactX - dir * 12, impactY, isExec ? '#EF4444' : ev.type === 'furie' ? '#F97316' : '#E9A92C', isLethalHit || isExec);
        this.cheer = Math.max(this.cheer, isLethalHit || isExec ? 1 : 0.75);
      }
      if (isExec || isLethalHit) {
        this.slowMoTimer = Math.max(this.slowMoTimer, 1.05);
        this.camTargetZoom = this.portraitStage ? 1.12 : 1.3;
        this.camTargetX = (attackerPose.x + defenderPose.x) * 0.5;
        this.speedLineColor = isExec ? '#EF4444' : '#FACC15';
        this.speedLineAlpha = 1.0;
        this.arenaDimAlpha = Math.max(this.arenaDimAlpha, 0.4);
        this.cutInBanner = {
          title: isExec ? 'COUP DE GRÂCE !' : 'K.O. FINAL !',
          subtitle: ev.actor === 'left' ? this.session.left.brute.name : this.session.right.brute.name,
          color: isExec ? '#EF4444' : '#FACC15',
          t: 0,
          duration: 1.05,
        };
      } else if (ev.isCrit || ev.isPostureBreak || ev.type === 'furie' || ev.type === 'lightning' || ev.type === 'quake') {
        this.camTargetZoom = this.portraitStage ? 1.08 : ev.type === 'furie' || ev.type === 'quake' ? 1.2 : 1.16;
        this.camTargetX = (this.leftPose.x + this.rightPose.x) * 0.5;
        this.speedLineColor = ev.type === 'lightning' ? '#38BDF8' : '#FACC15';
        this.speedLineAlpha = Math.max(this.speedLineAlpha, ev.type === 'furie' ? 0.9 : 0.62);
      }

      if (ev.targetIsPet) {
        const petPose = this.petPoseOf(ev.target);
        petPose.hitFlash = 1;
        petPose.hurt = 1;
        // Il gémit et fait un bond en arrière.
        petPose.x += dir * 22;
        petPose.y = 16;
        this.snd.playWhine();
        if ((ev.target === 'left' ? ev.leftPetHpAfter : ev.rightPetHpAfter) <= 0) {
          petPose.ko = 0.02;
          this.addFloatingText(impactX, impactY - 64, 'FAMILIER K.O.', '#F87171', 0.9);
        }
      } else {
        defenderPose.hitFlash = 1;
        defenderPose.expression = 'hurt';
        // Recul selon la part de vie perdue : une égratignure le fait tanguer, un gros coup le projette.
        const maxHp = ev.target === 'left' ? this.session.left.maxHp : this.session.right.maxHp;
        const force = Math.min(1, (ev.damage / Math.max(1, maxHp)) * 7) + (ev.isCrit ? 0.25 : 0);
        const chained = this.eventQueue[0]?.actor === ev.actor && (this.eventQueue[0]?.comboIndex ?? 0) > ev.comboIndex;
        defenderPose.reactK = Math.min(1, isLethalHit ? 1 : force);
        defenderPose.reactSeed = ev.id;
        const lifted = force > 0.55 && !chained;
        this.knock(ev.target, dir, (14 + 78 * Math.min(1.15, force)) * (chained ? 0.35 : 1), lifted || isLethalHit ? 150 + 190 * Math.min(1, force) : 0);
        if (force > 0.6) this.spawnDust(defenderPose.x, 5);
        defenderPose.scaleX = 0.94;
        defenderPose.scaleY = 1.05;
      }

      const particleCount = isExec || ev.type === 'furie' || ev.type === 'lightning' ? 24 : ev.isCrit || ev.isPostureBreak ? 18 : 9;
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
      if (ev.type === 'pet_attack') {
        this.hit('claw', impactX - dir * 8, impactY + 6, dir, 62, 46, '#F4E3C2', 0.26);
      } else if (ev.isPostureBreak || ev.isGuardShatter || ev.type === 'lightning') {
        this.hit('crush', impactX, impactY, dir, 0, 74, ev.type === 'lightning' ? '#38BDF8' : '#FACC15', 0.3);
      }

      // Une propriété vient de se déclencher (Contretemps, Lame-sort…) : son nom accompagne le chiffre.
      const proc = ev.procs?.length ? PROPERTIES[ev.procs[0]].name : undefined;
      // Le nom du coup est déjà annoncé avant qu'il parte : ici, le chiffre et l'essentiel.
      const label = isExec
        ? 'Exécution'
        : ev.isGuardShatter
        ? 'Garde brisée'
        : ev.isPostureBreak
        ? 'Posture brisée'
        : ev.isCounter
        ? 'Contre'
        : ev.isCrit
        ? 'Critique'
        : proc;
      const [color, shade] =
        isExec || ev.type === 'blood_whirl'
          ? ['#FF8A7A', '#C22B22']
          : ev.type === 'arcane_meteor' || ev.type === 'shadow_step'
          ? ['#E3CBFF', '#9A55E0']
          : ev.type === 'lightning' || ev.type === 'frost_nova'
          ? ['#C4ECFF', '#3FA4E0']
          : ev.type === 'arrow_volley'
          ? ['#B9F5C2', '#35AE57']
          : ev.type === 'furie' || ev.type === 'quake'
          ? ['#FFC98A', '#EC6E1E']
          : ev.isCrit || ev.isGuardShatter || ev.isPostureBreak || ev.type === 'class_special' || ev.type === 'shield_charge'
          ? ['#FFE27A', '#EFA21C']
          : ev.isCounter
          ? ['#E3CBFF', '#9A55E0']
          : ['#FFF8E8', '#E3BE8C'];
      const victimMax = ev.target === 'left' ? this.session.left.maxHp : this.session.right.maxHp;
      // L'état infligé s'écrit sous le chiffre : un seul bloc à lire, rien ne s'empile sur le visage.
      const tag: [string, string] | undefined = ev.isDisarm && ev.disarmedWeapon
        ? ['Désarmé', '#FF8FA6']
        : ev.statusApplied === 'stun'
        ? ['Étourdi', '#FFE27A']
        : ev.statusApplied === 'frost'
        ? ['Givre', '#A5DEFF']
        : ev.statusApplied === 'poison'
        ? ['Poison', '#8FE9A8']
        : ev.statusApplied === 'burn'
        ? ['Brûlure', '#FFB57A']
        : ev.statusApplied === 'bleed'
        ? ['Saignement', '#FF9C92']
        : ev.isResisted
        ? ['Résiste', '#E2E8F0']
        : proc && label !== proc
        ? [proc, '#FFE27A']
        : ev.absorbed
        ? [ev.absorbed >= ev.damage ? 'Absorbé' : `Barrière −${ev.absorbed}`, '#A5DEFF']
        : undefined;
      // du côté opposé à l'attaquant : quand il surgit dans le dos, le chiffre passe devant la victime
      const away = Math.abs(impactX - attackerPose.x) > 12 ? Math.sign(impactX - attackerPose.x) : dir;
      this.addDamage(
        impactX,
        impactY - 14,
        away,
        ev.damage,
        ev.damage / Math.max(1, victimMax),
        color,
        shade,
        label,
        ev.isCrit || isExec || isLethalHit,
        ev.targetIsPet ? undefined : ev.target,
        tag
      );

      if (ev.isPostureBreak) this.spawnShockwave(impactX, 130, '#EF4444');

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
      } else if (ev.statusApplied === 'poison') {
        this.spawnBurst(impactX, impactY, 12, '#4ADE80', 'spark');
      } else if (ev.statusApplied === 'burn') {
        this.spawnBurst(impactX, impactY, 14, '#FB923C', 'ember');
        this.groundDecals.push({ x: impactX, kind: 'scorch', alpha: 0.55, scale: 0.78 });
      } else if (ev.statusApplied === 'bleed') {
        this.spawnBurst(impactX, impactY, 12, '#F43F5E', 'spark');
      } else if (ev.statusApplied === 'stun') {
        this.spawnBurst(impactX, impactY - 16, 14, '#FACC15', 'star');
      } else if (hitProf.element !== 'none') {
        const elemCol = hitProf.accentColor;
        this.spawnBurst(impactX, impactY, 8, elemCol, hitProf.element === 'fire' ? 'ember' : hitProf.element === 'frost' ? 'star' : 'spark');
      }

      // Disarm flying physics
      if (ev.isDisarm && ev.disarmedWeapon) {
        this.snd.playDisarm();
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
      }
    }

    this.syncHudFromEvent(ev);
  }

  private syncHudFromEvent(ev: CombatEvent): void {
    this.displayLeftHp = ev.leftHpAfter;
    this.displayRightHp = ev.rightHpAfter;
    this.followStory(ev);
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

  /** Suspense : le public se lève sur un vrai retournement, et quand un combattant ne tient plus qu'à un fil. */
  private followStory(ev: CombatEvent): void {
    const now = { left: hpPct(ev.leftHpAfter, this.session.left.maxHp), right: hpPct(ev.rightHpAfter, this.session.right.maxHp) };
    const over = now.left <= 0 || now.right <= 0;
    for (const side of ['left', 'right'] as const) {
      const lead = now[side] - now[side === 'left' ? 'right' : 'left'];
      this.worstDeficit[side] = Math.max(this.worstDeficit[side], -lead);
      if (!over && !this.cutInBanner && lead > 0 && this.worstDeficit[side] >= STORY.comeback) {
        this.worstDeficit[side] = 0;
        this.cheer = 1;
        this.cutInBanner = {
          title: 'RETOURNEMENT !',
          subtitle: `${this.session[side].brute.name} passe devant`,
          color: side === 'left' ? '#E8593F' : '#5BA3E0',
          t: 0,
          duration: 1.3,
        };
      }
    }
    const lowest = Math.min(now.left, now.right);
    const brink = !over && lowest <= STORY.brink;
    if (brink && this.brink === 0) this.cheer = 1;
    this.brink = brink ? 1 - lowest / (STORY.brink * 1.6) : 0;
  }

  private returnActorsHome(simDt: number): void {
    this.leftPose.x += (this.leftHomeX - this.leftPose.x) * Math.min(1, simDt * 8);
    this.rightPose.x += (this.rightHomeX - this.rightPose.x) * Math.min(1, simDt * 8);
    if (!this.knocks.left.air) this.leftPose.y = Math.max(0, this.leftPose.y - simDt * 300);
    if (!this.knocks.right.air) this.rightPose.y = Math.max(0, this.rightPose.y - simDt * 300);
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
      ft.vy *= Math.pow(ft.dmg ? 0.86 : 0.92, simDt * 30);
      if (ft.dmg?.side) {
        const victim = this.poseOf(ft.dmg.side);
        if (victim.koAngle === 0 && ft.maxLife - ft.life < 0.5) ft.x = victim.x + (ft.dmg.off ?? 0);
      }
      if (ft.vx) {
        ft.x += ft.vx * simDt;
        ft.vx *= Math.pow(0.9, simDt * 30);
      }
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

    for (let i = this.hits.length - 1; i >= 0; i--) {
      this.hits[i].t += simDt;
      if (this.hits[i].t >= this.hits[i].duration) this.hits.splice(i, 1);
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
      this.afterimages[i].alpha -= simDt * 2.4;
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

  /** `topInset` : hauteur (en pixels) que les barres de vie couvrent en haut de la scène. Les combattants se cadrent dessous. */
  public render(ctx: CanvasRenderingContext2D, canvasW: number, canvasH: number, topInset = 0): void {
    ctx.save();
    const inset = Math.max(0, Math.min(canvasH * 0.45, topInset));
    this.topInset = this.leftHomeX === 0 || Math.abs(inset - this.topInset) > 60 ? inset : this.topInset + (inset - this.topInset) * 0.08;

    const isCompact = canvasW < 640 || canvasW < canvasH;
    if (isCompact !== this.portraitStage || this.leftHomeX === 0) {
      // téléphone : les combattants se tiennent plus près, donc plus grands à l'écran
      this.portraitStage = isCompact;
      const near = this.poster && (isCompact || this.poster.close);
      this.leftHomeX = near ? 404 : isCompact ? 372 : 345;
      this.rightHomeX = near ? 596 : isCompact ? 628 : 655;
    }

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
    const targetGroundRatio = isCompact ? 0.86 : canvasH < 420 ? 0.87 : 0.85;
    /** hauteur libre au-dessus des pieds, sous les barres de vie */
    const free = Math.max(90, canvasH * targetGroundRatio - this.topInset);
    // Caméra : elle garde les deux combattants dans le cadre et se resserre quand ils sont au contact.
    const { worldScale, restScale, centerX: wanted } = frameFighters({
      canvasW,
      free,
      compact: isCompact,
      leftX: this.leftPose.x,
      rightX: this.rightPose.x,
      span: this.camSpan,
      mid: this.camMid,
      camX: this.camX,
      camZoom: this.camZoom,
      margin: this.poster && !isCompact ? this.poster.margin : undefined,
    });
    // Le centre rattrape sa cible en quelques images : une charge ou un bond ne fait pas sauter le décor.
    const since = this.elapsed - this.camAt;
    this.camCenter = this.camAt < 0 || since > 0.5 ? wanted : this.camCenter + (wanted - this.camCenter) * (1 - Math.exp(-24 * this.playSpeed * since));
    this.camAt = this.elapsed;
    const centerX = this.camCenter;
    const layout = computeStageGroundLayout({
      canvasW,
      canvasH,
      imgGroundRatio: arena.groundYRatio,
      targetGroundRatio,
      zoom: worldScale / restScale,
      parallaxOffsetX: (500 - centerX) * 0.34 * worldScale,
      shakeX,
      shakeY,
    });
    layout.bgLeft = Math.min(0, Math.max(canvasW - layout.bgWidth, layout.bgLeft));
    this.viewTop = this.groundY - (layout.screenGroundY - this.topInset) / worldScale;

    if (this.bgLoaded && this.bgImage) {
      poserDecor(ctx, this.bgImage, layout.bgLeft, layout.bgTop, layout.bgWidth, layout.bgHeight);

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

    // Image d'impact : aplat et traits qui convergent sur le coup ; les combattants y passent en silhouettes.
    const imp = this.impactFrame;
    if (imp) {
      const dark = imp.lethal && imp.t > imp.dur * 0.5;
      const cream = '#FBF3DF';
      const night = '#160E0A';
      drawImpactField(
        ctx,
        canvasW,
        canvasH,
        canvasW / 2 + (imp.x - centerX) * worldScale,
        layout.screenGroundY + (imp.y - this.groundY) * worldScale,
        dark ? night : cream,
        dark ? cream : night,
        imp.accent,
        imp.seed + (dark ? 7 : 0)
      );
      setInkFlat({ fill: dark ? cream : night, edge: imp.accent });
    }

    ctx.translate(canvasW / 2 + shakeX, layout.screenGroundY + shakeY);
    ctx.scale(worldScale, worldScale);
    ctx.translate(-centerX, -this.groundY);

    if (!imp) this.renderGround(ctx);

    this.renderFighters(ctx);
    setInkFlat(null);
    this.renderEffects(ctx, canvasW, centerX, worldScale);

    ctx.restore();

    // le public, au premier plan, tout en bas de l'image
    ctx.save();
    ctx.translate(shakeX * 1.2, Math.max(0, shakeY) * 1.2);
    drawCrowd(ctx, {
      w: canvasW,
      h: canvasH,
      t: this.elapsed,
      cheer: this.cheer,
      arena: this.arenaId,
      shift: canvasW / 2 + (500 - centerX) * worldScale,
      flat: imp ? (imp.lethal && imp.t > imp.dur * 0.5 ? '#FBF3DF' : '#160E0A') : null,
    });
    ctx.restore();

    // les textes passent devant le public : ils restent lisibles jusqu'au sol
    ctx.save();
    ctx.translate(canvasW / 2 + shakeX, layout.screenGroundY + shakeY);
    ctx.scale(worldScale, worldScale);
    ctx.translate(-centerX, -this.groundY);
    this.renderTexts(ctx, canvasW, centerX, worldScale);
    ctx.restore();

    this.renderOverlay(ctx, canvasW, canvasH);
    // les autres écrans dessinent dans la cour
    setInkScene('cour');
    setInkShadow('rgba(80,45,20,.32)');
  }

  /** Sous les combattants : poussières en suspension, marques au sol, sillages, relique, jauges de classe. */
  private renderGround(ctx: CanvasRenderingContext2D): void {
    // Ambient atmosphere motes (dust/embers) — batched in a single pass
    const moteColor =
      this.arenaId === 'canyon' ? '#FDBA74' : this.arenaId === 'dojo' ? '#FDE047' : '#FFF7D6';
    ctx.save();
    ctx.fillStyle = moteColor;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    for (const m of this.ambientMotes) {
      const r = m.size * 0.42;
      ctx.moveTo(m.x + r, m.y);
      ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();

    // Sorts, soins, gardes : des traits d'énergie jaillissent du sol derrière celui qui agit
    for (const cr of this.castRunes) {
      drawSurge(ctx, cr.x, this.groundY, cr.color, cr.t / cr.duration, cr.radius / 60);
    }

    // Persistent fading ground decals (cracks, scorch craters, frost rings)
    for (const gd of this.groundDecals) {
      drawGroundDecal(ctx, gd.x, this.groundY, gd.kind, gd.alpha, gd.scale);
    }

    // Ground Shockwave Rings
    for (const sw of this.shockwaves) {
      drawGroundWave(ctx, sw.x, sw.y, sw.radius, sw.color, Math.max(0, sw.life / sw.maxLife));
    }

    // Sillages : la silhouette exacte du combattant, teintée, qui s'efface derrière lui
    for (const a of this.afterimages) {
      const g = a.ghost;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, a.alpha));
      ctx.drawImage(g.canvas, 0, 0, g.sw, g.sh, g.x, g.y, g.w, g.h);
      ctx.restore();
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
      ctx.translate(rx, ry);
      drawRelicGem(ctx, relic.color);
      ctx.restore();
    }

    // Boss Phase 2 towering power pillars behind/around transforming champions
    for (const p2 of this.phase2Bursts) {
      drawPhase2Burst(ctx, p2.x, this.groundY, p2.color, p2.t / p2.duration);
    }

  }

  private renderFighters(ctx: CanvasRenderingContext2D): void {
    // Un familier passe devant quand il agit ; au repos, il se tient derrière son maître.
    const ev = this.activeEvent;
    const inFront = (side: 'left' | 'right') => {
      // il veille derrière son maître à terre
      if (this.poseOf(side).koAngle > 0) return false;
      return !this.portraitStage || (!!ev && ((ev.type === 'pet_attack' && ev.actor === side) || (!!ev.targetIsPet && ev.target === side)));
    };
    const pet = (side: 'left' | 'right', front: boolean) => {
      const id = this.session[side].petId;
      if (id && inFront(side) === front) drawPet(ctx, id, this.petPoseOf(side), this.groundY + (front ? 9 : -5), 1);
    };
    ouvrirLot();
    pet('left', false);
    pet('right', false);

    // pendant l'arrêt sur image, celui qui encaisse vibre
    const shiver = this.hitstopTimer > 0 && this.hitVictim ? Math.sin(this.elapsed * 95) * 2.6 : 0;
    if (shiver) this.poseOf(this.hitVictim!).x += shiver;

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
    if (shiver) this.poseOf(this.hitVictim!).x -= shiver;
    pet('left', true);
    pet('right', true);
    fermerLot(ctx);
    for (const ghost of takeGhosts()) this.afterimages.push({ ghost, alpha: 0.5 });
  }

  /** Par-dessus les combattants : éclats, projectiles, particules, textes. */
  private renderEffects(ctx: CanvasRenderingContext2D, canvasW: number, centerX: number, worldScale: number): void {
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

    // Éclats des coups, ondes de bouclier, tourbillons
    for (const h of this.hits) {
      drawHit(ctx, h.kind, h.x, h.y, h.ang, h.size, h.color, Math.max(0.04, h.t / h.duration), h.seed);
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
        drawIceShard(ctx, fo.x, fo.y, fo.facing, 20);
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
      const tx = 2 * inv * ((orb.x0 + orb.x1) * 0.5 - orb.x0) + 2 * u * (orb.x1 - (orb.x0 + orb.x1) * 0.5);
      const ty = 2 * inv * (orb.cpY - orb.y0) + 2 * u * (orb.y1 - orb.cpY);
      drawDrop(ctx, ox, oy, Math.atan2(ty, tx), orb.color, 6.4 * (1 - u * 0.35));
    }

    // Pooled Particles
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      // en fin de vie, la particule rapetisse au lieu de devenir transparente : les traits d'encre restent francs
      const left = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = left < 0.12 ? left / 0.12 : 1;
      ctx.translate(p.x, p.y);
      const fade = left > 0.45 ? 1 : 0.3 + (left / 0.45) * 0.7;
      ctx.scale(fade, fade);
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

  }

  /** Annonces, dégâts et mentions. */
  private renderTexts(ctx: CanvasRenderingContext2D, canvasW: number, centerX: number, worldScale: number): void {
    // Bulle d'annonce du coup qui arrive
    if (this.callout) {
      const c = this.callout;
      const pose = c.side === 'left' ? this.leftPose : this.rightPose;
      const head = inkHeadTop(pose);
      const k = Math.max(0, Math.min(1, c.t / 0.14, (c.dur - c.t) / 0.22));
      const viewHalf = canvasW / 2 / worldScale;
      const headY = head ? head.y : this.groundY - 160;
      // la bulle garde une taille raisonnable sur les grands écrans
      const cs = Math.min(1, 1.75 / worldScale);
      const w = calloutWidth(ctx, c.text) * cs;
      const dirIn = c.side === 'left' ? 1 : -1;
      // Au-dessus de la tête s'il y a la place ; sinon à côté, vers le centre : jamais sur le visage.
      // La place est choisie à l'ouverture de la bulle : elle ne saute pas d'un côté à l'autre quand il lève son arme.
      if (c.above === undefined) {
        c.above = headY - this.viewTop >= 50;
        c.y = c.above ? headY - 14 : Math.max(this.viewTop + 40, headY + 14);
      }
      const above = c.above;
      const clampX = (x: number) => Math.min(centerX + viewHalf - w / 2 - 6, Math.max(centerX - viewHalf + w / 2 + 6, x));
      const cx = clampX(above ? pose.x : pose.x + dirIn * (w / 2 + 30));
      ctx.save();
      // il s'élève (mage en lévitation, saut) : la bulle monte avec lui au lieu de rester sur son front
      const cy = above ? Math.min(c.y ?? headY - 14, headY - 12) : c.y ?? headY + 14;
      ctx.translate(cx, Math.max(this.viewTop + 40 * cs, cy));
      ctx.scale(cs, cs);
      drawCallout(ctx, c.text, c.color, k, above ? 0 : -dirIn);
      ctx.restore();
    }

    // Floating Comic Popups
    for (const ft of this.floatingTexts) {
      const progress = 1 - ft.life / ft.maxLife;
      if (ft.dmg) {
        // le chiffre claque (il arrive trop gros, se tasse), puis s'éteint en rapetissant
        const px = ft.dmg.px;
        const k = progress < 0.07 ? 1.34 - (progress / 0.07) * 0.41 : progress < 0.14 ? 0.93 + ((progress - 0.07) / 0.07) * 0.07 : ft.life < 0.2 ? 0.7 + (ft.life / 0.2) * 0.3 : 1;
        // largeur réelle du bloc (chiffre, intitulé, état) : rien n'est coupé au bord de l'écran
        const half = canvasW / 2 / worldScale - damageHalfWidth(ctx, ft.text, ft.dmg.label, ft.dmg.tag, px) * Math.max(1, k) - 5;
        ctx.save();
        ctx.globalAlpha = ft.life < 0.2 ? Math.max(0, ft.life / 0.2) : 1;
        ctx.translate(Math.max(centerX - half, Math.min(centerX + half, ft.x)), Math.max(this.viewTop + px * (ft.dmg.label ? 1.1 : 0.7), ft.y));
        ctx.scale(k, k);
        drawDamage(ctx, ft.text, ft.dmg.label, ft.color, ft.dmg.shade, px, ft.dmg.tag, ft.dmg.tagColor);
        ctx.restore();
        continue;
      }
      const pop =
        progress < 0.16 ? 0.6 + (progress / 0.16) * 0.65 : 1.25 - Math.min(0.25, (progress - 0.16) * 0.5);
      const alpha = ft.life < 0.28 ? ft.life / 0.28 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      // Garde le texte dans le cadre visible (écrans étroits : la caméra rogne les côtés)
      ctx.font = '800 24px "Bricolage Grotesque", sans-serif';
      const viewHalf = canvasW / 2 / worldScale;
      const wide = ctx.measureText(ft.text).width / 2 + 6;
      // un texte plus large que l'écran rapetisse : aucun mot n'est coupé
      const k = Math.min(ft.scale * pop, (viewHalf - 5 / worldScale) / wide);
      const room = viewHalf - wide * k - 4 / worldScale;
      const tx = Math.min(centerX + Math.max(0, room), Math.max(centerX - Math.max(0, room), ft.x));
      ctx.translate(tx, Math.max(this.viewTop + 16 * k, ft.y));
      ctx.scale(k, k);
      drawInkText(ctx, ft.text, ft.color, 24);
      ctx.restore();
    }

  }

  /** À l'écran, sans caméra : traits de vitesse, bandes de cinéma, bandeau. */
  private renderOverlay(ctx: CanvasRenderingContext2D, canvasW: number, canvasH: number): void {
    // Screen-space anime impact speed lines on Crit / Furie / Execution / Séisme / KO Finisher
    if (this.speedLineAlpha > 0.02) {
      drawSpeedLines(ctx, canvasW, canvasH, this.speedLineAlpha, this.speedLineColor);
    }

    // Bande noire en haut pendant le coup final ; en bas, le public tient ce rôle
    if (this.koLetterboxAlpha > 0.02) {
      const barH = Math.min(38, canvasH * 0.085) * this.koLetterboxAlpha;
      ctx.save();
      ctx.fillStyle = '#0F0A07';
      ctx.fillRect(0, 0, canvasW, barH);
      ctx.fillStyle = '#E6A229';
      ctx.globalAlpha = 0.72 * this.koLetterboxAlpha;
      ctx.fillRect(0, barH - 2, canvasW, 2);
      ctx.restore();
    }

    // Bandeau des grands moments (K.O. final, champion en phase 2) : au pied de la scène, jamais sur les combattants
    if (this.cutInBanner) {
      drawCutInBanner(
        ctx,
        canvasW,
        canvasH,
        this.cutInBanner.title,
        this.cutInBanner.subtitle,
        this.cutInBanner.color,
        this.cutInBanner.t / this.cutInBanner.duration
      );
    }
  }
}
