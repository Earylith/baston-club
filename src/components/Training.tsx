import React, { useEffect, useRef } from 'react';
import { ArrowDown, ArrowRight, Shield, Sparkles, Swords, Wind, X, Zap } from 'lucide-react';
import { firstSpell, Lesson, LESSON_ORDER } from '../game/training';
import { Brute } from '../game/types';

/** La consigne du moment, à la place du journal de combat. Hauteur fixe : la scène ne bouge pas d'une étape à l'autre. */
export const LessonPanel: React.FC<{ lesson: Lesson | null; done: number; message: string }> = ({ lesson, done, message }) => (
  <div data-testid="lesson-panel" data-lesson={lesson?.id ?? ''} className="min-h-[106px] min-w-0 flex-1 rounded-lg bg-[#241913] px-3 py-2.5 sm:min-h-[84px] short:min-h-[122px] short:flex-none">
      <div role="img" aria-label={`Étape ${Math.min(done + 1, LESSON_ORDER.length)} sur ${LESSON_ORDER.length}`} className="flex max-w-xs gap-1">
        {LESSON_ORDER.map((id, i) => (
          <span key={id} className={`h-1 flex-1 rounded-full ${i < done ? 'bg-[#E6A229]' : i === done && lesson ? 'bg-[#FAF1E2]' : 'bg-[#4A382C]'}`} />
        ))}
      </div>
      <div aria-live="polite" className="mt-2">
        {lesson ? (
          <>
            <p className="font-display text-base font-extrabold leading-tight text-[#FACC15] sm:text-lg">{lesson.title}</p>
            <p className="mt-0.5 text-[13px] font-semibold leading-snug text-[#FAF1E2] sm:text-sm">{lesson.text}</p>
          </>
        ) : (
          <p className="text-[13px] font-semibold leading-snug text-[#C8B092] sm:text-sm">{message}</p>
        )}
      </div>
  </div>
);

const ANSWERS = [
  { when: 'Il prépare une Frappe', Icon: Swords, color: '#FDE68A', answer: 'Garde', AnswerIcon: Shield, answerColor: '#93C5FD' },
  { when: 'Il est en garde', Icon: Shield, color: '#93C5FD', answer: 'Brise-Garde', AnswerIcon: Zap, answerColor: '#FDBA74' },
  { when: 'Il prépare un Coup Lourd', Icon: Zap, color: '#FCA5A5', answer: 'Feinte', AnswerIcon: Wind, answerColor: '#67E8F9' },
] as const;

const Answer: React.FC<{ when: string; Icon: typeof Swords; color: string; answer: string; AnswerIcon: typeof Swords; answerColor: string }> = ({ when, Icon, color, answer, AnswerIcon, answerColor }) => (
  <li className="flex items-center gap-2 rounded-lg bg-[#2A1E17] px-3 py-2.5 text-[13px] font-bold leading-tight sm:text-sm">
    <Icon className="h-4 w-4 shrink-0" style={{ color }} aria-hidden />
    <span className="min-w-0 flex-1">{when}</span>
    <ArrowRight className="h-4 w-4 shrink-0 text-[#8E7964]" aria-label="répondez par" />
    <span className="flex w-[6.6rem] shrink-0 items-center gap-1.5 font-display font-extrabold">
      <AnswerIcon className="h-4 w-4 shrink-0" style={{ color: answerColor }} aria-hidden />
      {answer}
    </span>
  </li>
);

/** Fin de la leçon : ce qu'on gagne, et les quatre réponses à retenir. */
export const TrainingDone: React.FC<{ player: Brute; reward: { xp: number; gold: number } | null; nextLevel: number; onContinue: () => void }> = ({ player, reward, nextLevel, onContinue }) => (
  <div role="dialog" aria-modal="true" aria-labelledby="training-title" data-testid="training-done" className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-3 sm:p-4">
    <div className="my-auto w-full max-w-md rounded-2xl border border-[#4A3525] bg-[#1E1510] p-4 text-[#FAF1E2] sm:p-6 short:max-w-3xl short:p-5">
      <h2 id="training-title" className="text-center font-display text-2xl font-extrabold sm:text-3xl">{reward ? 'Premier K.O. !' : 'K.O. !'}</h2>
      <p className="mt-1.5 text-center text-sm leading-snug text-[#E6D5BE] [text-wrap:balance]">
        {reward ? (
          <>
            Vous gagnez <strong className="text-[#4ADE80]">{reward.xp} XP</strong> et <strong className="text-[#FACC15]">{reward.gold} or</strong> : de quoi passer au niveau {nextLevel}.
          </>
        ) : (
          'Vous connaissez l’essentiel. Le reste s’apprend dans l’arène.'
        )}
      </p>

      <h3 className="mt-5 text-[13px] font-extrabold text-[#E8B54A] short:mt-4">Quatre réponses à retenir</h3>
      <ul className="mt-2 grid gap-1.5 short:grid-cols-2">
        {ANSWERS.map((a) => (
          <Answer key={a.answer} {...a} />
        ))}
        <Answer when="Le reste du temps" Icon={Swords} color="#C8B092" answer={firstSpell(player).word === 'sort' ? 'Sort' : 'Technique'} AnswerIcon={Sparkles} answerColor="#D8B4FE" />
      </ul>

      <button
        type="button"
        data-testid="training-continue"
        onClick={onContinue}
        className="comic-btn mt-5 flex min-h-[52px] w-full cursor-pointer items-center justify-center rounded-xl bg-[#E6A229] px-4 font-display text-base font-extrabold text-[#1E130D] hover:bg-[#F3B43D]"
      >
        {reward ? `Passer au niveau ${nextLevel}` : 'Retour à la cellule'}
      </button>
    </div>
  </div>
);

/** Dernier repère, dans la Cellule : où se trouvent les vrais adversaires. */
export const FirstFightHint: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  // sur un petit téléphone, « Combattre » est plus bas : on y descend (la marge compte le bouton et la barre du bas)
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);
  return (
  <div ref={ref} data-testid="first-fight-hint" className="flex shrink-0 scroll-mb-40 items-center gap-2.5 rounded-lg bg-[#E6A229] py-2 pl-3 pr-1.5 text-[#1E130D]">
    <ArrowDown className="lesson-hand h-5 w-5 shrink-0" aria-hidden />
    <p className="min-w-0 flex-1 text-[13px] font-bold leading-snug sm:text-sm">À vous maintenant : choisissez votre premier adversaire dans l’arène.</p>
    <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-black/10">
      <X className="h-4 w-4" />
    </button>
  </div>
  );
};
