const STAT_HINTS_KEY = 'baston_club_show_stat_hints_v1';

/** Préférence utilisateur : afficher ou masquer les explications détaillées des stats (true par défaut). */
export function getShowStatHints(): boolean {
  try {
    const raw = window.localStorage.getItem(STAT_HINTS_KEY);
    if (raw === '0' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function setShowStatHints(show: boolean): void {
  try {
    window.localStorage.setItem(STAT_HINTS_KEY, show ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}
