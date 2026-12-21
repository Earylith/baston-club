import { doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';
import { AuthUserState, getSharedFirebaseApp } from './authService';
import { SaveData, syncActiveSlot } from './storage';

function saveProgressScore(data: SaveData): number {
  return data.roster.reduce((acc, slot) => {
    const inv = slot.dailyChest?.chestInventory;
    const storedChests = inv
      ? (inv.commun ?? 0) +
        (inv.peu_commun ?? 0) +
        (inv.rare ?? 0) +
        (inv.epique ?? 0) +
        (inv.legendaire ?? 0)
      : 0;
    return (
      acc +
      slot.brute.level * 1000 +
      slot.brute.xp +
      slot.brute.wins * 40 +
      slot.brute.losses * 10 +
      Math.min(5000, slot.brute.gold * 0.1) +
      (slot.brute.shards ?? 0) * 3 +
      storedChests * 35 +
      (slot.dailyChest?.victoryChestsReady ?? 0) * 35 +
      (slot.brute.ownedGear?.length ?? 0) * 15 +
      (slot.brute.weapons?.length ?? 0) * 15
    );
  }, 0);
}

/** Choisit la sauvegarde la plus avancée entre le local et le cloud (évite d'écraser un perso avancé). */
export function pickRicherSave(local: SaveData, cloud: SaveData): SaveData {
  return saveProgressScore(cloud) > saveProgressScore(local) ? cloud : local;
}

export async function loadCloudSaveData(uid: string): Promise<SaveData | null> {
  const app = getSharedFirebaseApp();
  if (!app || !uid) return null;
  try {
    const db = getFirestore(app);
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const raw = snap.data() as { save?: SaveData } | undefined;
    if (!raw?.save || !Array.isArray(raw.save.roster) || raw.save.roster.length === 0) {
      return null;
    }
    return syncActiveSlot(raw.save);
  } catch {
    return null;
  }
}

export async function saveCloudSaveData(
  uid: string,
  data: SaveData,
  userMeta?: Pick<AuthUserState, 'email' | 'displayName' | 'provider'> | null
): Promise<boolean> {
  const app = getSharedFirebaseApp();
  if (!app || !uid) return false;
  try {
    const db = getFirestore(app);
    const clean = JSON.parse(JSON.stringify(syncActiveSlot(data))) as SaveData;
    const now = Date.now();
    const maxLevel = clean.roster.reduce((m, s) => Math.max(m, s.brute.level), clean.player.level);
    const totalWins = clean.roster.reduce((sum, s) => sum + s.brute.wins, 0);
    const payload: Record<string, unknown> = {
      save: clean,
      updatedAt: now,
      rosterCount: clean.roster.length,
      activeName: clean.player.name,
      maxLevel,
      totalWins,
    };
    if (userMeta) {
      if (userMeta.email) payload.email = userMeta.email;
      if (userMeta.displayName) payload.displayName = userMeta.displayName;
      if (userMeta.provider) payload.provider = userMeta.provider;
    }
    await setDoc(doc(db, 'users', uid), payload, { merge: true });
    return true;
  } catch {
    return false;
  }
}
