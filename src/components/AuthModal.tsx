import React, { useState } from 'react';
import { Lock, LogIn, Mail, ShieldCheck, User, UserPlus, X } from 'lucide-react';
import {
  AuthUserState,
  GUEST_MAX_LEVEL,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../game/authService';
import { checkPseudoAvailability, formatPseudo, formatPseudoLive } from '../game/pvpService';
import { soundEngine } from '../game/soundEngine';
import { LogoMark } from './Logo';

interface AuthModalProps {
  defaultPseudo?: string;
  currentFighterId?: string;
  reason?: 'level5' | 'manual';
  initialMode?: 'signup' | 'login';
  onSuccess: (user: AuthUserState, chosenPseudo?: string) => void;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  defaultPseudo = '',
  currentFighterId,
  reason = 'manual',
  initialMode = 'signup',
  onSuccess,
  onClose,
}) => {
  const [mode, setMode] = useState<'signup' | 'login'>(initialMode);
  const [pseudo, setPseudo] = useState(() => formatPseudo(defaultPseudo));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogle = async () => {
    soundEngine.playClick();
    setError(null);
    setLoading(true);
    const res = await signInWithGoogle();
    setLoading(false);
    if (res.error || !res.user) {
      setError(res.error ?? 'Connexion Google annulée.');
      return;
    }
    soundEngine.playVictory();
    onSuccess(res.user);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playClick();
    setError(null);
    setLoading(true);

    const formattedPseudo = formatPseudo(pseudo);
    if (mode === 'signup') {
      if (formattedPseudo.length < 2) {
        setLoading(false);
        setError('Choisissez un pseudo de 2 à 12 caractères.');
        return;
      }
      setPseudo(formattedPseudo);
      const check = await checkPseudoAvailability(formattedPseudo, {
        excludeFighterId: currentFighterId,
      });
      if (!check.available) {
        setLoading(false);
        setError(check.reason ?? 'Ce pseudo est déjà pris.');
        return;
      }
    }

    const res =
      mode === 'signup'
        ? await signUpWithEmail(formattedPseudo, email, password)
        : await signInWithEmail(email, password);

    setLoading(false);
    if (res.error || !res.user) {
      setError(res.error ?? 'Une erreur est survenue.');
      return;
    }
    soundEngine.playVictory();
    onSuccess(res.user, mode === 'signup' ? formattedPseudo : undefined);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      data-testid="auth-modal"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/80 p-3 sm:p-4 overflow-y-auto"
    >
      <div className="parchment-panel w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl p-5 sm:p-6 space-y-4 my-auto">
        <div className="flex items-start justify-between gap-3">
          <LogoMark className="h-14 w-auto shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#B9321A]">
              {reason === 'level5' ? `Palier Niveau ${GUEST_MAX_LEVEL} atteint` : 'Compte Baston Club'}
            </p>
            <h2 id="auth-modal-title" className="font-display text-xl sm:text-2xl font-extrabold text-[#1E130D] mt-0.5">
              {mode === 'signup' ? 'Créer votre compte' : 'Connexion'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg text-[#5E4736] hover:text-[#1E130D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {reason === 'level5' ? (
          <div className="rounded-xl bg-[#241A15] text-[#FAF1E2] border border-[#E6A229] px-3.5 py-2.5 text-xs leading-relaxed flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#FACC15] shrink-0 mt-0.5" />
            <span>
              Vous pouvez jouer librement sans compte jusqu’au <strong>Niveau {GUEST_MAX_LEVEL}</strong>.
              Créez votre compte gratuit maintenant pour débloquer le <strong>Niveau 6+</strong>, entrer
              dans le classement en ligne et sauvegarder votre combattant !
            </span>
          </div>
        ) : (
          <p className="text-xs text-[#5E4736] leading-relaxed">
            Connectez-vous pour dépasser le Niveau {GUEST_MAX_LEVEL}, apparaître dans le classement en ligne
            et affronter les autres joueurs.
          </p>
        )}

        {/* Connexion Google (1 clic) */}
        <button
          type="button"
          disabled={loading}
          data-testid="auth-google-btn"
          onClick={handleGoogle}
          className="min-h-[48px] w-full rounded-xl bg-white hover:bg-[#EFEFEF] text-[#1F1F1F] text-[15px] font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.51 5.51 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.65z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z" />
            <path fill="#FBBC05" d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.57.38-2.29V6.61H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1z" />
            <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.1C6.23 6.86 8.88 4.75 12 4.75z" />
          </svg>
          <span>Continuer avec Google</span>
        </button>

        <div className="flex items-center gap-2 text-[11px] font-bold text-[#7A624B]">
          <span className="h-px flex-1 bg-[#2A1C14]/20" />
          <span>OU PAR EMAIL</span>
          <span className="h-px flex-1 bg-[#2A1C14]/20" />
        </div>

        {/* Switcher Créer un compte / Se connecter */}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#E8D2AC] p-1 border border-[#2A1C14]/20">
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`min-h-[36px] rounded-lg font-display text-xs font-extrabold cursor-pointer transition-colors ${
              mode === 'signup' ? 'bg-[#241A15] text-[#FAF1E2]' : 'text-[#5E4736] hover:text-[#1E130D]'
            }`}
          >
            Créer un compte
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`min-h-[36px] rounded-lg font-display text-xs font-extrabold cursor-pointer transition-colors ${
              mode === 'login' ? 'bg-[#241A15] text-[#FAF1E2]' : 'text-[#5E4736] hover:text-[#1E130D]'
            }`}
          >
            Se connecter
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-pseudo" className="block text-xs font-extrabold text-[#4A3525] mb-1">
                Pseudo
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7A624B]" />
                <input
                  id="auth-pseudo"
                  type="text"
                  required
                  minLength={2}
                  maxLength={12}
                  value={pseudo}
                  onChange={(e) => setPseudo(formatPseudoLive(e.target.value))}
                  placeholder="Ex: Kaelen, Ironfist…"
                  className="w-full min-h-[42px] rounded-xl bg-[#FFFDF8] border-2 border-[#2A1C14] pl-9 pr-3 text-sm font-bold text-[#1E130D] focus:outline-none focus:ring-2 focus:ring-[#D94126]"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-extrabold text-[#4A3525] mb-1">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7A624B]" />
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                className="w-full min-h-[42px] rounded-xl bg-[#FFFDF8] border-2 border-[#2A1C14] pl-9 pr-3 text-sm font-semibold text-[#1E130D] focus:outline-none focus:ring-2 focus:ring-[#D94126]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-extrabold text-[#4A3525] mb-1">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7A624B]" />
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 caractères minimum"
                className="w-full min-h-[42px] rounded-xl bg-[#FFFDF8] border-2 border-[#2A1C14] pl-9 pr-3 text-sm font-semibold text-[#1E130D] focus:outline-none focus:ring-2 focus:ring-[#D94126]"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-[#3A1512] border border-[#6E2A22] px-3 py-2 text-xs font-bold text-[#FCA5A5]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            data-testid="auth-submit-btn"
            className="comic-btn min-h-[46px] w-full rounded-xl bg-[#D94126] hover:bg-[#E84E32] text-[#FFF8EE] font-display text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            {mode === 'signup' ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
            <span>
              {loading
                ? 'Connexion…'
                : mode === 'signup'
                ? 'Créer mon compte'
                : 'Se connecter'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
