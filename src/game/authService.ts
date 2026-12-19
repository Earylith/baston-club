import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  Auth,
  User,
} from 'firebase/auth';

/** Niveau maximal jouable en invité sans créer de compte (passage Niv. 5 → 6 requiert un compte). */
export const GUEST_MAX_LEVEL = 5;

export interface AuthUserState {
  uid: string;
  email: string | null;
  displayName: string | null;
  isAnonymous: boolean;
  provider: 'guest' | 'google' | 'password';
}

export function getFirebaseConfigFromEnv() {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const apiKey = env.VITE_FIREBASE_API_KEY?.trim();
  const projectId = env.VITE_FIREBASE_PROJECT_ID?.trim();
  if (!apiKey || !projectId) return null;
  return {
    apiKey,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || `${projectId}.appspot.com`,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
    appId: env.VITE_FIREBASE_APP_ID?.trim() || '',
    measurementId: env.VITE_FIREBASE_MEASUREMENT_ID?.trim() || undefined,
  };
}

let sharedApp: FirebaseApp | null = null;
let sharedAuth: Auth | null = null;

export function getSharedFirebaseApp(): FirebaseApp | null {
  const cfg = getFirebaseConfigFromEnv();
  if (!cfg) return null;
  if (!sharedApp) {
    sharedApp = getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
    if (typeof window !== 'undefined' && cfg.measurementId) {
      try {
        getAnalytics(sharedApp);
      } catch {
        // Ignore analytics block
      }
    }
  }
  return sharedApp;
}

export function getSharedFirebaseAuth(): Auth | null {
  const app = getSharedFirebaseApp();
  if (!app) return null;
  if (!sharedAuth) sharedAuth = getAuth(app);
  return sharedAuth;
}

function mapFirebaseUser(user: User | null): AuthUserState | null {
  if (!user) return null;
  if (user.isAnonymous) {
    return {
      uid: user.uid,
      email: null,
      displayName: user.displayName,
      isAnonymous: true,
      provider: 'guest',
    };
  }
  const providerId = user.providerData[0]?.providerId;
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName || user.email?.split('@')[0] || 'Combattant',
    isAnonymous: false,
    provider: providerId === 'google.com' ? 'google' : 'password',
  };
}

/** Vrai si le joueur possède un vrai compte (Google ou Email/Mot de passe). */
export function hasPermanentAccount(user: AuthUserState | null): boolean {
  return Boolean(user && !user.isAnonymous);
}

/** Vrai si le joueur doit créer un compte pour continuer à monter au-delà du niveau 5. */
export function requiresAccountForNextLevel(level: number, user: AuthUserState | null): boolean {
  return level >= GUEST_MAX_LEVEL && !hasPermanentAccount(user);
}

export function subscribeAuthState(callback: (user: AuthUserState | null) => void): () => void {
  const auth = getSharedFirebaseAuth();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (u) => {
    callback(mapFirebaseUser(u));
  });
}

function translateAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Cet email est déjà utilisé. Essayez de vous connecter.';
    case 'auth/invalid-email':
      return 'Adresse email invalide.';
    case 'auth/weak-password':
      return 'Mot de passe trop court (6 caractères minimum).';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email ou mot de passe incorrect.';
    case 'auth/popup-closed-by-user':
      return 'Fenêtre Google fermée avant la fin de la connexion.';
    case 'auth/popup-blocked':
      return 'La fenêtre Google a été bloquée par votre navigateur.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Réessayez dans quelques instants.';
    default:
      return 'Impossible de se connecter pour le moment. Réessayez.';
  }
}

export async function signInWithGoogle(): Promise<{ user?: AuthUserState; error?: string }> {
  const auth = getSharedFirebaseAuth();
  if (!auth) return { error: 'Firebase n’est pas configuré sur cet environnement.' };
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    return { user: mapFirebaseUser(cred.user) ?? undefined };
  } catch (err) {
    return { error: translateAuthError(err) };
  }
}

export async function signUpWithEmail(
  pseudo: string,
  email: string,
  password: string
): Promise<{ user?: AuthUserState; error?: string }> {
  const cleanPseudo = pseudo.trim().slice(0, 18);
  if (cleanPseudo.length < 2) {
    return { error: 'Choisissez un pseudo d’au moins 2 caractères.' };
  }
  if (!email.trim().includes('@')) {
    return { error: 'Adresse email invalide.' };
  }
  if (password.length < 6) {
    return { error: 'Le mot de passe doit contenir au moins 6 caractères.' };
  }
  const auth = getSharedFirebaseAuth();
  if (!auth) return { error: 'Firebase n’est pas configuré sur cet environnement.' };
  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: cleanPseudo });
    return {
      user: {
        uid: cred.user.uid,
        email: cred.user.email,
        displayName: cleanPseudo,
        isAnonymous: false,
        provider: 'password',
      },
    };
  } catch (err) {
    return { error: translateAuthError(err) };
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user?: AuthUserState; error?: string }> {
  if (!email.trim().includes('@')) return { error: 'Adresse email invalide.' };
  if (password.length < 6) return { error: 'Mot de passe trop court.' };
  const auth = getSharedFirebaseAuth();
  if (!auth) return { error: 'Firebase n’est pas configuré sur cet environnement.' };
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return { user: mapFirebaseUser(cred.user) ?? undefined };
  } catch (err) {
    return { error: translateAuthError(err) };
  }
}

export async function signOutAccount(): Promise<void> {
  const auth = getSharedFirebaseAuth();
  if (!auth) return;
  try {
    await signOut(auth);
  } catch {
    // Ignore sign-out errors
  }
}
