import { GEAR, PETS, WEAPONS } from './catalog';
import { ENCHANTS, GEMS } from './crafting';
import {
  BruteAppearance,
  BuildClassId,
  EnchantId,
  EquippedGear,
  GearId,
  GemId,
  PetId,
  WeaponId,
} from './types';
import type { FighterExpression, FighterPose, GearCraftVisuals, PetPose } from './ink/pose';
import { drawBruteInk } from './ink/fighter';
import { drawPetInk } from './ink/pets';
export type { FighterExpression, FighterPose, GearCraftVisuals, PetPose };

/** Styles de traînée des anciens dessins (*Legacy) de ce fichier. */
type SlashStyle = 'sweep' | 'overhead' | 'thrust' | 'x_cross' | 'blunt_slam' | 'whip_lash' | 'arcane_crescent' | 'fist_punch';


const INK = '#1B120C';




function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

export function drawWeaponLegacy(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  scale = 1,
  furieGlow = 0,
  upgradeTier = 0,
  venomCoated = false
): void {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const wDef = WEAPONS[weaponId];
  const resolvedWeaponId = wDef?.visualKey ?? weaponId;

  if (venomCoated) {
    ctx.shadowColor = '#84CC16';
    ctx.shadowBlur = 14;
  } else if (furieGlow > 0.05) {
    ctx.shadowColor = '#FF6A1A';
    ctx.shadowBlur = 16 * furieGlow;
  } else if (upgradeTier > 0) {
    ctx.shadowColor = upgradeTier >= 3 ? '#FACC15' : '#F59E0B';
    ctx.shadowBlur = 6 + upgradeTier * 3;
  } else if (wDef?.rarity === 'legendaire' || wDef?.rarity === 'epique') {
    ctx.shadowColor = wDef.accentColor;
    ctx.shadowBlur = wDef.rarity === 'legendaire' ? 11 : 7;
  }

  switch (resolvedWeaponId) {
    case 'couteau': {
      ctx.fillStyle = '#5C3A21';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-5, -4, 14, 7, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E0A83B';
      ctx.beginPath();
      ctx.roundRect(7, -8, 5, 16, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DCE3EA';
      ctx.beginPath();
      ctx.moveTo(12, -5);
      ctx.quadraticCurveTo(28, -7, 38, -1);
      ctx.quadraticCurveTo(26, 5, 12, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(15, -2.5);
      ctx.lineTo(31, -2);
      ctx.stroke();
      break;
    }

    case 'lames_doubles': {
      // Twin crescent crimson-steel daggers
      for (const offset of [-7, 7]) {
        ctx.save();
        ctx.translate(0, offset);
        ctx.rotate(offset < 0 ? -0.18 : 0.18);
        ctx.fillStyle = '#3F2719';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(-5, -3, 13, 6, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.roundRect(7, -6, 4, 12, 1.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F1F5F9';
        ctx.beginPath();
        ctx.moveTo(11, -4);
        ctx.quadraticCurveTo(28, -8, 42, -1);
        ctx.quadraticCurveTo(27, 4, 11, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'espadon': {
      // Colossal runic greatsword with glowing crimson rune core
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillStyle = '#4A2511';
      ctx.beginPath();
      ctx.roundRect(-16, -4, 24, 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(-18, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Winged crossguard
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.moveTo(6, -16);
      ctx.lineTo(14, -12);
      ctx.lineTo(14, 12);
      ctx.lineTo(6, 16);
      ctx.lineTo(9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Massive broad rune blade
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(14, -9.5);
      ctx.lineTo(72, -8);
      ctx.lineTo(86, 0);
      ctx.lineTo(72, 8);
      ctx.lineTo(14, 9.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing ember rune groove
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(68, 0);
      ctx.stroke();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      break;
    }

    case 'arc_court':
    case 'arc_chasse': {
      const isShort = weaponId === 'arc_court';
      ctx.strokeStyle = INK;
      ctx.lineWidth = isShort ? 5.2 : 6;
      ctx.beginPath();
      ctx.arc(8, 0, isShort ? 23 : 28, -1.15, 1.15);
      ctx.stroke();
      ctx.strokeStyle = isShort ? '#A16207' : '#8C5324';
      ctx.lineWidth = isShort ? 2.8 : 3.2;
      ctx.stroke();
      // Bowstring
      ctx.strokeStyle = '#EFE6D5';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(isShort ? 17 : 20, isShort ? -21 : -25);
      ctx.lineTo(6, 0);
      ctx.lineTo(isShort ? 17 : 20, isShort ? 21 : 25);
      ctx.stroke();
      // Nocked arrow
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(isShort ? 38 : 44, 0);
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(isShort ? 35 : 41, -4.5);
      ctx.lineTo(isShort ? 45 : 52, 0);
      ctx.lineTo(isShort ? 35 : 41, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Emerald fletching
      ctx.fillStyle = isShort ? '#34D399' : '#10B981';
      ctx.fillRect(6, -3.5, 7, 7);
      break;
    }

    case 'baton_arcanique': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#5C3A21';
      ctx.beginPath();
      ctx.roundRect(-14, -3, 52, 6, 3);
      ctx.fill();
      ctx.stroke();
      // Bronze rune ring
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.roundRect(30, -6, 6, 12, 2);
      ctx.fill();
      ctx.stroke();
      // Glowing violet-amber novice crystal
      ctx.fillStyle = '#A855F7';
      ctx.beginPath();
      ctx.moveTo(36, 0);
      ctx.lineTo(44, -9);
      ctx.lineTo(54, 0);
      ctx.lineTo(44, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F3E8FF';
      ctx.beginPath();
      ctx.arc(44, -1, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'bouclier_pique': {
      // Heavy spiked gladiator pavise shield
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.fillStyle = '#3F3F46';
      ctx.beginPath();
      ctx.moveTo(6, -24);
      ctx.quadraticCurveTo(28, -22, 30, 0);
      ctx.quadraticCurveTo(28, 22, 6, 24);
      ctx.lineTo(-2, 18);
      ctx.lineTo(-2, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gold rim & emblem
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(7, -20);
      ctx.quadraticCurveTo(24, -18, 26, 0);
      ctx.quadraticCurveTo(24, 18, 7, 20);
      ctx.stroke();
      // Center steel spike
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(16, -7);
      ctx.lineTo(36, 0);
      ctx.lineTo(16, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'hallebarde': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.fillStyle = '#7A4A24';
      ctx.beginPath();
      ctx.roundRect(-24, -3, 84, 6, 3);
      ctx.fill();
      ctx.stroke();
      // Top spear tip
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(58, -5);
      ctx.lineTo(84, 0);
      ctx.lineTo(58, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crescent axe blade + back hook
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(46, 3);
      ctx.quadraticCurveTo(52, 22, 68, 17);
      ctx.quadraticCurveTo(60, 8, 62, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(50, -3);
      ctx.lineTo(44, -15);
      ctx.lineTo(58, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'grimoire_feu': {
      // Floating arcane flame staff / incandescent orb
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#4B2816';
      ctx.beginPath();
      ctx.roundRect(-12, -3, 44, 6, 3);
      ctx.fill();
      ctx.stroke();
      // Golden cradle prongs
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(38, 0, 12, Math.PI * 0.6, Math.PI * 1.4);
      ctx.stroke();
      // Glowing fire orb
      ctx.fillStyle = '#F97316';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(44, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(46, -2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'faux_ombre': {
      // Dark curved shadow reaper scythe with violet edge
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillStyle = '#2E1F38';
      ctx.beginPath();
      ctx.roundRect(-24, -3, 86, 6, 3);
      ctx.fill();
      ctx.stroke();
      // Violet collar
      ctx.fillStyle = '#A855F7';
      ctx.beginPath();
      ctx.roundRect(52, -6, 9, 12, 2);
      ctx.fill();
      ctx.stroke();
      // Sweeping crescent scythe blade
      ctx.fillStyle = '#1E1B2E';
      ctx.beginPath();
      ctx.moveTo(58, -4);
      ctx.quadraticCurveTo(78, -6, 70, 26);
      ctx.quadraticCurveTo(56, 38, 38, 30);
      ctx.quadraticCurveTo(56, 22, 54, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing violet keen edge
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(68, 2);
      ctx.quadraticCurveTo(68, 24, 43, 29);
      ctx.stroke();
      break;
    }

    case 'gantelets_titan': {
      // Massive spiked gold-and-iron titan war gauntlet
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillStyle = '#52525B';
      ctx.beginPath();
      ctx.roundRect(-4, -12, 28, 24, 6);
      ctx.fill();
      ctx.stroke();
      // Gold knuckle plate
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.roundRect(14, -13, 12, 26, 4);
      ctx.fill();
      ctx.stroke();
      // 3 steel knuckle spikes
      ctx.fillStyle = '#F8FAFC';
      for (const sy of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(25, sy - 3);
        ctx.lineTo(35, sy);
        ctx.lineTo(25, sy + 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'lame_givre': {
      // Crystalline icy greatsword with glowing cyan core
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#1E3A5F';
      ctx.beginPath();
      ctx.roundRect(-12, -3.5, 20, 7, 3);
      ctx.fill();
      ctx.stroke();
      // Crystal crossguard
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.moveTo(6, -15);
      ctx.lineTo(15, -9);
      ctx.lineTo(15, 9);
      ctx.lineTo(6, 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Jagged frost crystal blade
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.moveTo(14, -8);
      ctx.lineTo(44, -9.5);
      ctx.lineTo(54, -6);
      ctx.lineTo(78, 0);
      ctx.lineTo(54, 6);
      ctx.lineTo(44, 9.5);
      ctx.lineTo(14, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Bright icy core glint
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(19, 0);
      ctx.lineTo(66, 0);
      ctx.stroke();
      break;
    }

    case 'canon_mitraille': {
      // Hand-held iron & brass arena blunderbuss cannon
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      // Wood stock
      ctx.fillStyle = '#6B3D1E';
      ctx.beginPath();
      ctx.roundRect(-12, -4, 22, 10, 3);
      ctx.fill();
      ctx.stroke();
      // Flared iron barrel
      ctx.fillStyle = '#3F3F46';
      ctx.beginPath();
      ctx.moveTo(6, -7);
      ctx.lineTo(46, -12);
      ctx.lineTo(46, 12);
      ctx.lineTo(6, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Brass reinforcement bands
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(14, -8, 6, 16);
      ctx.strokeRect(14, -8, 6, 16);
      ctx.fillRect(36, -11, 6, 22);
      ctx.strokeRect(36, -11, 6, 22);
      // Glowing ember muzzle
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(46, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'massue': {
      ctx.fillStyle = '#7A4A24';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.lineTo(42, -11);
      ctx.quadraticCurveTo(50, 0, 42, 11);
      ctx.lineTo(-4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#553217';
      ctx.fillRect(28, -9, 7, 18);
      ctx.fillStyle = '#CFD6DE';
      const spikes = [
        [24, -8, 26, -15],
        [36, -10, 40, -17],
        [45, -2, 53, -2],
        [37, 9, 41, 16],
        [25, 7, 27, 13],
      ];
      for (const [x1, y1, x2, y2] of spikes) {
        ctx.beginPath();
        ctx.moveTo(x1 - 3, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x1 + 3, y1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'epee_large': {
      ctx.fillStyle = '#7B341E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-8, -3.5, 17, 7, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EAB308';
      ctx.beginPath();
      ctx.arc(-9, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(8, -11, 5.5, 22, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(13.5, -6.5);
      ctx.lineTo(54, -5);
      ctx.lineTo(64, 0);
      ctx.lineTo(54, 5);
      ctx.lineTo(13.5, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.moveTo(14.5, 0);
      ctx.lineTo(61, 0);
      ctx.lineTo(53.5, 4);
      ctx.lineTo(14.5, 5.2);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'lance': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#8A562B';
      ctx.beginPath();
      ctx.roundRect(-24, -3, 82, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#D93B26';
      ctx.beginPath();
      ctx.moveTo(54, 3);
      ctx.quadraticCurveTo(48, 12, 42, 16);
      ctx.lineTo(52, 15);
      ctx.quadraticCurveTo(56, 10, 58, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E5E7EB';
      ctx.beginPath();
      ctx.moveTo(56, -7);
      ctx.lineTo(80, 0);
      ctx.lineTo(56, 7);
      ctx.lineTo(60, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'marteau': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillStyle = '#6E3F1D';
      ctx.beginPath();
      ctx.roundRect(-12, -3.5, 60, 7, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#52525B';
      ctx.beginPath();
      ctx.roundRect(38, -21, 22, 42, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#D97706';
      ctx.fillRect(46, -20, 6, 40);
      ctx.fillStyle = '#A1A1AA';
      ctx.fillRect(40, -18, 5, 36);
      break;
    }

    case 'fouet': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#5B3418';
      ctx.beginPath();
      ctx.roundRect(-5, -3.5, 16, 7, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.bezierCurveTo(30, -16, 48, 18, 72, -6);
      ctx.stroke();
      ctx.strokeStyle = '#9A5B2C';
      ctx.lineWidth = 3.6;
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(70, -6);
      ctx.lineTo(79, -11);
      ctx.lineTo(75, -2);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'shurikens': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(14 + Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.lineTo(14 + Math.cos(a + Math.PI / 4) * 5, Math.sin(a + Math.PI / 4) * 5);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(14, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'hache': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.fillStyle = '#734222';
      ctx.beginPath();
      ctx.roundRect(-12, -3.5, 62, 7, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#D4D4D8';
      ctx.beginPath();
      ctx.moveTo(38, -4);
      ctx.quadraticCurveTo(46, -24, 62, -18);
      ctx.quadraticCurveTo(54, -4, 58, 16);
      ctx.quadraticCurveTo(44, 18, 36, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(59, -15);
      ctx.quadraticCurveTo(53, -3, 56, 13);
      ctx.stroke();
      break;
    }

    case 'katana': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.roundRect(-12, -3, 22, 6, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EAB308';
      ctx.beginPath();
      ctx.roundRect(9, -8, 4, 16, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.moveTo(13, -3.5);
      ctx.quadraticCurveTo(44, -6, 68, -11);
      ctx.lineTo(65, -4);
      ctx.quadraticCurveTo(42, -1, 13, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'fleau': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#6E4020';
      ctx.beginPath();
      ctx.roundRect(-8, -3.5, 36, 7, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#3F3F46';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(28, 0);
      ctx.quadraticCurveTo(40, 8, 52, 4);
      ctx.stroke();
      ctx.fillStyle = '#52525B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(58, 4, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.fillStyle = '#D4D4D8';
        ctx.beginPath();
        ctx.moveTo(58 + Math.cos(a - 0.2) * 10, 4 + Math.sin(a - 0.2) * 10);
        ctx.lineTo(58 + Math.cos(a) * 17, 4 + Math.sin(a) * 17);
        ctx.lineTo(58 + Math.cos(a + 0.2) * 10, 4 + Math.sin(a + 0.2) * 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'trident': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#B47D3E';
      ctx.beginPath();
      ctx.roundRect(-22, -3, 76, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(52, -3);
      ctx.lineTo(78, 0);
      ctx.lineTo(52, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(50, -3);
      ctx.quadraticCurveTo(56, -15, 73, -12);
      ctx.moveTo(50, 3);
      ctx.quadraticCurveTo(56, 15, 73, 12);
      ctx.stroke();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      break;
    }

    case 'eventail': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.arc(4, 0, 30, -0.78, 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FCD34D';
      ctx.lineWidth = 1.8;
      for (let a = -0.55; a <= 0.56; a += 0.27) {
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(4 + Math.cos(a) * 28, Math.sin(a) * 28);
        ctx.stroke();
      }
      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(4, 0, 29, -0.76, 0.76);
      ctx.stroke();
      break;
    }

    case 'dagues_venin': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      // Hilt
      ctx.fillStyle = '#14532D';
      ctx.beginPath();
      ctx.roundRect(-5, -3, 14, 6, 2);
      ctx.fill();
      ctx.stroke();
      // Curved venomous emerald blade
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.moveTo(9, -4);
      ctx.quadraticCurveTo(26, -9, 38, -2);
      ctx.quadraticCurveTo(24, 5, 9, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing venom edge & drip
      ctx.strokeStyle = '#BBF7D0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(13, -3.5);
      ctx.quadraticCurveTo(25, -7, 35, -2);
      ctx.stroke();
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.arc(30, 5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'chakram_solaire': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(20, 0, 17, 0, Math.PI * 2);
      ctx.arc(20, 0, 9.5, 0, Math.PI * 2, true);
      ctx.fill();
      ctx.stroke();
      // Solar flare teeth
      ctx.fillStyle = '#FEF08A';
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(20 + Math.cos(a) * 16, Math.sin(a) * 16);
        ctx.lineTo(20 + Math.cos(a + 0.16) * 23, Math.sin(a + 0.16) * 23);
        ctx.lineTo(20 + Math.cos(a + 0.32) * 16, Math.sin(a + 0.32) * 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'sceptre_givre': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      // Frosted iron staff
      ctx.fillStyle = '#1E3A8A';
      ctx.beginPath();
      ctx.roundRect(-12, -3.2, 54, 6.4, 3);
      ctx.fill();
      ctx.stroke();
      // Silver crescent cradle
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(48, 0, 11, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();
      // Floating ice crystal
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.moveTo(44, 0);
      ctx.lineTo(54, -10);
      ctx.lineTo(66, 0);
      ctx.lineTo(54, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(49, 0);
      ctx.lineTo(54, -5);
      ctx.lineTo(59, 0);
      ctx.lineTo(54, 5);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'marteau_tonnerre': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      // Wrapped war haft
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.roundRect(-10, -4, 48, 8, 3);
      ctx.fill();
      ctx.stroke();
      // Storm-forged cobalt hammer head
      ctx.fillStyle = '#1D4ED8';
      ctx.beginPath();
      ctx.roundRect(34, -20, 26, 40, 5);
      ctx.fill();
      ctx.stroke();
      // Gold trim caps
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(36, -20, 22, 5);
      ctx.fillRect(36, 15, 22, 5);
      // Electric lightning rune across face
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(43, -11);
      ctx.lineTo(51, -2);
      ctx.lineTo(44, 2);
      ctx.lineTo(52, 11);
      ctx.stroke();
      break;
    }

    case 'lance_dragon': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      // Crimson dragon-bone shaft
      ctx.fillStyle = '#7F1D1D';
      ctx.beginPath();
      ctx.roundRect(-14, -3.5, 62, 7, 3);
      ctx.fill();
      ctx.stroke();
      // Flame tassel
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.moveTo(44, 3);
      ctx.quadraticCurveTo(48, 16, 36, 15);
      ctx.quadraticCurveTo(41, 9, 40, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Golden dragon-wing spearhead
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(44, -6);
      ctx.lineTo(58, -14);
      ctx.lineTo(55, -5);
      ctx.lineTo(78, 0);
      ctx.lineTo(55, 5);
      ctx.lineTo(58, 14);
      ctx.lineTo(44, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gleaming ruby fuller
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(54, 0, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

export function drawSlashArcLegacy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  radius: number,
  progress: number,
  color: string,
  isCrit: boolean,
  style: SlashStyle = 'sweep'
): void {
  if (progress <= 0 || progress >= 1) return;
  const alpha = Math.sin(progress * Math.PI) * (isCrit ? 1 : 0.88);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.globalAlpha = alpha;

  if (style === 'thrust') {
    // Piercing spear/rapier sonic cone!
    const len = radius * (1.25 + progress * 0.65);
    const halfH = (isCrit ? 26 : 17) * (1 - progress * 0.45);
    ctx.save();
    ctx.shadowColor = isCrit ? '#F97316' : color;
    ctx.shadowBlur = isCrit ? 18 : 10;
    const grad = ctx.createLinearGradient(-radius * 0.4, 0, len, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.35, 0);
    ctx.lineTo(len * 0.35, -halfH);
    ctx.lineTo(len, 0);
    ctx.lineTo(len * 0.35, halfH);
    ctx.closePath();
    ctx.fill();

    // Inner razor lance core
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = isCrit ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.1, 0);
    ctx.lineTo(len * 1.06, 0);
    ctx.stroke();

    // Sonic rings along thrust
    ctx.strokeStyle = isCrit ? '#FEF08A' : color;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 2; i++) {
      const rx = len * (0.38 + i * 0.28);
      const ry = halfH * (1.2 - i * 0.35);
      ctx.beginPath();
      ctx.ellipse(rx, 0, 7, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  if (style === 'x_cross') {
    // Twin diagonal crimson/cyan X-rend (Assassin / Dual Blades)
    const reach = radius * (0.9 + progress * 0.35);
    const drawBand = (angle: number, c: string) => {
      ctx.save();
      ctx.rotate(angle);
      ctx.shadowColor = c;
      ctx.shadowBlur = isCrit ? 16 : 9;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-reach, 0);
      ctx.quadraticCurveTo(0, -(isCrit ? 16 : 11), reach, 0);
      ctx.quadraticCurveTo(0, isCrit ? 16 : 11, -reach, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-reach * 0.85, 0);
      ctx.quadraticCurveTo(0, -(isCrit ? 6 : 4), reach * 0.85, 0);
      ctx.quadraticCurveTo(0, isCrit ? 6 : 4, -reach * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawBand(-0.72, color);
    drawBand(0.72, isCrit ? '#FACC15' : '#FFFFFF');
    ctx.restore();
    return;
  }

  // Tapered multi-layer curved blade ribbon (sweep or heavy overhead cleave)
  const isOverhead = style === 'overhead';
  const startAngle = isOverhead ? -2.35 + progress * 0.95 : -1.75 + progress * 1.15;
  const span = (isCrit ? 2.35 : 1.75) * (1 - progress * 0.18);
  const endAngle = startAngle + span;
  const innerRatio = isCrit ? 0.44 : 0.6;

  // Outer motion-blur glow trail (echo ribbon slightly behind)
  ctx.save();
  ctx.globalAlpha = alpha * 0.45;
  ctx.strokeStyle = isCrit ? '#F97316' : color;
  ctx.lineWidth = isCrit ? 14 : 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.07, startAngle - 0.18, endAngle - 0.12);
  ctx.stroke();
  ctx.restore();

  // Main crescent ribbon with glow
  ctx.save();
  ctx.shadowColor = isCrit ? '#F97316' : color;
  ctx.shadowBlur = isCrit ? 18 : 10;
  ctx.beginPath();
  ctx.arc(0, 0, radius, startAngle, endAngle);
  // Taper the inner tail toward a sharp point at startAngle!
  ctx.arc(0, 0, radius * innerRatio, endAngle, startAngle + span * 0.12, true);
  ctx.lineTo(Math.cos(startAngle) * radius, Math.sin(startAngle) * radius);
  ctx.closePath();

  const fillGrad = ctx.createRadialGradient(0, 0, radius * innerRatio, 0, 0, radius);
  fillGrad.addColorStop(0, 'rgba(255,255,255,0.12)');
  fillGrad.addColorStop(0.55, color);
  fillGrad.addColorStop(1, isCrit ? '#FFFBEB' : '#FFFFFF');
  ctx.fillStyle = fillGrad;
  ctx.fill();

  ctx.strokeStyle = isCrit ? '#EA580C' : INK;
  ctx.lineWidth = isCrit ? 2.8 : 1.8;
  ctx.stroke();
  ctx.restore();

  // White-hot leading blade edge highlight
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = isCrit ? 4.5 : 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.96, startAngle + span * 0.35, endAngle);
  ctx.stroke();

  // Velocity sparks peppered along the trailing arc
  ctx.fillStyle = isCrit ? '#FEF08A' : '#FFFFFF';
  for (let i = 0; i < (isCrit ? 6 : 3); i++) {
    const a = startAngle + span * (0.2 + i * 0.14);
    const rr = radius * (0.88 + (i % 2) * 0.16);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, isCrit ? 3.2 : 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawLightningBoltLegacy(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  groundY: number,
  progress: number
): void {
  if (progress <= 0 || progress >= 1) return;
  const alpha = progress < 0.25 ? 1 : 1 - (progress - 0.25) / 0.75;
  const jitter = Math.sin(progress * 42) * 7;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);

  // Sky flare crown
  const skyGrad = ctx.createRadialGradient(targetX - 18, groundY - 460, 6, targetX - 18, groundY - 460, 110);
  skyGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
  skyGrad.addColorStop(0.45, 'rgba(56,189,248,0.55)');
  skyGrad.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = skyGrad;
  ctx.beginPath();
  ctx.arc(targetX - 18, groundY - 460, 110, 0, Math.PI * 2);
  ctx.fill();

  // Sky-to-target jagged main bolt
  const pts: [number, number][] = [
    [targetX - 36, groundY - 480],
    [targetX + 24 + jitter, groundY - 372],
    [targetX - 30 - jitter, groundY - 284],
    [targetX + 32 + jitter * 0.7, groundY - 192],
    [targetX - 16 - jitter * 0.5, groundY - 110],
    [targetX + 4, groundY - 12],
  ];

  // Outer electric cyan glow
  ctx.save();
  ctx.shadowColor = '#38BDF8';
  ctx.shadowBlur = 24;
  ctx.strokeStyle = '#0EA5E9';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.stroke();

  // Mid plasma cyan
  ctx.strokeStyle = '#7DD3FC';
  ctx.lineWidth = 9;
  ctx.stroke();

  // Pure white inner core
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();

  // Secondary twin branch forks + target crackle
  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(pts[1][0], pts[1][1]);
  ctx.lineTo(pts[1][0] + 46, pts[1][1] + 58);
  ctx.moveTo(pts[2][0], pts[2][1]);
  ctx.lineTo(pts[2][0] - 58, pts[2][1] + 62);
  ctx.lineTo(pts[2][0] - 42, pts[2][1] + 105);
  ctx.moveTo(pts[3][0], pts[3][1]);
  ctx.lineTo(pts[3][0] + 62, pts[3][1] + 52);
  ctx.stroke();

  // Twin ground electric shock rings
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(targetX, groundY, 22 + progress * 82, 8 + progress * 22, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(targetX, groundY, 14 + progress * 54, 5 + progress * 14, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawFireballLegacy(ctx: CanvasRenderingContext2D, x: number, y: number, radius = 22, facing: 1 | -1 = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  // Blazing comet plasma tail
  const tailGrad = ctx.createLinearGradient(-radius * 3.8, 0, radius * 0.4, 0);
  tailGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
  tailGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.72)');
  tailGrad.addColorStop(1, '#FDE047');
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(-radius * 3.8, 0);
  ctx.quadraticCurveTo(-radius * 1.4, -radius * 1.25, radius * 0.4, -radius * 0.72);
  ctx.lineTo(radius * 0.4, radius * 0.72);
  ctx.quadraticCurveTo(-radius * 1.4, radius * 1.25, -radius * 3.8, 0);
  ctx.closePath();
  ctx.fill();

  // Outer blaze glow
  ctx.shadowColor = '#F97316';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#EF4444';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Mid flame
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.arc(2.5, -1, radius * 0.74, 0, Math.PI * 2);
  ctx.fill();
  // White-hot core
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(4.5, -2, radius * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawArrowLegacy(ctx: CanvasRenderingContext2D, x: number, y: number, facing: 1 | -1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  // Speed slipstream
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-48, 0);
  ctx.lineTo(-14, 0);
  ctx.stroke();
  // Shaft
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.lineTo(24, 0);
  ctx.stroke();
  // Broadhead
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.moveTo(20, -5);
  ctx.lineTo(32, 0);
  ctx.lineTo(20, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Emerald feathers
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.lineTo(-26, -6);
  ctx.lineTo(-14, -5);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-14, 5);
  ctx.lineTo(-26, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawFrostOrbLegacy(ctx: CanvasRenderingContext2D, x: number, y: number, radius = 20): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0284C7';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#BAE6FD';
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.72);
  ctx.lineTo(radius * 0.62, 0);
  ctx.lineTo(0, radius * 0.72);
  ctx.lineTo(-radius * 0.62, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-3, -3, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawChakramLegacy(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.arc(0, 0, 8.5, 0, Math.PI * 2, true);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15);
    ctx.lineTo(Math.cos(a + 0.2) * 23, Math.sin(a + 0.2) * 23);
    ctx.lineTo(Math.cos(a + 0.4) * 15, Math.sin(a + 0.4) * 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFallingBladeLegacy(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(0, -14);
  ctx.stroke();
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.lineTo(5.5, -6);
  ctx.lineTo(0, -16);
  ctx.lineTo(-5.5, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-7, -14, 14, 3.5);
  ctx.restore();
}

export function drawFrostSpikesLegacy(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  groundY: number,
  progress: number
): void {
  if (progress <= 0 || progress >= 1) return;
  const rise = progress < 0.28 ? progress / 0.28 : 1;
  const alpha = progress > 0.65 ? 1 - (progress - 0.65) / 0.35 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  const spikes = [
    { dx: -54, h: 48, w: 14 },
    { dx: -26, h: 74, w: 17 },
    { dx: 0, h: 92, w: 20 },
    { dx: 28, h: 70, w: 17 },
    { dx: 54, h: 44, w: 14 },
  ];
  for (const sp of spikes) {
    const curH = sp.h * rise;
    ctx.fillStyle = '#7DD3FC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(centerX + sp.dx - sp.w * 0.5, groundY + 4);
    ctx.lineTo(centerX + sp.dx, groundY - curH);
    ctx.lineTo(centerX + sp.dx + sp.w * 0.5, groundY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.moveTo(centerX + sp.dx - sp.w * 0.12, groundY + 2);
    ctx.lineTo(centerX + sp.dx, groundY - curH * 0.85);
    ctx.lineTo(centerX + sp.dx + sp.w * 0.2, groundY + 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawGroundDecalLegacy(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  kind: 'crack' | 'scorch' | 'frost',
  alpha: number,
  scale = 1
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, groundY + 2);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  if (kind === 'scorch') {
    ctx.fillStyle = 'rgba(28, 16, 10, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (kind === 'frost') {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.52)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#1B120C';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-46, 2);
    ctx.lineTo(-18, -5);
    ctx.lineTo(0, 1);
    ctx.lineTo(24, -6);
    ctx.lineTo(48, 3);
    ctx.moveTo(-18, -5);
    ctx.lineTo(-28, 9);
    ctx.moveTo(0, 1);
    ctx.lineTo(10, 10);
    ctx.moveTo(24, -6);
    ctx.lineTo(36, 8);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSpeedLinesLegacy(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  alpha: number,
  color = '#FACC15'
): void {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha * 0.62;
  const cx = canvasW * 0.5;
  const cy = canvasH * 0.48;
  const outerR = Math.hypot(canvasW, canvasH) * 0.62;
  const innerR = Math.min(canvasW, canvasH) * 0.34;
  ctx.fillStyle = color;
  const count = 28;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const spread = i % 3 === 0 ? 0.026 : 0.014;
    const rIn = innerR + (i % 4) * 24;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
    ctx.lineTo(cx + Math.cos(a - spread) * outerR, cy + Math.sin(a - spread) * outerR);
    ctx.lineTo(cx + Math.cos(a + spread) * outerR, cy + Math.sin(a + spread) * outerR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawBruteLegacy(
  ctx: CanvasRenderingContext2D,
  pose: FighterPose,
  appearance: BruteAppearance,
  weaponId: WeaponId | null,
  groundY: number,
  scale = 1,
  equippedGear?: EquippedGear,
  weaponUpgradeTier = 0,
  gearCraft?: GearCraftVisuals
): void {
  const buildWidth =
    appearance.build === 'heavy' ? 1.18 : appearance.build === 'agile' ? 0.9 : 1.02;
  const buildHeight =
    appearance.build === 'heavy' ? 1.05 : appearance.build === 'agile' ? 0.98 : 1.0;

  // 1. Dual-layer contact shadow locked tightly beneath boot soles
  ctx.save();
  const shadowShrink = Math.max(0.38, 1 - pose.y / 210);
  const shadowAlpha = Math.max(0.18, 0.44 * shadowShrink);
  ctx.fillStyle = `rgba(24, 15, 9, ${shadowAlpha * 0.55})`;
  ctx.beginPath();
  ctx.ellipse(
    pose.x,
    groundY + 2,
    40 * scale * buildWidth * shadowShrink,
    11 * scale * shadowShrink,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.fillStyle = `rgba(18, 10, 6, ${shadowAlpha})`;
  ctx.beginPath();
  ctx.ellipse(
    pose.x,
    groundY + 1,
    27 * scale * buildWidth * shadowShrink,
    6.5 * scale * shadowShrink,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // 2. Main character transform
  ctx.save();
  const arcaneFloat =
    pose.classId === 'arcaniste' && pose.koAngle === 0 ? Math.sin(pose.breath * 1.2) * 4 + 5 : 0;
  ctx.translate(pose.x, groundY - pose.y - arcaneFloat);
  ctx.scale(pose.facing * pose.scaleX * scale, pose.scaleY * scale);
  if (pose.koAngle !== 0) {
    ctx.rotate(-pose.koAngle);
  }

  // Persistent Class Identity Ground Aura (behind character)
  if (pose.classId && pose.koAngle === 0) {
    const ch = pose.classCharges ?? 0;
    ctx.save();
    if (pose.classId === 'arcaniste') {
      // Glowing violet/cyan levitation rune ring under boots
      ctx.save();
      ctx.translate(0, arcaneFloat + 1);
      ctx.scale(1, 0.28);
      ctx.rotate(pose.capeWave * 0.4);
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        ctx.moveTo(Math.cos(a) * 29, Math.sin(a) * 29);
        ctx.lineTo(Math.cos(a + (Math.PI * 2) / 3) * 29, Math.sin(a + (Math.PI * 2) / 3) * 29);
      }
      ctx.stroke();
      ctx.restore();
    } else if (pose.classId === 'berserker') {
      // Rising crimson rage flames proportional to Frenzy charges
      const emberCount = 2 + Math.min(5, ch);
      for (let e = 0; e < emberCount; e++) {
        const phase = (pose.capeWave * 0.65 + e * 1.15) % 1;
        const ex = Math.sin(e * 2.4 + pose.capeWave * 0.9) * 24 * buildWidth;
        const ey = -10 - phase * 82;
        ctx.globalAlpha = (1 - phase) * (0.45 + Math.min(0.45, ch * 0.1));
        ctx.fillStyle = e % 2 === 0 ? '#EF4444' : '#FB923C';
        ctx.beginPath();
        ctx.arc(ex, ey, 3.8 + (ch >= 4 ? 2 : 0), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pose.classId === 'gladiateur' && ch > 0) {
      // Golden steel Bastion crest aura behind shoulders
      ctx.globalAlpha = 0.22 + ch * 0.08;
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -56, 38 + ch * 3, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (pose.classId === 'archer') {
      // Emerald wind ribbons near feet
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#22C55E';
      ctx.lineWidth = 2.2;
      for (let w = 0; w < 2; w++) {
        const wy = -14 - w * 18;
        const wx = -24 + ((pose.capeWave * 16 + w * 14) % 24);
        ctx.beginPath();
        ctx.moveTo(wx - 16, wy);
        ctx.quadraticCurveTo(wx, wy - 4, wx + 10, wy);
        ctx.stroke();
      }
    } else if (pose.classId === 'assassin') {
      // Dark indigo-cyan shadow smoke wisps behind fighter
      for (let s = 0; s < 3; s++) {
        const phase = (pose.capeWave * 0.5 + s * 0.33) % 1;
        ctx.globalAlpha = (1 - phase) * 0.5;
        ctx.fillStyle = s % 2 === 0 ? '#312E81' : '#06B6D4';
        ctx.beginPath();
        ctx.arc(-16 - phase * 18, -22 - s * 18 + Math.sin(pose.capeWave + s) * 6, 6 * (1 - phase * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Furie aura behind character
  if (pose.furieAura > 0.05) {
    ctx.save();
    ctx.globalAlpha = 0.36 * pose.furieAura;
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.ellipse(0, -58, 46 * buildWidth, 64 * buildHeight, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.55 * pose.furieAura;
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  const walk = Math.sin(pose.walkCycle);
  const walkOpp = Math.sin(pose.walkCycle + Math.PI);
  const breathY = Math.sin(pose.breath) * 2.2;

  const skin = pose.hitFlash > 0.45 ? '#FFFFFF' : appearance.skinColor;
  const skinDark = pose.hitFlash > 0.45 ? '#FFFFFF' : shadeHex(appearance.skinColor, 0.84);
  const outfit = pose.hitFlash > 0.45 ? '#FFFFFF' : appearance.primaryColor;
  const outfitDark = pose.hitFlash > 0.45 ? '#FFFFFF' : shadeHex(appearance.primaryColor, 0.74);
  const trim = pose.hitFlash > 0.45 ? '#FFFFFF' : appearance.secondaryColor;
  const hair = pose.hitFlash > 0.45 ? '#FFFFFF' : appearance.hairColor;

  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Cape (behind body — from accessory OR epic/legendary/mantle/robe armors)
  const armorPiece = equippedGear?.armor ? GEAR[equippedGear.armor] : undefined;
  const armorIdStr = equippedGear?.armor ?? '';
  const hasGearCape = Boolean(
    armorPiece &&
      (armorPiece.rarity === 'epique' ||
        armorPiece.rarity === 'legendaire' ||
        /manteau|cape|robe|archimage|olympe|valkyrie|empereur|spectre|ombre|pantheon|obsidienne|azur/.test(
          armorIdStr
        ))
  );
  if (appearance.accessory === 'cape' || hasGearCape) {
    ctx.save();
    ctx.translate(-8 * buildWidth, -74 * buildHeight + breathY);
    const wave1 = Math.sin(pose.capeWave) * 9;
    const wave2 = Math.cos(pose.capeWave * 1.35) * 12;
    const capeBase =
      pose.hitFlash > 0.45
        ? '#FFFFFF'
        : armorPiece
        ? shadeHex(armorPiece.accentColor, 0.88)
        : trim;
    ctx.fillStyle = capeBase;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.quadraticCurveTo(-26 + wave1 * 0.4, 24, -40 + wave2, 58);
    ctx.lineTo(-14 + wave1, 64);
    ctx.quadraticCurveTo(-8, 30, 8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rarity gold/violet/azure hem trim on epic/legendary capes
    if (pose.hitFlash <= 0.45 && armorPiece && (armorPiece.rarity === 'legendaire' || armorPiece.rarity === 'epique' || armorPiece.rarity === 'rare')) {
      ctx.strokeStyle =
        armorPiece.rarity === 'legendaire'
          ? '#FDE047'
          : armorPiece.rarity === 'epique'
          ? '#D8B4FE'
          : '#7DD3FC';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-36 + wave2 * 0.95, 54);
      ctx.lineTo(-15 + wave1, 59);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Flowing Aura Scarf behind shoulder when selected
  if (appearance.accessory === 'aura_scarf') {
    ctx.save();
    ctx.translate(-6 * buildWidth, -75 * buildHeight + breathY);
    const sw1 = Math.sin(pose.capeWave * 1.6) * 8;
    const sw2 = Math.cos(pose.capeWave * 2.1) * 10;
    ctx.fillStyle = pose.hitFlash > 0.45 ? '#FFFFFF' : trim;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.quadraticCurveTo(-22, -6 + sw1, -44, 6 + sw2);
    ctx.lineTo(-38, 16 + sw2);
    ctx.quadraticCurveTo(-18, 6 + sw1 * 0.6, 6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Back leg
  drawLeg(ctx, -6 * buildWidth, -34, walkOpp * 0.68, outfitDark, '#3B281E', skinDark);

  // Back arm (+ equipped off-hand Shield when carried)
  ctx.save();
  ctx.translate(-12 * buildWidth, -68 * buildHeight + breathY);
  ctx.rotate(pose.bodyLean * 0.5 + pose.offArmAngle);
  drawArm(ctx, skinDark, trim, appearance.outfitStyle === 'brawler');
  if (equippedGear?.shield) {
    ctx.save();
    ctx.translate(-4, 20);
    ctx.rotate(-0.2);
    drawEquippedShield(
      ctx,
      equippedGear.shield,
      pose.capeWave,
      gearCraft?.gems?.[equippedGear.shield],
      gearCraft?.enchants?.[equippedGear.shield]
    );
    ctx.restore();
  }
  ctx.restore();

  // Front leg
  drawLeg(ctx, 7 * buildWidth, -34, walk * 0.68, outfit, '#4D3426', skin);

  // Torso group
  ctx.save();
  ctx.translate(0, -34 + breathY);
  ctx.rotate(pose.bodyLean);

  const tw = 23 * buildWidth;
  const th = 42 * buildHeight;
  ctx.lineWidth = 3;
  ctx.fillStyle = outfit;
  ctx.beginPath();
  ctx.moveTo(-tw * 0.68, 2);
  ctx.quadraticCurveTo(-tw * 0.92, -th * 0.52, -tw * 0.98, -th);
  ctx.quadraticCurveTo(0, -th - 4, tw * 0.98, -th);
  ctx.quadraticCurveTo(tw * 0.92, -th * 0.52, tw * 0.68, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cel shade left side of torso
  ctx.fillStyle = outfitDark;
  ctx.beginPath();
  ctx.moveTo(-tw * 0.66, 1);
  ctx.quadraticCurveTo(-tw * 0.88, -th * 0.52, -tw * 0.93, -th + 1);
  ctx.lineTo(-tw * 0.16, -th + 1);
  ctx.lineTo(-tw * 0.22, 1);
  ctx.closePath();
  ctx.fill();

  // Top shoulder sunlight rim
  if (pose.hitFlash <= 0.45) {
    ctx.strokeStyle = 'rgba(255, 245, 225, 0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.82, -th + 2.5);
    ctx.quadraticCurveTo(0, -th - 1, tw * 0.82, -th + 2.5);
    ctx.stroke();
    ctx.strokeStyle = INK;
  }

  drawOutfitDetails(ctx, appearance.outfitStyle, tw, th, trim, skin, pose.hitFlash > 0.45);

  // Equipped Armor Overlay (visible stuff from Boutique!)
  if (equippedGear?.armor) {
    drawEquippedArmor(
      ctx,
      equippedGear.armor,
      tw,
      th,
      gearCraft?.gems?.[equippedGear.armor],
      gearCraft?.enchants?.[equippedGear.armor]
    );
  }

  // Equipped Amulet Pendant on Chest
  if (equippedGear?.amulet) {
    drawEquippedAmulet(
      ctx,
      equippedGear.amulet,
      th,
      pose.capeWave,
      gearCraft?.gems?.[equippedGear.amulet],
      gearCraft?.enchants?.[equippedGear.amulet]
    );
  }

  // Belt
  ctx.fillStyle = '#3B2316';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-tw * 0.74, -7, tw * 1.48, 9, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.roundRect(-4, -6, 10, 7, 1.5);
  ctx.fill();
  ctx.stroke();

  if (equippedGear?.shoulders) {
    drawEquippedShoulders(
      ctx,
      equippedGear.shoulders,
      tw,
      th,
      gearCraft?.gems?.[equippedGear.shoulders],
      gearCraft?.enchants?.[equippedGear.shoulders]
    );
  } else if (appearance.accessory === 'pauldron') {
    ctx.fillStyle = pose.hitFlash > 0.45 ? '#FFFFFF' : '#71717A';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-tw * 0.82, -th + 6, 13, Math.PI * 0.72, Math.PI * 2.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(-tw * 0.82, -th + 5, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.save();
  ctx.translate(2, -th - 17);
  drawHead(
    ctx,
    appearance,
    skin,
    skinDark,
    hair,
    trim,
    pose.expression,
    pose.capeWave,
    pose.hitFlash > 0.45
  );
  // Equipped Helmet Overlay (visible stuff from Boutique!)
  if (equippedGear?.helm) {
    drawEquippedHelm(
      ctx,
      equippedGear.helm,
      gearCraft?.gems?.[equippedGear.helm],
      gearCraft?.enchants?.[equippedGear.helm]
    );
  }
  // Stunned orbiting stars
  if (pose.stunned) {
    for (let s = 0; s < 3; s++) {
      const a = pose.capeWave * 1.1 + (s * Math.PI * 2) / 3;
      const sx = Math.cos(a) * 20;
      const sy = -30 + Math.sin(a) * 5;
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // Front arm + Weapon (+ Equipped Gauntlet overlay)
  ctx.save();
  ctx.translate(10 * buildWidth, -th + 10);
  ctx.rotate(pose.armSwing);
  drawArm(ctx, skin, trim, appearance.outfitStyle === 'brawler');
  if (equippedGear?.gloves) {
    drawEquippedGloves(
      ctx,
      equippedGear.gloves,
      gearCraft?.gems?.[equippedGear.gloves],
      gearCraft?.enchants?.[equippedGear.gloves]
    );
  }

  if (weaponId) {
    ctx.save();
    ctx.translate(4, 24);
    ctx.rotate(-0.45);
    drawWeaponLegacy(ctx, weaponId, 0.94, pose.furieAura, weaponUpgradeTier, Boolean(pose.venomCoated));
    ctx.restore();
  }
  ctx.restore();

  // Net trap visual
  if (pose.netted) {
    ctx.strokeStyle = '#C9A875';
    ctx.lineWidth = 2.2;
    for (let i = -18; i <= 18; i += 9) {
      ctx.beginPath();
      ctx.moveTo(i - 8, -th - 8);
      ctx.lineTo(i + 8, 12);
      ctx.moveTo(i + 8, -th - 8);
      ctx.lineTo(i - 8, 12);
      ctx.stroke();
    }
  }

  ctx.restore(); // end torso

  // Active Guard / Aegis Shield Energy Arc in front of Brute
  if (pose.guardActive) {
    ctx.save();
    ctx.strokeStyle = '#FBBF24';
    ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(8, -54, 48, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(24, -54, 22, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Burn flames rising on character
  if (pose.burning) {
    ctx.save();
    for (let f = 0; f < 3; f++) {
      const fx = -16 + f * 16 + Math.sin(pose.capeWave * 2 + f) * 4;
      const fy = -26 - ((pose.capeWave * 16 + f * 22) % 44);
      ctx.fillStyle = f % 2 === 0 ? '#F97316' : '#FACC15';
      ctx.beginPath();
      ctx.arc(fx, fy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Bleed droplets
  if (pose.bleeding) {
    ctx.save();
    for (let b = 0; b < 2; b++) {
      const bx = -10 + b * 22;
      const by = -58 + ((pose.capeWave * 14 + b * 18) % 36);
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Poison green toxic bubbles
  if (pose.poisoned) {
    ctx.save();
    for (let p = 0; p < 3; p++) {
      const px = -14 + p * 14 + Math.cos(pose.capeWave * 2 + p) * 3;
      const py = -22 - ((pose.capeWave * 13 + p * 19) % 42);
      ctx.fillStyle = p % 2 === 0 ? '#84CC16' : '#BEF264';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Frost ice crystals & chill sheen
  if (pose.frozen) {
    ctx.save();
    ctx.strokeStyle = '#38BDF8';
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.lineWidth = 2;
    for (const [cx, cy] of [
      [-18, -32],
      [18, -56],
      [0, -14],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx + 6, cy);
      ctx.lineTo(cx, cy + 8);
      ctx.lineTo(cx - 6, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Arcane Mana Barrier Translucent Dome
  if ((pose.manaShieldHp ?? 0) > 0 && pose.koAngle === 0) {
    ctx.save();
    const pulse = 0.5 + 0.5 * Math.sin(pose.capeWave * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, -56, 44 * buildWidth, 62 * buildHeight, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 0.45 + pulse * 0.35;
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, -56, 48 * buildWidth, 66 * buildHeight, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Orbiting Class Charge Orbs / Shadow Shards (unmistakable foreground identity!)
  if (pose.classId && pose.koAngle === 0) {
    const ch = pose.classCharges ?? 0;
    if (pose.classId === 'arcaniste') {
      const orbCount = Math.max(1, Math.min(3, ch));
      for (let i = 0; i < orbCount; i++) {
        const a = pose.capeWave * 0.95 + (i * Math.PI * 2) / orbCount;
        const ox = Math.cos(a) * 40;
        const oy = -72 + Math.sin(a) * 14;
        ctx.save();
        ctx.fillStyle = ch >= 3 ? '#F0ABFC' : '#A855F7';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.shadowColor = '#C084FC';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(ox, oy, ch >= 3 ? 6.5 : 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (pose.classId === 'assassin' && ch > 0) {
      const count = Math.min(3, ch);
      for (let i = 0; i < count; i++) {
        const a = -pose.capeWave * 1.15 + (i * Math.PI * 2) / count;
        const sx = Math.cos(a) * 34;
        const sy = -62 + Math.sin(a) * 12;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a);
        ctx.fillStyle = '#22D3EE';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(4, 0);
        ctx.lineTo(0, 7);
        ctx.lineTo(-4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Emerald Hunter's Mark Target Reticle above marked fighter!
  if ((pose.hunterMarks ?? 0) > 0 && pose.koAngle === 0) {
    ctx.save();
    const my = -126 + Math.sin(pose.capeWave * 2) * 3;
    const rot = pose.capeWave * 0.7;
    ctx.translate(0, my);
    ctx.rotate(rot);
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.moveTo(-16, 0);
    ctx.lineTo(-7, 0);
    ctx.moveTo(7, 0);
    ctx.lineTo(16, 0);
    ctx.moveTo(0, -16);
    ctx.lineTo(0, -7);
    ctx.moveTo(0, 7);
    ctx.lineTo(0, 16);
    ctx.stroke();
    ctx.fillStyle = '#BBF7D0';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle rising rarity / enchant sparkles when wearing Epic, Legendary, or Enchanted gear
  if (equippedGear && pose.koAngle === 0) {
    const eqList = Object.values(equippedGear).filter(Boolean) as GearId[];
    let hasLegend = false;
    let hasEpic = false;
    let enchantColor: string | null = null;
    for (const gId of eqList) {
      const p = GEAR[gId];
      if (p?.rarity === 'legendaire') hasLegend = true;
      else if (p?.rarity === 'epique') hasEpic = true;
      const eId = gearCraft?.enchants?.[gId];
      if (eId && ENCHANTS[eId]) enchantColor = ENCHANTS[eId].color;
    }
    if (hasLegend || hasEpic || enchantColor) {
      ctx.save();
      const sparkColor = enchantColor ?? (hasLegend ? '#FDE047' : '#D8B4FE');
      const count = hasLegend || enchantColor ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const phase = (pose.capeWave * 0.36 + i * 0.37) % 1;
        const gx = Math.sin(i * 2.3 + pose.capeWave * 0.7) * 26 * buildWidth;
        const gy = -18 - phase * 88;
        const sz = (1 - Math.abs(phase - 0.5) * 1.8) * (hasLegend ? 4.2 : 3.2);
        if (sz > 0.6) {
          ctx.globalAlpha = Math.max(0, (1 - phase) * 0.85);
          ctx.fillStyle = sparkColor;
          ctx.beginPath();
          ctx.moveTo(gx, gy - sz * 1.4);
          ctx.lineTo(gx + sz * 0.7, gy);
          ctx.lineTo(gx, gy + sz * 1.4);
          ctx.lineTo(gx - sz * 0.7, gy);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawCraftGemJewel(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, gemId?: GemId): void {
  if (!gemId || !GEMS[gemId]) return;
  ctx.save();
  ctx.fillStyle = GEMS[gemId].color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.25);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r * 1.25);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.35, Math.max(1, r * 0.32), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEquippedShoulders(
  ctx: CanvasRenderingContext2D,
  shouldersId: GearId,
  tw: number,
  th: number,
  gemId?: GemId,
  enchantId?: EnchantId
): void {
  const piece = GEAR[shouldersId];
  const shColor = piece?.accentColor ?? '#94A3B8';
  const rarity = piece?.rarity ?? 'commun';
  const isSpiked =
    rarity === 'epique' ||
    rarity === 'legendaire' ||
    /pique|pointe|dragon|berserker|fureur|titan|demon|ombre/.test(shouldersId);
  const isWinged = rarity === 'legendaire' || /olympe|valkyrie|astral|celeste|empereur|solaire/.test(shouldersId);
  const trimHex =
    enchantId && ENCHANTS[enchantId]
      ? ENCHANTS[enchantId].color
      : rarity === 'legendaire'
      ? '#FEF08A'
      : rarity === 'epique'
      ? '#E9D5FF'
      : rarity === 'rare'
      ? '#BAE6FD'
      : '#E2E8F0';

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  // Legendary / celestial shoulder wings or epic spikes behind domes
  if (isWinged) {
    ctx.fillStyle = trimHex;
    for (const [sx, dir] of [
      [-tw * 0.9, -1],
      [tw * 0.84, 1],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(sx, -th + 3);
      ctx.lineTo(sx + dir * 13, -th - 11);
      ctx.lineTo(sx + dir * 7, -th + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (isSpiked) {
    ctx.fillStyle = '#E2E8F0';
    for (const [sx, dir] of [
      [-tw * 0.88, -1],
      [tw * 0.82, 1],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(sx - dir * 3, -th - 3);
      ctx.lineTo(sx + dir * 9, -th - 13);
      ctx.lineTo(sx + dir * 4, -th + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Layered pauldron domes
  ctx.fillStyle = shColor;
  ctx.beginPath();
  ctx.arc(-tw * 0.85, -th + 5, rarity === 'legendaire' ? 15 : 13.5, Math.PI * 0.7, Math.PI * 2.14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(tw * 0.78, -th + 6, rarity === 'legendaire' ? 14 : 12.5, Math.PI * 0.88, Math.PI * 2.28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Metallic ridge highlight / enchant rim
  ctx.strokeStyle = trimHex;
  ctx.lineWidth = enchantId ? 2.4 : 1.7;
  ctx.beginPath();
  ctx.arc(-tw * 0.85, -th + 5, 9.5, Math.PI * 1.05, Math.PI * 1.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(tw * 0.78, -th + 6, 8.5, Math.PI * 1.1, Math.PI * 1.95);
  ctx.stroke();

  // Rivet or socketed gem
  if (gemId) {
    drawCraftGemJewel(ctx, -tw * 0.85, -th + 4, 3.6, gemId);
    drawCraftGemJewel(ctx, tw * 0.78, -th + 5, 3.2, gemId);
  } else {
    ctx.fillStyle = trimHex;
    ctx.beginPath();
    ctx.arc(-tw * 0.85, -th + 4, 2.8, 0, Math.PI * 2);
    ctx.arc(tw * 0.78, -th + 5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEquippedGloves(
  ctx: CanvasRenderingContext2D,
  glovesId: GearId,
  gemId?: GemId,
  enchantId?: EnchantId
): void {
  const piece = GEAR[glovesId];
  const glColor = piece?.accentColor ?? '#D97706';
  const rarity = piece?.rarity ?? 'commun';
  const isClaw = /griffe|assassin|ombre|venin|nuit/.test(glovesId);
  const isArcane = /mage|arcan|astral|run|myst|savant/.test(glovesId);
  const trimHex =
    enchantId && ENCHANTS[enchantId]
      ? ENCHANTS[enchantId].color
      : rarity === 'legendaire'
      ? '#FEF08A'
      : rarity === 'epique'
      ? '#E9D5FF'
      : '#E2E8F0';

  ctx.save();
  ctx.fillStyle = glColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-7.2, 12, 14.4, 15, 4);
  ctx.fill();
  ctx.stroke();

  // Cuff trim band
  ctx.fillStyle = trimHex;
  ctx.fillRect(-6.5, 13.5, 13, 3.2);

  if (isClaw) {
    ctx.fillStyle = '#F8FAFC';
    ctx.lineWidth = 1.4;
    for (const cx of [-4, 0, 4]) {
      ctx.beginPath();
      ctx.moveTo(cx - 1.5, 26);
      ctx.lineTo(cx, 32);
      ctx.lineTo(cx + 1.5, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (isArcane) {
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 21, 3.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (gemId) {
    drawCraftGemJewel(ctx, 0, 20.5, 3, gemId);
  }
  ctx.restore();
}

function drawEquippedArmor(
  ctx: CanvasRenderingContext2D,
  armorId: GearId,
  tw: number,
  th: number,
  gemId?: GemId,
  enchantId?: EnchantId
): void {
  const piece = GEAR[armorId];
  const fill = piece?.accentColor ?? '#64748B';
  const darkFill = shadeHex(fill, 0.72);
  const rarity = piece?.rarity ?? 'commun';
  const trimHex =
    enchantId && ENCHANTS[enchantId]
      ? ENCHANTS[enchantId].color
      : rarity === 'legendaire'
      ? '#FEF08A'
      : rarity === 'epique'
      ? '#E9D5FF'
      : rarity === 'rare'
      ? '#BAE6FD'
      : '#F1F5F9';

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;

  if (armorId === 'cuirasse_cloutee') {
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.roundRect(-tw * 0.72, -th + 5, tw * 1.44, th * 0.66, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    for (const rx of [-tw * 0.45, 0, tw * 0.45]) {
      ctx.beginPath();
      ctx.arc(rx, -th + 13, 2.3, 0, Math.PI * 2);
      ctx.arc(rx, -th + 25, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (armorId === 'cotte_argent') {
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.roundRect(-tw * 0.76, -th + 3, tw * 1.52, th * 0.72, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.5;
    for (let y = -th + 10; y < -10; y += 7) {
      ctx.beginPath();
      ctx.moveTo(-tw * 0.62, y);
      ctx.lineTo(tw * 0.62, y);
      ctx.stroke();
    }
  } else if (armorId === 'manteau_pyro') {
    ctx.fillStyle = '#7C2D12';
    ctx.beginPath();
    ctx.moveTo(-tw * 0.9, -th + 2);
    ctx.lineTo(tw * 0.9, -th + 2);
    ctx.lineTo(tw * 0.65, -th + 16);
    ctx.lineTo(0, -th + 24);
    ctx.lineTo(-tw * 0.65, -th + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.6, -th + 14);
    ctx.lineTo(0, -th + 21);
    ctx.lineTo(tw * 0.6, -th + 14);
    ctx.stroke();
  } else if (armorId === 'armure_pantheon') {
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.roundRect(-tw * 0.82, -th + 2, tw * 1.64, th * 0.74, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(0, -th + 8);
    ctx.lineTo(9, -th + 17);
    ctx.lineTo(0, -th + 27);
    ctx.lineTo(-9, -th + 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (/robe|archimage|toge|stole|manteau|myst|astral|arcan/.test(armorId)) {
    // Arcane Robe / Battle Mantle with V-collar & vertical gold/violet stole
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.82, -th + 2);
    ctx.lineTo(tw * 0.82, -th + 2);
    ctx.lineTo(tw * 0.74, -4);
    ctx.lineTo(-tw * 0.74, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central rune stole
    ctx.fillStyle = darkFill;
    ctx.fillRect(-5.5, -th + 4, 11, th - 10);
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.56, -th + 3);
    ctx.lineTo(0, -th + 17);
    ctx.lineTo(tw * 0.56, -th + 3);
    ctx.stroke();
  } else if (/harnais|peau|berserker|fureur|sang|buffle|rage/.test(armorId)) {
    // Barbarian Fur & Cross-Strap Harness
    ctx.fillStyle = darkFill;
    ctx.beginPath();
    ctx.roundRect(-tw * 0.85, -th + 1, tw * 1.7, 9.5, 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = fill;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.68, -th + 7);
    ctx.lineTo(tw * 0.62, -9);
    ctx.moveTo(tw * 0.68, -th + 7);
    ctx.lineTo(-tw * 0.62, -9);
    ctx.stroke();

    ctx.fillStyle = trimHex;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -th * 0.52, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (/tunique|cuir|justaucorps|cape_ombre|veste|ombre|eclaireur|pisteur|traqueur|chasseur|rodeur|assassin|nuit|foret/.test(armorId)) {
    // Agile Ranger / Assassin Fitted Vest with Diagonal Bandolier
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(-tw * 0.76, -th + 3, tw * 1.52, th * 0.7, 5);
    ctx.fill();
    ctx.stroke();

    // Diagonal leather bandolier
    ctx.strokeStyle = darkFill;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.64, -th + 5);
    ctx.lineTo(tw * 0.56, -10);
    ctx.stroke();
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.58, -th + 8);
    ctx.lineTo(tw * 0.5, -12);
    ctx.stroke();
  } else {
    // Sculpted Heavy Plate Cuirass (Gladiator / Titan / Colossus / Rare-Legendary Armors)
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(-tw * 0.82, -th + 2, tw * 1.64, th * 0.74, 7);
    ctx.fill();
    ctx.stroke();

    // Shaded lower plate & pectoral ridge
    ctx.fillStyle = darkFill;
    ctx.beginPath();
    ctx.roundRect(-tw * 0.72, -th * 0.48, tw * 1.44, th * 0.24, 3);
    ctx.fill();

    // Highlight chevron / crest emblem
    ctx.fillStyle = trimHex;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.45, -th + 10);
    ctx.lineTo(0, -th + 19);
    ctx.lineTo(tw * 0.45, -th + 10);
    ctx.lineTo(tw * 0.45, -th + 15);
    ctx.lineTo(0, -th + 24);
    ctx.lineTo(-tw * 0.45, -th + 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Enchanted glowing rune rim along armor silhouette
  if (enchantId && ENCHANTS[enchantId]) {
    ctx.strokeStyle = ENCHANTS[enchantId].color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.roundRect(-tw * 0.79, -th + 3, tw * 1.58, th * 0.69, 6);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Socketed chest gem jewel
  if (gemId) {
    drawCraftGemJewel(ctx, 0, -th + 19, 4.4, gemId);
  }

  ctx.restore();
}

function drawEquippedAmulet(
  ctx: CanvasRenderingContext2D,
  amuletId: GearId,
  th: number,
  wave: number,
  gemId?: GemId,
  enchantId?: EnchantId
): void {
  ctx.save();
  const piece = GEAR[amuletId];
  const gemColor = piece?.accentColor ?? '#FDE047';
  const rarity = piece?.rarity ?? 'commun';
  const haloColor = enchantId && ENCHANTS[enchantId] ? ENCHANTS[enchantId].color : gemColor;

  ctx.strokeStyle = rarity === 'legendaire' ? '#FEF08A' : '#FACC15';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-9, -th + 2);
  ctx.quadraticCurveTo(0, -th + 12, 9, -th + 2);
  ctx.stroke();

  if (rarity === 'epique' || rarity === 'legendaire' || enchantId) {
    ctx.save();
    ctx.globalAlpha = 0.32 + Math.sin(wave * 1.6) * 0.14;
    ctx.fillStyle = haloColor;
    ctx.beginPath();
    ctx.arc(0, -th + 11, rarity === 'legendaire' ? 9.5 : 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = gemColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -th + 5.5);
  ctx.lineTo(5, -th + 11);
  ctx.lineTo(0, -th + 16.5);
  ctx.lineTo(-5, -th + 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (gemId) {
    drawCraftGemJewel(ctx, 0, -th + 11, 2.5, gemId);
  }
  ctx.restore();
}

function drawEquippedShield(
  ctx: CanvasRenderingContext2D,
  shieldId: GearId,
  wave = 0,
  gemId?: GemId,
  enchantId?: EnchantId
): void {
  const piece = GEAR[shieldId];
  const accent = piece?.accentColor ?? '#3B82F6';
  const rarity = piece?.rarity ?? 'commun';
  const trimHex =
    enchantId && ENCHANTS[enchantId]
      ? ENCHANTS[enchantId].color
      : rarity === 'legendaire'
      ? '#FEF08A'
      : rarity === 'epique'
      ? '#E9D5FF'
      : '#E2E8F0';

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;

  if (shieldId === 'rondache_bois') {
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#71717A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (shieldId === 'ecu_chasseur') {
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(13, -11);
    ctx.lineTo(11, 8);
    ctx.lineTo(0, 18);
    ctx.lineTo(-11, 8);
    ctx.lineTo(-13, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#BBF7D0';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fill();
  } else if (shieldId === 'bouclier_spartiate') {
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(2, 8);
    ctx.lineTo(0, 2);
    ctx.lineTo(-2, 8);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
  } else if (shieldId === 'pavois_runique') {
    ctx.fillStyle = '#581C87';
    ctx.beginPath();
    ctx.roundRect(-13, -20, 26, 40, [6, 6, 12, 12]);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(0, 12);
    ctx.moveTo(-6, -4);
    ctx.lineTo(6, -4);
    ctx.moveTo(-5, 5);
    ctx.lineTo(5, 5);
    ctx.stroke();
  } else if (shieldId === 'egide_solaire') {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(15, -13);
    ctx.lineTo(14, 9);
    ctx.lineTo(0, 22);
    ctx.lineTo(-14, 9);
    ctx.lineTo(-15, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (/focus|tome|grimoire|orbe|cristal|codex|lanterne|relique|astral|arcane/.test(shieldId)) {
    // Floating Glowing Arcane Grimoire / Rune Orb Off-hand
    const bob = Math.sin(wave * 1.4) * 3;
    ctx.translate(0, bob);
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (/tome|grimoire|codex/.test(shieldId)) {
      ctx.fillStyle = shadeHex(accent, 0.72);
      ctx.beginPath();
      ctx.roundRect(-10, -13, 20, 26, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trimHex;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = trimHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 5.5, wave * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (/pavois|rempart|egide|bastion|mur|titan|colosse|olympe|empereur/.test(shieldId)) {
    // Tall Heavy Tower Shield
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(-14, -21, 28, 42, [6, 6, 13, 13]);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-10.5, -17, 21, 34, [4, 4, 9, 9]);
    ctx.stroke();
    ctx.fillStyle = trimHex;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (/targe|rondache|disque|cercle|buckler/.test(shieldId)) {
    // Agile Round Buckler
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = trimHex;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Classic Heater / Kite Shield tinted to item accentColor
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(14, -12);
    ctx.lineTo(12.5, 8);
    ctx.lineTo(0, 20);
    ctx.lineTo(-12.5, 8);
    ctx.lineTo(-14, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(0, 14);
    ctx.moveTo(-8, -3);
    ctx.lineTo(8, -3);
    ctx.stroke();
  }

  if (enchantId && ENCHANTS[enchantId]) {
    ctx.strokeStyle = ENCHANTS[enchantId].color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (gemId) {
    drawCraftGemJewel(ctx, 0, 0, 4.2, gemId);
  }
  ctx.restore();
}

function drawEquippedHelm(
  ctx: CanvasRenderingContext2D,
  helmId: GearId,
  gemId?: GemId,
  enchantId?: EnchantId
): void {
  const piece = GEAR[helmId];
  const accent = piece?.accentColor ?? '#3B82F6';
  const rarity = piece?.rarity ?? 'commun';
  const trimHex =
    enchantId && ENCHANTS[enchantId]
      ? ENCHANTS[enchantId].color
      : rarity === 'legendaire'
      ? '#FEF08A'
      : rarity === 'epique'
      ? '#E9D5FF'
      : '#F8FAFC';

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  if (helmId === 'heaume_gladiateur') {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(-14, -20);
    ctx.quadraticCurveTo(0, -37, 14, -20);
    ctx.quadraticCurveTo(0, -25, -14, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.arc(0, -4, 19, Math.PI, Math.PI * 2);
    ctx.lineTo(18, 2);
    ctx.lineTo(9, 2);
    ctx.lineTo(9, -6);
    ctx.lineTo(-9, -6);
    ctx.lineTo(-9, 2);
    ctx.lineTo(-18, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (helmId === 'capuche_ombre') {
    ctx.fillStyle = '#1E1B4B';
    ctx.beginPath();
    ctx.moveTo(-21, 10);
    ctx.quadraticCurveTo(-22, -26, 0, -27);
    ctx.quadraticCurveTo(22, -26, 20, 6);
    ctx.lineTo(14, -6);
    ctx.quadraticCurveTo(0, -14, -14, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#818CF8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.quadraticCurveTo(0, -14, 14, -6);
    ctx.stroke();
  } else if (helmId === 'couronne_fer') {
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(-17, -10);
    ctx.lineTo(-15, -26);
    ctx.lineTo(-7, -18);
    ctx.lineTo(0, -30);
    ctx.lineTo(7, -18);
    ctx.lineTo(15, -26);
    ctx.lineTo(17, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, -15, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (helmId === 'masque_dragon') {
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(-14, -15);
    ctx.quadraticCurveTo(-28, -24, -22, -35);
    ctx.quadraticCurveTo(-16, -24, -8, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, -15);
    ctx.quadraticCurveTo(28, -24, 22, -35);
    ctx.quadraticCurveTo(16, -24, 8, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.arc(0, -5, 19.5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.lineTo(16, -2);
    ctx.lineTo(0, -7);
    ctx.lineTo(-16, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (helmId === 'casque_pisteur') {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(-17, -15, 35, 7.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DCFCE7';
    ctx.beginPath();
    ctx.arc(4, -11.2, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (helmId === 'diademe_titan') {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-17, -11);
    ctx.lineTo(-14, -27);
    ctx.lineTo(-6, -18);
    ctx.lineTo(0, -33);
    ctx.lineTo(6, -18);
    ctx.lineTo(14, -27);
    ctx.lineTo(17, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(0, -17, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (/capuche|cagoule|voile|chapeau|ombre|nuit|rodeur|pisteur|traqueur|archer|assassin/.test(helmId)) {
    // Deep Shadowed Hood / Ranger Cowl
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-21, 9);
    ctx.quadraticCurveTo(-24, -25, -4, -29);
    ctx.lineTo(6, -26);
    ctx.quadraticCurveTo(22, -23, 20, 5);
    ctx.lineTo(14, -7);
    ctx.quadraticCurveTo(0, -15, -14, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.quadraticCurveTo(0, -15, 14, -7);
    ctx.stroke();
  } else if (/couronne|diademe|tiare|aureole|cercle|bandeau|astral|archimage|mage|savant/.test(helmId)) {
    // Royal / Arcane Crown & Diadem
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-17, -10);
    ctx.lineTo(-15, -26);
    ctx.lineTo(-7, -17);
    ctx.lineTo(0, -32);
    ctx.lineTo(7, -17);
    ctx.lineTo(15, -26);
    ctx.lineTo(17, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = trimHex;
    ctx.beginPath();
    ctx.arc(0, -16, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (/masque|visage|bandana|spectre/.test(helmId)) {
    // Sleek War Mask + Brow Plate
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -5, 18.5, Math.PI * 0.98, Math.PI * 2.02);
    ctx.lineTo(16, 1);
    ctx.lineTo(0, -4);
    ctx.lineTo(-16, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = trimHex;
    ctx.fillRect(-10, -7, 20, 3);
  } else if (/cornes|dragon|titan|demon|berserker|minotaure|crane|loup|ours|buffle|fureur|sang/.test(helmId)) {
    // Horned Barbarian / Titan War Helm
    ctx.fillStyle = rarity === 'legendaire' ? '#FDE047' : '#F3E8D2';
    for (const dir of [-1, 1] as const) {
      ctx.beginPath();
      ctx.moveTo(dir * 13, -14);
      ctx.quadraticCurveTo(dir * 28, -23, dir * 22, -35);
      ctx.quadraticCurveTo(dir * 15, -23, dir * 8, -17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -5, 19.5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.lineTo(15, -2);
    ctx.lineTo(0, -7);
    ctx.lineTo(-15, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (/heaume|cimier|gladiateur|legion|spartiate|valkyrie|olympe|empereur|centurion|paladin/.test(helmId)) {
    // Crested Gladiator / Imperial Plumed Helm
    ctx.fillStyle = trimHex;
    ctx.beginPath();
    ctx.moveTo(-15, -19);
    ctx.quadraticCurveTo(0, -39, 15, -19);
    ctx.quadraticCurveTo(0, -24, -15, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -5, 19, Math.PI * 0.96, Math.PI * 2.04);
    ctx.lineTo(17, 1);
    ctx.lineTo(8, 1);
    ctx.lineTo(8, -7);
    ctx.lineTo(-8, -7);
    ctx.lineTo(-8, 1);
    ctx.lineTo(-17, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Winged / Reinforced Steel Battle Helm
    if (rarity === 'epique' || rarity === 'legendaire') {
      ctx.fillStyle = trimHex;
      ctx.beginPath();
      ctx.moveTo(-15, -13);
      ctx.lineTo(-28, -28);
      ctx.lineTo(-16, -22);
      ctx.lineTo(-10, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -5, 19, Math.PI * 0.96, Math.PI * 2.04);
    ctx.lineTo(16, -1);
    ctx.lineTo(0, -7);
    ctx.lineTo(-16, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-16, -9);
    ctx.lineTo(16, -9);
    ctx.stroke();
  }

  if (gemId) {
    drawCraftGemJewel(ctx, 0, -13, 3.2, gemId);
  }
  ctx.restore();
}

function drawLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  angle: number,
  pantColor: string,
  bootColor: string,
  skinColor: string
): void {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(angle);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;

  ctx.fillStyle = pantColor;
  ctx.beginPath();
  ctx.roundRect(-7, -2, 14, 18, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.roundRect(-5, 13, 10, 10, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = bootColor;
  ctx.beginPath();
  ctx.moveTo(-6, 20);
  ctx.lineTo(6, 20);
  ctx.lineTo(13, 31);
  ctx.quadraticCurveTo(14, 35, 8, 35);
  ctx.lineTo(-7, 35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  skinColor: string,
  trimColor: string,
  wrapped: boolean
): void {
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.roundRect(-6, -3, 12, 26, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = wrapped ? '#EFE6D5' : trimColor;
  ctx.beginPath();
  ctx.roundRect(-6.5, 14, 13, 8, 2.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = wrapped ? '#EFE6D5' : skinColor;
  ctx.beginPath();
  ctx.arc(1, 25, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawOutfitDetails(
  ctx: CanvasRenderingContext2D,
  style: BruteAppearance['outfitStyle'],
  tw: number,
  th: number,
  trim: string,
  skin: string,
  flash: boolean
): void {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;

  if (style === 'gladiator') {
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.85, -th);
    ctx.lineTo(tw * 0.2, -th);
    ctx.lineTo(-tw * 0.85, -th * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = flash ? '#FFFFFF' : '#59331B';
    ctx.beginPath();
    ctx.moveTo(-tw * 0.78, -th + 2);
    ctx.lineTo(-tw * 0.45, -th + 2);
    ctx.lineTo(tw * 0.74, -6);
    ctx.lineTo(tw * 0.42, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'ronin') {
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.4, -th + 2);
    ctx.lineTo(tw * 0.45, -8);
    ctx.moveTo(tw * 0.4, -th + 2);
    ctx.lineTo(-tw * 0.15, -th * 0.42);
    ctx.stroke();
  } else if (style === 'champion') {
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.moveTo(0, -th + 8);
    ctx.lineTo(9, -th + 16);
    ctx.lineTo(0, -th + 25);
    ctx.lineTo(-9, -th + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'brawler') {
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.28, -th + 1);
    ctx.lineTo(tw * 0.35, -th + 1);
    ctx.lineTo(tw * 0.18, -7);
    ctx.lineTo(-tw * 0.12, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.roundRect(-tw * 0.55, -th, tw * 1.1, 6, 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  appearance: BruteAppearance,
  skin: string,
  skinDark: string,
  hair: string,
  trim: string,
  expression: FighterExpression,
  wave: number,
  flash: boolean
): void {
  ctx.lineWidth = 2.7;
  ctx.strokeStyle = INK;

  if (appearance.hairStyle === 'braid') {
    ctx.fillStyle = hair;
    const sway = Math.sin(wave) * 4;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.quadraticCurveTo(-28, 6 + sway, -24 + sway, 24);
    ctx.lineTo(-15 + sway, 20);
    ctx.quadraticCurveTo(-18, 6, -10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (appearance.accessory === 'headband') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#D93B26';
    const flutter = Math.sin(wave * 1.4) * 5;
    ctx.beginPath();
    ctx.moveTo(-15, -9);
    ctx.quadraticCurveTo(-29, -12 + flutter, -38, -4 + flutter);
    ctx.lineTo(-33, 3 + flutter);
    ctx.quadraticCurveTo(-25, -4, -14, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.roundRect(-16, -18, 33, 33, [14, 15, 11, 13]);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = skinDark;
  ctx.beginPath();
  ctx.arc(-8, 2, 7, 0.5, Math.PI * 1.3);
  ctx.fill();

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(-16, 1, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    // War Paint on face
    const wp = appearance.warPaint ?? 'none';
    if (wp === 'stripes') {
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-11, 2);
      ctx.lineTo(-4, 4);
      ctx.moveTo(-11, 6);
      ctx.lineTo(-4, 7.5);
      ctx.moveTo(11, 2);
      ctx.lineTo(16, 1);
      ctx.stroke();
    } else if (wp === 'fangs') {
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, 4);
      ctx.lineTo(-4, 8);
      ctx.lineTo(-1, 5);
      ctx.moveTo(11, 4);
      ctx.lineTo(14, 8);
      ctx.stroke();
    } else if (wp === 'flame') {
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(4, -15);
      ctx.lineTo(8, -9);
      ctx.lineTo(4, -6);
      ctx.lineTo(0, -9);
      ctx.closePath();
      ctx.fill();
    } else if (wp === 'rune') {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(4, -15);
      ctx.lineTo(4, -8);
      ctx.moveTo(1, -12);
      ctx.lineTo(7, -12);
      ctx.stroke();
    }

    if (appearance.accessory === 'scar') {
      ctx.strokeStyle = '#9E3329';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(4, -9);
      ctx.lineTo(10, 4);
      ctx.stroke();
    }

    if (expression === 'ko') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      for (const ex of [-1, 10]) {
        ctx.beginPath();
        ctx.moveTo(ex - 3, -4);
        ctx.lineTo(ex + 3, 2);
        ctx.moveTo(ex + 3, -4);
        ctx.lineTo(ex - 3, 2);
        ctx.stroke();
      }
    } else if (expression === 'hurt') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4, -4);
      ctx.lineTo(2, -1);
      ctx.lineTo(-4, 2);
      ctx.moveTo(13, -4);
      ctx.lineTo(7, -1);
      ctx.lineTo(13, 2);
      ctx.stroke();
    } else if (expression === 'victory') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      for (const ex of [-1, 10]) {
        ctx.beginPath();
        ctx.arc(ex, 0, 3.5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
    } else {
      const blinkPhase = (wave * 0.32) % 4.6;
      const isBlinking = expression === 'idle' && blinkPhase > 4.44;
      const irisColor = appearance.eyeColor ?? INK;
      for (const ex of [-1, 10]) {
        if (isBlinking) {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(ex - 3.5, -1);
          ctx.lineTo(ex + 3.5, -1);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.ellipse(ex, -1, 3.8, 4.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = irisColor;
          ctx.beginPath();
          ctx.arc(ex + 1.1, -1, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(ex + 1.3, -1, 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(ex + 0.5, -2.1, 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      const tilt = expression === 'fierce' ? 3.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(-5, -8 - tilt * 0.4);
      ctx.lineTo(3, -7 + tilt);
      ctx.moveTo(6, -7 + tilt);
      ctx.lineTo(14, -8 - tilt * 0.4);
      ctx.stroke();
    }

    if (appearance.accessory === 'eyepatch') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-15, -8);
      ctx.lineTo(14, -10);
      ctx.stroke();
      ctx.fillStyle = '#1E1510';
      ctx.beginPath();
      ctx.ellipse(-1, -1, 5.2, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Beard rendering before mouth
    const beard = appearance.beardStyle ?? 'none';
    if (beard === 'stubble') {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.roundRect(-10, 6, 26, 9, [2, 2, 9, 9]);
      ctx.fill();
      ctx.restore();
    } else if (beard === 'goatee') {
      ctx.fillStyle = hair;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-2, 9);
      ctx.lineTo(12, 9);
      ctx.lineTo(9, 19);
      ctx.quadraticCurveTo(5, 22, 1, 19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (beard === 'full_beard') {
      ctx.fillStyle = hair;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-12, 3);
      ctx.quadraticCurveTo(-11, 20, 4, 21);
      ctx.quadraticCurveTo(17, 19, 17, 5);
      ctx.quadraticCurveTo(8, 10, -12, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (beard === 'viking') {
      ctx.fillStyle = hair;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-13, 3);
      ctx.quadraticCurveTo(-12, 20, -2, 26);
      ctx.lineTo(5, 21);
      ctx.lineTo(12, 26);
      ctx.quadraticCurveTo(18, 18, 17, 5);
      ctx.quadraticCurveTo(6, 10, -13, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-4, 20, 5, 3.5);
      ctx.fillRect(8, 20, 5, 3.5);
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    if (expression === 'fierce') {
      ctx.fillStyle = '#6B1D1B';
      ctx.beginPath();
      ctx.roundRect(0, 6, 11, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(2, 7, 7, 2);
    } else if (expression === 'hurt' || expression === 'ko') {
      ctx.beginPath();
      ctx.arc(5, 10, 3.2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (expression === 'victory') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(5, 7, 5.5, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(1, 8);
      ctx.quadraticCurveTo(6, 10, 11, 7);
      ctx.stroke();
    }
  }

  if (appearance.accessory === 'headband') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#D93B26';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-16.5, -13, 34, 6.5, 2);
    ctx.fill();
    ctx.stroke();
  }

  drawHair(ctx, appearance.hairStyle, hair, trim, wave);
}

function drawHair(
  ctx: CanvasRenderingContext2D,
  style: BruteAppearance['hairStyle'],
  hairColor: string,
  trimColor: string,
  wave = 0
): void {
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;

  switch (style) {
    case 'spiky':
      ctx.beginPath();
      ctx.moveTo(-17, -7);
      ctx.lineTo(-22, -18);
      ctx.lineTo(-10, -18);
      ctx.lineTo(-9, -30);
      ctx.lineTo(1, -21);
      ctx.lineTo(9, -31);
      ctx.lineTo(14, -19);
      ctx.lineTo(22, -21);
      ctx.lineTo(16, -9);
      ctx.quadraticCurveTo(0, -15, -17, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'topknot':
      ctx.beginPath();
      ctx.arc(0, -13, 16, Math.PI * 1.05, Math.PI * 1.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-4, -27, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trimColor;
      ctx.fillRect(-9, -22, 10, 4);
      break;

    case 'mohawk':
      ctx.beginPath();
      ctx.moveTo(-8, -15);
      ctx.lineTo(-12, -31);
      ctx.lineTo(-1, -28);
      ctx.lineTo(5, -34);
      ctx.lineTo(12, -26);
      ctx.lineTo(15, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'braid':
      ctx.beginPath();
      ctx.arc(0, -12, 16.5, Math.PI * 0.95, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'shaggy':
      ctx.beginPath();
      ctx.moveTo(-18, -2);
      ctx.quadraticCurveTo(-20, -24, 0, -25);
      ctx.quadraticCurveTo(20, -24, 19, -6);
      ctx.lineTo(11, -12);
      ctx.lineTo(6, -7);
      ctx.lineTo(-2, -13);
      ctx.lineTo(-10, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'curls':
      for (const [cx, cy, r] of [
        [-13, -15, 7],
        [-5, -21, 8],
        [5, -21, 8],
        [13, -15, 7],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;

    case 'horned':
      ctx.fillStyle = '#78716C';
      ctx.beginPath();
      ctx.arc(0, -11, 18, Math.PI * 0.98, Math.PI * 2.04);
      ctx.lineTo(16, -6);
      ctx.lineTo(-17, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trimColor;
      ctx.beginPath();
      ctx.moveTo(-6, -28);
      ctx.quadraticCurveTo(2, -38, 12, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EFE6D5';
      ctx.beginPath();
      ctx.moveTo(-14, -15);
      ctx.quadraticCurveTo(-26, -24, -20, -32);
      ctx.quadraticCurveTo(-15, -24, -10, -19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'ponytail': {
      const sway = Math.sin(wave * 1.3) * 4;
      ctx.beginPath();
      ctx.moveTo(-10, -19);
      ctx.quadraticCurveTo(-28, -28 + sway, -32, -8 + sway);
      ctx.quadraticCurveTo(-24, -10 + sway * 0.5, -15, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -12, 16.5, Math.PI * 0.95, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trimColor;
      ctx.beginPath();
      ctx.roundRect(-17, -21, 7, 5, 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'crown':
      ctx.beginPath();
      ctx.arc(0, -12, 16, Math.PI * 0.98, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-15, -14);
      ctx.lineTo(-13, -29);
      ctx.lineTo(-5, -21);
      ctx.lineTo(1, -33);
      ctx.lineTo(7, -21);
      ctx.lineTo(14, -29);
      ctx.lineTo(16, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'bald':
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(3, -12, 8, Math.PI * 1.15, Math.PI * 1.55);
      ctx.stroke();
      break;
  }
}

export function drawPetLegacy(
  ctx: CanvasRenderingContext2D,
  petId: PetId,
  pose: PetPose,
  groundY: number,
  worldScale = 1
): void {
  if (pose.koAlpha <= 0.02) return;
  const def = PETS[petId];
  const s = def.scale * worldScale;

  ctx.save();
  ctx.globalAlpha = 0.35 * pose.koAlpha;
  ctx.fillStyle = '#190F09';
  ctx.beginPath();
  ctx.ellipse(pose.x, groundY + 3, 26 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = pose.koAlpha;
  ctx.translate(pose.x, groundY - pose.y);
  ctx.scale(pose.facing * pose.scaleX * s, pose.scaleY * s);

  const fur = pose.hitFlash > 0.45 ? '#FFFFFF' : def.furPrimary;
  const furDark = pose.hitFlash > 0.45 ? '#FFFFFF' : def.furSecondary;
  const stride = Math.sin(pose.runCycle) * 9;

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (petId === 'ours') {
    ctx.fillStyle = furDark;
    ctx.beginPath();
    ctx.roundRect(-26 + stride * 0.5, -22, 14, 24, 6);
    ctx.roundRect(10 - stride * 0.5, -22, 14, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(-2, -32, 34, 24, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(-18 - stride * 0.6, -20, 14, 23, 6);
    ctx.roundRect(16 + stride * 0.6, -20, 14, 23, 6);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(28, -42, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(20, -54, 6, 0, Math.PI * 2);
    ctx.arc(32, -54, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C9A482';
    ctx.beginPath();
    ctx.ellipse(40, -39, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(46, -42, 3.2, 0, Math.PI * 2);
    ctx.arc(32, -45, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = furDark;
    ctx.beginPath();
    ctx.moveTo(-24, -26);
    ctx.quadraticCurveTo(-38, -36 - stride * 0.4, -34, -44);
    ctx.quadraticCurveTo(-26, -34, -20, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = furDark;
    ctx.beginPath();
    ctx.roundRect(-20 + stride * 0.6, -18, 8, 20, 4);
    ctx.roundRect(10 - stride * 0.6, -18, 8, 20, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(-2, -25, 24, 13, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(-14 - stride * 0.7, -17, 8, 19, 4);
    ctx.roundRect(14 + stride * 0.7, -17, 8, 19, 4);
    ctx.fill();
    ctx.stroke();

    if (petId === 'chien') {
      ctx.fillStyle = '#C83E25';
      ctx.beginPath();
      ctx.roundRect(12, -35, 8, 16, 3);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#9BA3AE';
      ctx.beginPath();
      ctx.moveTo(8, -38);
      ctx.lineTo(18, -35);
      ctx.lineTo(14, -20);
      ctx.lineTo(4, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.arc(22, -34, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(15, -42);
    ctx.lineTo(12, -55);
    ctx.lineTo(22, -45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(27, -36, 13, 8 + pose.biteOpen * 5, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = petId === 'loup' ? '#FBBF24' : '#FFFFFF';
    ctx.beginPath();
    ctx.arc(25, -36, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(26, -36, 1.5, 0, Math.PI * 2);
    ctx.arc(39, -34, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCastRuneLegacy(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  radius: number,
  color: string,
  progress: number
): void {
  const alpha = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8);
  const r = radius * (0.75 + progress * 0.45);
  ctx.save();
  ctx.translate(x, groundY + 1);
  ctx.scale(1, 0.28);
  ctx.rotate(progress * Math.PI * 2.2);
  ctx.globalAlpha = alpha * 0.9;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#FFF7ED';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const nextA = ((i + 2) * Math.PI * 2) / 6;
    ctx.moveTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
    ctx.lineTo(Math.cos(nextA) * r * 0.88, Math.sin(nextA) * r * 0.88);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawImpactStarburstLegacy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  maxRadius: number,
  color: string,
  progress: number
): void {
  const alpha = Math.max(0, 1 - progress);
  const r = maxRadius * (0.35 + progress * 0.85);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(progress * 0.45);
  ctx.globalAlpha = alpha * 0.95;
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  const spikes = 10;
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i * Math.PI) / spikes;
    const rad = i % 2 === 0 ? r : r * 0.42;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bright core flash
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawArcaneMeteorLegacy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number
): void {
  ctx.save();
  ctx.translate(x, y);
  // Blazing cosmic tail
  const grad = ctx.createLinearGradient(-70, -110, 0, 0);
  grad.addColorStop(0, 'rgba(168, 85, 247, 0)');
  grad.addColorStop(0.55, 'rgba(192, 132, 252, 0.72)');
  grad.addColorStop(1, '#FDE047');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-88, -120);
  ctx.lineTo(radius * 0.7, -radius * 0.4);
  ctx.lineTo(-radius * 0.6, radius * 0.6);
  ctx.closePath();
  ctx.fill();

  // Outer violet ring
  ctx.shadowColor = '#A855F7';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#7E22CE';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Molten gold core
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawShieldWaveLegacy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  progress: number
): void {
  const alpha = Math.max(0, 1 - progress);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.globalAlpha = alpha * 0.95;

  // Golden Bastion shock-cone glow
  ctx.shadowColor = '#FACC15';
  ctx.shadowBlur = 16;
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 10 * (1 - progress * 0.45);
  ctx.beginPath();
  ctx.arc(0, 0, 44 + progress * 62, -Math.PI * 0.48, Math.PI * 0.48);
  ctx.stroke();

  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 5 * (1 - progress * 0.4);
  ctx.beginPath();
  ctx.arc(6, 0, 34 + progress * 52, -Math.PI * 0.4, Math.PI * 0.4);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(12, 0, 24 + progress * 40, -Math.PI * 0.3, Math.PI * 0.3);
  ctx.stroke();
  ctx.restore();
}

export function drawBloodWhirlwindLegacy(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  progress: number
): void {
  const alpha = progress < 0.15 ? progress / 0.15 : Math.max(0, 1 - (progress - 0.15) / 0.85);
  ctx.save();
  ctx.translate(x, groundY - 58);
  ctx.globalAlpha = alpha * 0.92;
  ctx.shadowColor = '#DC2626';
  ctx.shadowBlur = 14;
  for (let i = 0; i < 5; i++) {
    const ry = -42 + i * 22;
    const rx = 64 - Math.abs(i - 2) * 10;
    const rot = progress * Math.PI * 9 + i * 1.3;
    ctx.strokeStyle = i % 2 === 0 ? '#DC2626' : '#FB923C';
    ctx.lineWidth = 6.5 - i * 0.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(0, ry, rx, 15, 0, rot, rot + Math.PI * 1.45);
    ctx.stroke();

    // Inner bright steel slash accent
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, ry, rx * 0.85, 11, 0, rot + 0.3, rot + Math.PI * 0.9);
    ctx.stroke();
  }
  ctx.restore();
}

/** Crisp 4-point anime wind-up glint star before heavy strikes, crits, and class specials */
export function drawGlintStarLegacy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  progress: number
): void {
  if (progress <= 0 || progress >= 1) return;
  const pulse = Math.sin(progress * Math.PI);
  const r = radius * (0.45 + pulse * 0.85);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(progress * 0.9);
  ctx.globalAlpha = pulse;
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;

  // 4 long razor points
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.16;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();

  // Pure white inner glint
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Metallic golden X-spark deflection flare + shield dome ripple on Blocks & Perfect Parries */
export function drawClashFlareLegacy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  progress: number,
  isPerfect: boolean
): void {
  if (progress <= 0 || progress >= 1) return;
  const alpha = Math.max(0, 1 - progress);
  const r = (isPerfect ? 68 : 46) * (0.5 + progress * 0.85);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.shadowColor = color;
  ctx.shadowBlur = isPerfect ? 22 : 12;

  // Expanding metallic deflection ring
  ctx.strokeStyle = color;
  ctx.lineWidth = (isPerfect ? 5.5 : 3.5) * alpha;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // Sharp X-clash blades
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = (isPerfect ? 5 : 3.2) * alpha;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, -r * 0.82);
  ctx.lineTo(r * 0.82, r * 0.82);
  ctx.moveTo(r * 0.82, -r * 0.82);
  ctx.lineTo(-r * 0.82, r * 0.82);
  ctx.stroke();

  // Bright center flare
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(0, 0, (isPerfect ? 16 : 10) * alpha, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Slanted comic-book Technique Cut-In Ribbon in the upper arena sky (never overlaps fighters!) */
export function drawCutInBannerLegacy(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  title: string,
  subtitle: string,
  accentColor: string,
  progress: number
): void {
  if (progress <= 0 || progress >= 1) return;
  const easeIn = progress < 0.16 ? 1 - Math.pow(1 - progress / 0.16, 3) : 1;
  const easeOut = progress > 0.78 ? 1 - (progress - 0.78) / 0.22 : 1;
  const alpha = Math.max(0, Math.min(1, easeIn * easeOut));
  const slideX = (1 - easeIn) * -120 + (1 - easeOut) * 90;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(canvasW * 0.5 + slideX, 114);
  ctx.rotate(-0.025);

  const w = Math.min(canvasW * 0.72, 520);
  const h = 50;

  // Comic drop shadow
  ctx.fillStyle = 'rgba(15, 10, 7, 0.85)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.5 + 16, -h * 0.5 + 5);
  ctx.lineTo(w * 0.5 + 6, -h * 0.5 + 5);
  ctx.lineTo(w * 0.5 - 10, h * 0.5 + 5);
  ctx.lineTo(-w * 0.5, h * 0.5 + 5);
  ctx.closePath();
  ctx.fill();

  // Main slanted banner
  const grad = ctx.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
  grad.addColorStop(0, '#1B130F');
  grad.addColorStop(0.5, '#2A1D16');
  grad.addColorStop(1, '#1B130F');
  ctx.fillStyle = grad;
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5 + 14, -h * 0.5);
  ctx.lineTo(w * 0.5, -h * 0.5);
  ctx.lineTo(w * 0.5 - 14, h * 0.5);
  ctx.lineTo(-w * 0.5, h * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Left accent slash bar
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5 + 14, -h * 0.5);
  ctx.lineTo(-w * 0.5 + 32, -h * 0.5);
  ctx.lineTo(-w * 0.5 + 18, h * 0.5);
  ctx.lineTo(-w * 0.5, h * 0.5);
  ctx.closePath();
  ctx.fill();

  // Typography
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = accentColor;
  ctx.fillText(subtitle.toUpperCase(), 6, -12);

  ctx.font = '900 20px "Bricolage Grotesque", sans-serif';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeText(title, 6, 8);
  ctx.fillStyle = '#FFFBEB';
  ctx.fillText(title, 6, 8);

  ctx.restore();
}

/** Subtle rotating Panoply Resonance ground aura beneath boots for 4pc / 6pc Armor Set wearers */
export function drawSetAuraLegacy(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  color: string,
  tier: number,
  time: number
): void {
  if (tier < 4) return;
  const isFullSet = tier >= 6;
  ctx.save();
  ctx.translate(x, groundY + 1);
  ctx.scale(1, 0.27);
  ctx.rotate(time * (isFullSet ? 1.5 : 0.9));

  ctx.globalAlpha = isFullSet ? 0.65 : 0.42;
  ctx.strokeStyle = color;
  ctx.lineWidth = isFullSet ? 3.5 : 2.5;
  ctx.setLineDash(isFullSet ? [16, 8] : [12, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, isFullSet ? 48 : 40, 0, Math.PI * 2);
  ctx.stroke();

  if (isFullSet) {
    ctx.setLineDash([]);
    ctx.rotate(-time * 2.4);
    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 1.8;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}



/** Dessin encré (nouvelle direction artistique) ; l'ancien reste disponible sous le nom Legacy. */
export function drawBrute(...a: Parameters<typeof drawBruteInk>): void {
  drawBruteInk(...a);
}
export function drawPet(...a: Parameters<typeof drawPetInk>): void {
  drawPetInk(...a);
}

/** Effets encrés (nouvelle direction artistique) ; les anciens restent sous le suffixe Legacy. */
export { drawWeapon, drawSlashArc, drawLightningBolt, drawFireball, drawArrow, drawArcaneBolt, drawCannonBlast, drawIceShard, drawChakram, drawFallingBlade, drawFrostSpikes, drawGroundDecal, drawSpeedLines, drawImpactStarburst, drawArcaneMeteor, drawShieldWave, drawBloodWhirlwind, drawGlintStar, drawClashFlare, drawCutInBanner, drawDrop, drawPhase2Burst } from './ink/fx';
