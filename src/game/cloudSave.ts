import { doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';
import { getSharedFirebaseApp } from './authService';
import { SaveData, syncActiveSlot } from './storage';

function saveProgressScore(data: SaveData): number {
  return data.roster.reduce(
    (acc, slot) =>
      acc +
      slot.brute.level * 1000 +
      slot.brute.xp +
      slot.brute.wins * 40 +
      slot.brute.losses * 10 +
      Math.min(5000, slot.brute.gold * 0.1),
    0
  );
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

export async function saveCloudSaveData(uid: string, data: SaveData): Promise<boolean> {
  const app = getSharedFirebaseApp();
  if (!app || !uid) return false;
  try {
    const db = getFirestore(app);
    const clean = JSON.parse(JSON.stringify(syncActiveSlot(data))) as SaveData;
    await setDoc(
      doc(db, 'users', uid),
      {
        save: clean,
        updatedAt: Date.now(),
      },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}
