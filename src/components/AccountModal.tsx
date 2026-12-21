import React, { useState } from 'react';
import { Cloud, LogOut, Mail, ShieldCheck, UserCheck, X } from 'lucide-react';
import { AuthUserState } from '../game/authService';

interface AccountModalProps {
  authUser: AuthUserState;
  playerName: string;
  playerLevel: number;
  onSignOut: () => void;
  onClose: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  authUser,
  playerName,
  playerLevel,
  onSignOut,
  onClose,
}) => {
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mon compte Baston Club"
      data-testid="account-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90dvh] rounded-2xl border-2 border-[#4A3525] bg-[#1E1510] text-[#FAF1E2] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between gap-2 border-b border-[#33261D] bg-[#16100C] px-4 py-3">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#4ADE80]" />
            <h2 className="font-display text-lg font-extrabold text-[#FAF1E2]">
              Mon Compte
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-[#9A8670] hover:bg-[#2A1D14] hover:text-[#FAF1E2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5">
          <div className="rounded-xl border border-[#33261D] bg-[#16100C] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#9A8670]">Pseudo du compte</span>
              <span className="font-display text-sm font-extrabold text-[#FAF1E2]">
                {authUser.displayName || playerName}
              </span>
            </div>
            {authUser.email && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#9A8670] inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" /> Email
                </span>
                <span className="text-xs font-semibold text-[#E6D5BE] break-all text-right">
                  {authUser.email}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#9A8670] inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Connexion
              </span>
              <span className="rounded-md bg-[#14532D]/60 border border-[#22C55E]/40 px-2 py-0.5 text-[11px] font-bold text-[#4ADE80]">
                {authUser.provider === 'google' ? 'Google' : 'Email & Mot de passe'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#9A8670]">Combattant actif</span>
              <span className="text-xs font-bold text-[#FEF08A]">
                {playerName} · Niv. {playerLevel}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[#15803D]/40 bg-[#14532D]/20 p-3 flex items-start gap-2.5 text-xs text-[#86EFAC]">
            <Cloud className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Sauvegarde Cloud active :</strong> votre progression, votre roster et votre classement ELO sont automatiquement synchronisés entre PC et Mobile.
            </span>
          </div>

          <div className="pt-1 flex items-center justify-between gap-2">
            {!confirmLogout ? (
              <button
                type="button"
                data-testid="account-signout-ask"
                onClick={() => setConfirmLogout(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#7F1D1D] bg-[#2B1212] hover:bg-[#3F1616] px-3.5 text-xs font-bold text-[#FCA5A5] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Se déconnecter
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="account-signout-confirm"
                  onClick={() => {
                    onSignOut();
                    onClose();
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] hover:bg-[#EF4444] px-3.5 text-xs font-extrabold text-white cursor-pointer"
                >
                  Confirmer déconnexion
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmLogout(false)}
                  className="min-h-[40px] rounded-xl border border-[#3E2C1F] bg-[#241A14] px-2.5 text-xs font-bold text-[#C8B092] cursor-pointer"
                >
                  Annuler
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-xl bg-[#2A1D14] hover:bg-[#3A281C] px-4 text-xs font-bold text-[#FAF1E2] cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
