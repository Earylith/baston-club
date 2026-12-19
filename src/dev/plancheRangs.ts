// Planche de contrôle des couleurs par rang (outil de développement, hors du jeu).
// Une ligne par classe, une colonne par rang : chaque personnage porte les pièces générées de ce rang.
import { GEAR } from '../game/catalog';
import { drawBruteFrontInk } from '../game/ink/front';
import { gearIconUrl } from '../game/ink/icons';
import type { FighterPose } from '../game/ink/pose';
import type { BruteAppearance, EquippedGear, GearId, GearSlot } from '../game/types';

const A = (p: Partial<BruteAppearance>): BruteAppearance => ({
  skinColor: '#E0A878', hairStyle: 'spiky', hairColor: '#1F1A17', outfitStyle: 'gladiator', primaryColor: '#C8372A', secondaryColor: '#2E5FB8',
  accessory: 'none', build: 'balanced', beardStyle: 'none', warPaint: 'none', eyeColor: '#5A3820', ...p,
});
const CLASSES: { short: string; name: string; a: BruteAppearance; w: string }[] = [
  { short: 'glad', name: 'Gladiateur', a: A({ warPaint: 'stripes' }), w: 'epee_large' },
  { short: 'bers', name: 'Berserker', a: A({ hairStyle: 'horned', beardStyle: 'viking', hairColor: '#B5541E', outfitStyle: 'brawler', build: 'heavy' }), w: 'hache' },
  { short: 'rod', name: 'Archer', a: A({ hairStyle: 'braid', hairColor: '#8A4B22', outfitStyle: 'nomad', primaryColor: '#4F6B3A', secondaryColor: '#C9A23A' }), w: 'arc_court' },
  { short: 'arca', name: 'Arcaniste', a: A({ hairStyle: 'ponytail', hairColor: '#E8E2D6', outfitStyle: 'tunic', skinColor: '#F0C49A', primaryColor: '#2B3566' }), w: 'baton_arcanique' },
  { short: 'assa', name: 'Assassin', a: A({ hairStyle: 'mohawk', outfitStyle: 'ronin', primaryColor: '#2E2B3C', secondaryColor: '#8E2A22', skinColor: '#B07A52' }), w: 'katana' },
];
const SLOTS: GearSlot[] = ['helm', 'shoulders', 'armor', 'gloves', 'amulet', 'shield'];
const TIERS = [1, 2, 3, 4, 5, 6, 7];
const idOf = (short: string, slot: GearSlot, t: number) => {
  const id = `${short}_${slot}_t${t}`;
  return (GEAR[id as GearId] ? id : null) as GearId | null;
};
const mode = new URLSearchParams(location.search).get('vue') ?? 'corps';
document.body.style.margin = '0';
document.body.style.background = '#E9D8B4';
document.body.style.fontFamily = 'sans-serif';

if (mode === 'corps') {
  const W = 190, H = 300, LEFT = 90;
  const cv = document.createElement('canvas');
  const dpr = 2;
  cv.width = (LEFT + W * TIERS.length) * dpr;
  cv.height = (30 + H * CLASSES.length) * dpr;
  cv.style.width = `${LEFT + W * TIERS.length}px`;
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#5A3A1E';
  ctx.font = '600 14px sans-serif';
  TIERS.forEach((t, i) => ctx.fillText(`Rang ${t}`, LEFT + i * W + 64, 20));
  CLASSES.forEach((c, r) => {
    const y0 = 30 + r * H;
    ctx.fillStyle = '#5A3A1E';
    ctx.font = '600 13px sans-serif';
    ctx.fillText(c.name, 8, y0 + H / 2);
    TIERS.forEach((t, i) => {
      const x0 = LEFT + i * W;
      ctx.fillStyle = (r + i) % 2 ? '#E4CFA4' : '#EBD9B2';
      ctx.fillRect(x0, y0, W, H);
      const g: EquippedGear = {};
      for (const s of SLOTS) (g as Record<string, GearId | null>)[s] = idOf(c.short, s, t);
      const missing = SLOTS.filter((s) => !(g as Record<string, GearId | null>)[s]);
      if (missing.length) {
        ctx.fillStyle = '#8A6A4A';
        ctx.font = '10px sans-serif';
        ctx.fillText(`sans : ${missing.join(', ')}`, x0 + 6, y0 + 14);
      }
      const pose = {
        x: x0 + W / 2, y: 0, facing: 1, scaleX: 1, scaleY: 1, bodyLean: 0, walkCycle: 0, armSwing: 0, offArmAngle: 0,
        breath: 1.2, expression: 'idle', hitFlash: 0, furieAura: 0, netted: false, koAngle: 0, capeWave: 1.4, classCharges: 0,
      } as unknown as FighterPose;
      drawBruteFrontInk(ctx, pose, c.a, c.w, y0 + H - 16, 0.95, g, 0);
    });
  });
} else {
  // Icônes : pour une classe, une ligne par emplacement, une colonne par rang.
  const c = CLASSES.find((x) => x.short === mode) ?? CLASSES[0];
  const tbl = document.createElement('table');
  tbl.style.borderCollapse = 'collapse';
  tbl.style.margin = '8px';
  const head = document.createElement('tr');
  head.innerHTML = `<th style="padding:4px 8px;color:#5A3A1E">${c.name}</th>` + TIERS.map((t) => `<th style="color:#5A3A1E">Rang ${t}</th>`).join('');
  tbl.appendChild(head);
  for (const s of SLOTS) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td style="padding:4px 8px;color:#5A3A1E;font-size:13px">${s}</td>` +
      TIERS.map((t) => {
        const id = idOf(c.short, s, t);
        const bg = t % 2 ? '#EBD9B2' : '#E4CFA4';
        return `<td style="background:${bg};width:96px;height:96px;text-align:center">${id ? `<img src="${gearIconUrl(s, id, 84)}" style="width:84px;height:84px;object-fit:contain">` : '—'}</td>`;
      }).join('');
    tbl.appendChild(tr);
  }
  document.body.appendChild(tbl);
}
(window as unknown as { __ok: boolean }).__ok = true;
