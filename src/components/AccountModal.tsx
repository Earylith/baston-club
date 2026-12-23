import React, { useState } from 'react';
import { Cloud, CloudOff, LogOut, Mail, ShieldCheck, UserCheck, Users, X } from 'lucide-react';
import { AuthUserState } from '../game/authService';
import { getBruteCombatClass } from '../game/balance';
import { CharacterSlot } from '../game/storage';
import type { AccountStatus } from '../game/useAccountSync';
import { BrutePortraitSvg } from './BrutePortraitSvg';

interface AccountModalProps {
  authUser: AuthUserState;
  playerName: string;
  playerLevel: number;
  status: AccountStatus;
  roster: CharacterSlot[];
  onSignOut: () => void;
  /** se déconnecte puis rouvre la fenêtre de connexion */
  onSwitchAccount: () => void;
  onClose: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  authUser,
  playerName,
  playerLevel,
  status,
  roster,
  onSignOut,
  onSwitchAccount,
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
                {playerName} · niveau {playerLevel}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#16100C] p-3.5 space-y-2" data-testid="account-roster">
            <p className="text-xs font-bold text-[#9A8670]">Personnages de ce compte</p>
            {roster.map((slot) => (
              <div key={slot.id} className="flex items-center gap-2.5">
                <BrutePortraitSvg appearance={slot.brute.appearance} equippedGear={slot.brute.equippedGear} size={34} className="shrink-0" />
                <span className="font-display text-sm font-extrabold text-[#FAF1E2]">{slot.brute.name}</span>
                <span className="ml-auto text-xs text-[#C8B092]">
                  {getBruteCombatClass(slot.brute).name}, niveau {slot.brute.level}
                </span>
              </div>
            ))}
          </div>

          {status === 'offline' ? (
            <div className="rounded-xl bg-[#3B1513] p-3 flex items-start gap-2.5 text-xs text-[#FECACA]">
              <CloudOff className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Le compte ne répond pas. Votre progression est gardée sur cet appareil et partira en ligne dès que possible.</span>
            </div>
          ) : (
            <div className="rounded-xl bg-[#14532D]/25 p-3 flex items-start gap-2.5 text-xs text-[#86EFAC]">
              <Cloud className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Partie enregistrée en ligne : vous la retrouvez sur vos autres appareils avec ce compte.</span>
            </div>
          )}

          <button
            type="button"
            data-testid="account-switch"
            onClick={onSwitchAccount}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2A1D14] hover:bg-[#3A281C] px-4 text-sm font-bold text-[#FAF1E2] cursor-pointer"
          >
            <Users className="w-4 h-4" />
            Changer de compte
          </button>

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
