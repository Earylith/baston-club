import assert from 'node:assert/strict';
import test from 'node:test';
import { CloudSaveResult, mergeSaves, openAccount, sameProgress } from './accountSave';
import {
  createCharacterSlot,
  createDefaultSave,
  deleteCharacterFromRoster,
  hydrateSaveData,
  resetActiveCharacter,
  SaveData,
  stampChange,
  syncActiveSlot,
} from './storage';

/** Partie d'essai : un ou plusieurs personnages nommés, avec leur niveau et leurs victoires. */
function game(names: [name: string, level: number, wins: number][], extra: Partial<SaveData> = {}): SaveData {
  const slots = names.map(([name, level, wins], i) => {
    const slot = createCharacterSlot('gladiateur', name, 5000 + i * 31 + name.length * 977 + name.charCodeAt(0) * 13);
    slot.brute.level = level;
    slot.brute.wins = wins;
    return slot;
  });
  const base = createDefaultSave('gladiateur', 'Base', true);
  return {
    ...base,
    roster: slots,
    activeCharacterId: slots[0].id,
    player: slots[0].brute,
    history: slots[0].history,
    questProgress: slots[0].questProgress,
    dailyChest: slots[0].dailyChest,
    minigameStats: slots[0].minigameStats,
    fureur: slots[0].fureur,
    ...extra,
  };
}
const online = (save: SaveData, updatedAt = 1000): CloudSaveResult => ({ status: 'found', save, updatedAt });
const names = (save: SaveData) => save.roster.map((s) => s.brute.name).sort();
const ready = (o: ReturnType<typeof openAccount>) => {
  assert.equal(o.status, 'ready');
  return o as Extract<ReturnType<typeof openAccount>, { status: 'ready' }>;
};

test('changer de compte Google : on voit les personnages du nouveau compte, jamais ceux de l’ancien', () => {
  const compteA = game([['Yopo', 40, 300], ['Brisefer', 12, 40]], { ownerUid: 'A' });
  const compteB = game([['Lyra', 6, 9]]);
  // L'appareil affiche encore la partie de A (bien plus avancée) au moment où B se connecte.
  const opened = ready(openAccount({ uid: 'B', device: null, loose: null, cloud: online(compteB), owners: null }));
  assert.deepEqual(names(opened.save), ['Lyra']);
  assert.equal(opened.save.ownerUid, 'B');
  assert.equal(opened.guest, 'keep');
  // et A retrouve les siens en revenant
  const back = ready(openAccount({ uid: 'A', device: compteA, loose: null, cloud: online(compteA), owners: null }));
  assert.deepEqual(names(back.save), ['Brisefer', 'Yopo']);
});

test('partie d’avant les propriétaires : elle va au compte qui la partage, pas à un autre', () => {
  const ancienne = game([['Yopo', 41, 310]]);
  const compteA = game([['Yopo', 40, 300]]);
  const compteB = game([['Lyra', 6, 9]]);
  const chezB = ready(openAccount({ uid: 'B', device: null, loose: ancienne, cloud: online(compteB), owners: new Map() }));
  assert.deepEqual(names(chezB.save), ['Lyra'], 'la partie de A ne doit pas entrer dans le compte B');
  assert.equal(chezB.guest, 'keep', 'elle reste sur l’appareil');
  const chezA = ready(openAccount({ uid: 'A', device: null, loose: ancienne, cloud: online(compteA), owners: new Map() }));
  assert.equal(chezA.save.player.wins, 310, 'la copie qui a le plus joué est gardée');
  assert.equal(chezA.guest, 'clear');
});

test('compte neuf : le combattant joué sans compte le rejoint, sauf s’il appartient déjà à quelqu’un', () => {
  const invite = game([['Kaelen', 5, 12]]);
  const id = invite.player.id;
  const adopte = ready(openAccount({ uid: 'N', device: null, loose: invite, cloud: { status: 'absent' }, owners: new Map() }));
  assert.equal(adopte.save.ownerUid, 'N');
  assert.deepEqual(names(adopte.save), ['Kaelen']);
  assert.equal(adopte.guest, 'clear');

  const pris = openAccount({ uid: 'N', device: null, loose: invite, cloud: { status: 'absent' }, owners: new Map([[id, 'A']]) });
  assert.equal(pris.status, 'empty', 'le personnage du compte A ne passe pas au compte N');

  const mixte = game([['Kaelen', 5, 12], ['Yopo', 40, 300]]);
  const partage = ready(
    openAccount({ uid: 'N', device: null, loose: mixte, cloud: { status: 'absent' }, owners: new Map([[mixte.roster[1].id, 'A']]) })
  );
  assert.deepEqual(names(partage.save), ['Kaelen']);
  assert.ok(typeof partage.guest === 'object');
  assert.deepEqual(names(partage.guest as SaveData), ['Yopo']);
});

