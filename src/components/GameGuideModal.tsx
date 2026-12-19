import React, { useState } from 'react';
import { BookOpen, Shield, Sparkles, Swords, X } from 'lucide-react';
import { CLASS_GUIDE, STAT_GUIDE, STAT_GUIDE_BY_KEY } from '../game/gameGuide';
import { BuildClassId } from '../game/types';

interface GameGuideModalProps {
  initialTab?: 'classes' | 'stats';
  highlightClassId?: BuildClassId;
  onClose: () => void;
}

export const GameGuideModal: React.FC<GameGuideModalProps> = ({
  initialTab = 'classes',
  highlightClassId,
  onClose,
}) => {
  const [tab, setTab] = useState<'classes' | 'stats'>(initialTab);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guide des Classes et Statistiques"
      data-testid="game-guide-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90dvh] rounded-2xl border-2 border-[#4A3525] bg-[#1E1510] text-[#FAF1E2] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#33261D] bg-[#16100C] px-4 py-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#E8B54A]" />
            <h2 className="font-display text-lg font-extrabold text-[#FAF1E2]">
              Guide des Classes &amp; Statistiques
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le guide"
            className="rounded-lg p-1.5 text-[#9A8670] hover:bg-[#2A1D14] hover:text-[#FAF1E2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 border-b border-[#33261D] bg-[#16100C] px-4 py-2">
          <button
            type="button"
            onClick={() => setTab('classes')}
            className={`min-h-[40px] rounded-xl font-display text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'classes'
                ? 'bg-[#D94126] text-[#FFF8EE]'
                : 'bg-[#211813] text-[#C8B092] hover:text-[#FAF1E2]'
            }`}
          >
            <Swords className="w-4 h-4" />
            Les 5 Classes
          </button>
          <button
            type="button"
            onClick={() => setTab('stats')}
            className={`min-h-[40px] rounded-xl font-display text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'stats'
                ? 'bg-[#D94126] text-[#FFF8EE]'
                : 'bg-[#211813] text-[#C8B092] hover:text-[#FAF1E2]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Les 5 Statistiques
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'classes' ? (
            CLASS_GUIDE.map((c) => {
              const isCurrent = highlightClassId === c.id;
              return (
                <article
                  key={c.id}
                  className={`rounded-xl border p-4 space-y-2.5 ${
                    isCurrent
                      ? 'border-[#FACC15]/70 bg-[#2A1D14]'
                      : 'border-[#33261D] bg-[#16100C]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: c.accentColor }}
                      />
                      <h3 className="font-display text-base font-extrabold text-[#FAF1E2]">
                        {c.name}
                      </h3>
                      {isCurrent && (
                        <span className="rounded-full bg-[#FACC15]/20 border border-[#FACC15]/50 px-2 py-0.5 text-[10px] font-bold text-[#FEF08A]">
                          Votre classe
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {c.keyStats.map((sk) => (
                        <span
                          key={sk}
                          className="rounded-md bg-[#241A14] border border-[#3E2C1F] px-2 py-0.5 text-[10px] font-extrabold"
                          style={{ color: STAT_GUIDE_BY_KEY[sk].color }}
                        >
                          Stat clé : {STAT_GUIDE_BY_KEY[sk].short}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-[#E8B54A]">{c.tagline}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-[#211813] border border-[#2E2219] p-2.5 space-y-1">
                      <div className="font-bold text-[#FAF1E2]">Passif : {c.passiveName}</div>
                      <p className="text-[11px] text-[#C8B092] leading-relaxed">{c.passiveDetail}</p>
                    </div>
                    <div className="rounded-lg bg-[#211813] border border-[#2E2219] p-2.5 space-y-1">
                      <div className="font-bold text-[#FEF08A]">Ultime : {c.ultimateName}</div>
                      <p className="text-[11px] text-[#C8B092] leading-relaxed">{c.ultimateDetail}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#A8957D]">
                    <span>
                      <strong className="text-[#FAF1E2]">Ressource :</strong> {c.resourceName} — {c.howToCharge}
                    </span>
                    <span>
                      <strong className="text-[#FAF1E2]">Équipement :</strong> {c.offhandAdvice}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                    <div className="text-[#4ADE80]">
                      <strong>Forces :</strong> {c.strengths.join(' · ')}
                    </div>
                    <div className="text-[#FCA5A5]">
                      <strong>Faiblesses :</strong> {c.weaknesses.join(' · ')}
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#4ADE80]/35 bg-[#16100C] p-3 text-xs text-[#C8B092] leading-relaxed">
                <strong className="text-[#FAF1E2]">Theory-Building libre :</strong> toutes les classes peuvent monter les{' '}
                <strong>5 statistiques</strong> ! Les stats <span className="text-[#4ADE80] font-bold">★ Optimisées</span> de votre classe coûtent{' '}
                <strong>-15 % en Or</strong> à l’entraînement et donnent <strong>+1 point bonus</strong> au niveau ; les stats{' '}
                <span className="text-[#94A3B8] font-bold">○ Hybrides</span> restent totalement accessibles pour créer des builds surprises (Paladin anti-mage, Berserker critique, Mage-Tank…).
              </div>
              {STAT_GUIDE.map((s) => (
                <article
                  key={s.key}
                  className="rounded-xl border border-[#33261D] bg-[#16100C] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-lg px-2 py-0.5 font-mono-num text-xs font-extrabold bg-[#241A14] border border-[#3E2C1F]"
                        style={{ color: s.color }}
                      >
                        {s.short}
                      </span>
                      <h3 className="font-display text-base font-extrabold text-[#FAF1E2]">
                        {s.label}
                      </h3>
                    </div>
                    <span className="text-[11px] font-bold text-[#E8B54A]">{s.bestFor}</span>
                  </div>
                  <p className="text-xs text-[#E6D5BE]">{s.summary}</p>
                  <ul className="space-y-1 text-[11px] text-[#C8B092] list-disc pl-4">
                    {s.effects.map((eff, i) => (
                      <li key={i}>{eff}</li>
                    ))}
                  </ul>
                </article>
              ))}
              <div className="rounded-xl border border-[#3E2C1F] bg-[#241A14] p-3 text-xs text-[#C8B092] flex items-start gap-2">
                <Shield className="w-4 h-4 text-[#E8B54A] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#FAF1E2]">Astuce Mains Libres vs Bouclier :</strong> sans bouclier, vous gagnez un bonus de dégâts offensif ; avec un bouclier, vous bloquez plus de coups et parez aussi les flèches ennemies.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