test('serveur muet : jamais pris pour un compte vide', () => {
  const invite = game([['Kaelen', 5, 12]]);
  const mien = game([['Lyra', 6, 9]], { ownerUid: 'B' });
  assert.deepEqual(openAccount({ uid: 'B', device: null, loose: invite, cloud: { status: 'error' }, owners: null }), {
    status: 'unreachable',
    save: null,
  });
  const horsLigne = openAccount({ uid: 'B', device: mien, loose: invite, cloud: { status: 'error' }, owners: null });
  assert.equal(horsLigne.status, 'unreachable');
  assert.deepEqual(names((horsLigne as { save: SaveData }).save), ['Lyra']);
  // compte vide mais propriétaires inconnus : on attend plutôt que de donner le personnage au mauvais compte
  assert.equal(openAccount({ uid: 'B', device: null, loose: invite, cloud: { status: 'absent' }, owners: null }).status, 'unreachable');
});

test('même compte sur deux appareils : rien ne se perd, une suppression reste une suppression', () => {
  const pc = game([['Lyra', 20, 100], ['Orso', 4, 6]], { ownerUid: 'B' });
  const [lyra, orso] = pc.roster;
  // Le téléphone a joué Lyra plus longtemps ; le PC a supprimé Orso.
  const tel: SaveData = JSON.parse(JSON.stringify(pc));
  tel.roster[0].brute.wins = 120;
  tel.player = tel.roster[0].brute;
  tel.touchedAt = { [lyra.id]: 900 };
  const pcApres = { ...deleteCharacterFromRoster(pc, orso.id), touchedAt: { [lyra.id]: 1200 } };
  assert.deepEqual(pcApres.deletedIds, [orso.id]);

  const fusion = mergeSaves(pcApres, tel);
  assert.deepEqual(names(fusion), ['Lyra'], 'Orso ne revient pas par le téléphone');
  assert.equal(fusion.player.wins, 120, 'les combats du téléphone sont gardés');
  assert.deepEqual(names(mergeSaves(tel, pcApres)), ['Lyra']);

  // Un personnage créé sur un seul appareil est gardé, avec trois personnages au plus.
  const autre = game([['Lyra', 20, 100], ['Vara', 2, 3], ['Drog', 3, 5]], { ownerUid: 'B' });
  autre.roster[0] = { ...lyra };
  const quatre = mergeSaves(pc, { ...autre, activeCharacterId: lyra.id, player: lyra.brute });
  assert.equal(quatre.roster.length, 3);
  assert.ok(names(quatre).includes('Lyra') && names(quatre).includes('Orso'));
});

test('à combats égaux, la dernière copie touchée par le joueur gagne ; la recharge de Fureur ne compte pas', () => {
  const base = game([['Lyra', 20, 100]], { ownerUid: 'B' });
  const id = base.player.id;
  const recharge = stampChange(base, { ...base, fureur: { ...base.fureur, current: 3 } }, 5000);
  assert.equal(recharge.touchedAt?.[id], undefined);
  const achat = stampChange(base, syncActiveSlot({ ...base, player: { ...base.player, gold: 12 } }), 4000);
  assert.equal(achat.touchedAt?.[id], 4000);
  assert.equal(mergeSaves(recharge, achat).player.gold, 12);
  assert.equal(mergeSaves(achat, recharge).player.gold, 12);
  assert.ok(sameProgress(achat, JSON.parse(JSON.stringify(achat))));
  assert.ok(!sameProgress(achat, recharge));
});

test('remise à zéro : seul le personnage actif repart de rien', () => {
  const save = game([['Lyra', 20, 100], ['Orso', 4, 6]], { ownerUid: 'B' });
  const neuf = resetActiveCharacter(save, 'archer', 'Lyra');
  assert.equal(neuf.roster.length, 2);
  assert.ok(names(neuf).includes('Orso'));
  assert.equal(neuf.player.level, 1);
  assert.equal(neuf.player.originId, 'archer');
  assert.ok(neuf.deletedIds?.includes(save.player.id));
  assert.equal(neuf.ownerUid, 'B');
});

test('rechargement : dégâts infligés et esquives des quêtes sont gardés, le propriétaire aussi', () => {
  const save = game([['Lyra', 20, 100]], { ownerUid: 'B' });
  save.questProgress = { ...save.questProgress, totalDamage: 4321, totalDodges: 17 };
  const relu = hydrateSaveData(JSON.parse(JSON.stringify(syncActiveSlot(save))));
  assert.ok(relu);
  assert.equal(relu.questProgress.totalDamage, 4321);
  assert.equal(relu.questProgress.totalDodges, 17);
  assert.equal(relu.ownerUid, 'B');
  assert.equal(hydrateSaveData({ roster: [] }), null);
  assert.equal(hydrateSaveData(undefined), null);
});

test('ancien classement : recalculé une seule fois, et le joueur est prévenu', () => {
  const save = game([['Yopo', 18, 110]]);
  save.player.losses = 12;
  save.player.elo = 1820;
  save.player.eloRev = undefined;
  const relu = hydrateSaveData(JSON.parse(JSON.stringify(syncActiveSlot(save))));
  assert.ok(relu);
  assert.ok((relu.player.elo ?? 0) < 1500 && (relu.player.elo ?? 0) >= 1300, `elo ${relu.player.elo}`);
  assert.match(relu.player.notice ?? '', /Nouveau classement/);
  const encore = hydrateSaveData(JSON.parse(JSON.stringify({ ...relu, player: { ...relu.player, notice: undefined } })));
  assert.equal(encore?.player.elo, relu.player.elo);
});
