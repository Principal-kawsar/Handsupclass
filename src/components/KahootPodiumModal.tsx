import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpenCheck,
  Crown,
  Flame,
  Medal,
  PartyPopper,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { QuizStandingRow } from '../lib/quizStandings';
import { getStudentAvatar } from '../lib/avatars';
import {
  playApplauseCheer,
  playDrumRoll,
  playRevealPop,
  playWinnerFanfare,
} from '../lib/audio';
import { useLanguage } from '../lib/i18n';
import { ConfettiBurst } from './ConfettiBurst';
import { StudentAvatarOrb } from './StudentAvatarOrb';

interface KahootPodiumModalProps {
  classTitle?: string;
  quizTitle?: string;
  standings: QuizStandingRow[];
  soundEnabled?: boolean;
  onOpenReports?: () => void;
  onOpenCertificates?: () => void;
  onOpenRevision?: () => void;
  onClose: () => void;
}

/**
 * Reveal stage:
 *  0 = Drum roll intro
 *  1 = 3rd place revealed
 *  2 = 2nd place revealed
 *  3 = 1st place CHAMPION revealed (fanfare + cheer + confetti!)
 */
export function KahootPodiumModal({
  classTitle,
  quizTitle,
  standings,
  soundEnabled = true,
  onOpenReports,
  onOpenCertificates,
  onOpenRevision,
  onClose,
}: KahootPodiumModalProps) {
  const { t, lang } = useLanguage();
  const top3 = standings.slice(0, 3);
  const runnersUp = standings.slice(3, 5);
  const [stage, setStage] = useState<number>(() => (top3.length === 0 ? 3 : 0));
  const [confettiKey, setConfettiKey] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const triggerFinaleCelebration = useCallback(() => {
    setStage(3);
    setConfettiKey((k) => k + 1);
    if (soundEnabled) {
      playWinnerFanfare();
      const cheerId = window.setTimeout(() => {
        playApplauseCheer();
      }, 420);
      timersRef.current.push(cheerId);
    }
  }, [soundEnabled]);

  const startRevealSequence = useCallback(() => {
    clearTimers();
    if (top3.length === 0) {
      setStage(3);
      return;
    }

    // Respect reduced-motion preference
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      triggerFinaleCelebration();
      return;
    }

    setStage(0);
    if (soundEnabled) playDrumRoll(720);

    const has3rd = Boolean(top3[2]);
    const has2nd = Boolean(top3[1]);

    let elapsed = 740;
    if (has3rd) {
      const id = window.setTimeout(() => {
        setStage(1);
        if (soundEnabled) playRevealPop();
      }, elapsed);
      timersRef.current.push(id);
      elapsed += 760;
    }

    if (has2nd) {
      const id = window.setTimeout(() => {
        setStage(2);
        if (soundEnabled) playRevealPop();
      }, elapsed);
      timersRef.current.push(id);
      elapsed += 880;
    }

    const finaleId = window.setTimeout(() => {
      triggerFinaleCelebration();
    }, elapsed);
    timersRef.current.push(finaleId);
  }, [clearTimers, top3, soundEnabled, triggerFinaleCelebration]);

  useEffect(() => {
    startRevealSequence();
    return () => clearTimers();
    // Run reveal sequence once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const handleSkipReveal = () => {
    clearTimers();
    triggerFinaleCelebration();
  };

  const first = top3[0] ?? null;
  const second = top3[1] ?? null;
  const third = top3[2] ?? null;

  const showThird = stage >= 1 && Boolean(third);
  const showSecond = stage >= 2 && Boolean(second);
  const showFirst = stage >= 3 && Boolean(first);

  return (
    <div
      className="fixed inset-0 z-[78] flex flex-col overflow-y-auto p-4 sm:p-8"
      style={{
        background:
          'radial-gradient(at 50% 18%, rgba(251,191,36,0.34), transparent 48%), radial-gradient(at 15% 20%, rgba(99,102,241,0.94), transparent 55%), radial-gradient(at 85% 22%, rgba(217,70,239,0.88), transparent 55%), radial-gradient(at 50% 95%, rgba(14,165,233,0.92), transparent 60%), linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t.kahootPodiumTitle}
    >
      <ConfettiBurst triggerKey={confettiKey} count={90} />

      <div className="max-w-5xl w-full mx-auto flex-1 flex flex-col justify-between gap-6">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-white/90 text-xs sm:text-sm font-semibold min-w-0">
            <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
            <span className="truncate">
              {classTitle}
              {quizTitle ? ` · ${quizTitle}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {stage < 3 && top3.length > 0 && (
              <button
                type="button"
                onClick={handleSkipReveal}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-extrabold cursor-pointer"
              >
                {t.kahootSkipRevealBtn}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.exit}
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Title Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-3xl bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 text-amber-950 flex items-center justify-center icon-orb-3d">
            <Trophy className="w-9 h-9 sm:w-11 sm:h-11" />
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            {t.kahootPodiumTitle}
          </h1>
          <p className="text-sm sm:text-base text-white/85 font-semibold">
            {stage < 3 && top3.length > 0 ? t.kahootDrumRollPrompt : t.kahootPodiumSubtitle}
          </p>
        </div>

        {/* Stage Content */}
        {top3.length === 0 ? (
          <div className="my-auto rounded-3xl bg-white/12 border border-white/22 backdrop-blur-lg p-10 text-center text-white/95 font-semibold">
            {t.kahootNoScansYet}
          </div>
        ) : (
          <div className="space-y-6 my-auto">
            {/* Best 3 Podium Pedestals */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 items-end max-w-4xl mx-auto pt-4">
              {/* 2nd Place (Left on Desktop) */}
              <div className="order-2 sm:order-1 flex flex-col items-center">
                {showSecond && second ? (
                  <div className="w-full flex flex-col items-center reveal-pop">
                    <div className="flex flex-col items-center text-center mb-3 space-y-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-200/90 text-slate-900 font-mono text-[11px] font-extrabold">
                        <Medal className="w-3.5 h-3.5" />
                        {t.kahootSecondPlace}
                      </span>
                      <StudentAvatarOrb cardNumber={second.cardNumber} size="lg" />
                      <div className="font-display text-xl font-extrabold text-white truncate max-w-[200px]">
                        {second.name}
                      </div>
                      <div className="text-xs font-semibold text-sky-200">
                        {lang === 'bn'
                          ? getStudentAvatar(second.cardNumber).titleBn
                          : getStudentAvatar(second.cardNumber).titleEn}
                      </div>
                    </div>

                    <div className="w-full rounded-t-3xl rounded-b-2xl bg-gradient-to-b from-slate-100/95 via-slate-300/90 to-slate-500/85 border-t-2 border-white text-slate-900 p-4 sm:p-5 sm:h-44 flex flex-col items-center justify-between shadow-[0_18px_40px_rgba(148,163,184,0.35)] relative overflow-hidden">
                      <div className="text-center z-10">
                        <div className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums">
                          {second.points}
                        </div>
                        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700">
                          {t.kahootPtsUnit}
                        </div>
                      </div>
                      <div className="text-xs font-mono font-bold text-slate-800 z-10 flex flex-wrap items-center justify-center gap-x-2">
                        <span>{t.kahootCorrectRatio(second.correct, second.answered)}</span>
                        <span>· {second.accuracy}%</span>
                      </div>
                      <div
                        className="absolute -bottom-5 right-3 font-display text-8xl font-black text-slate-900/10 select-none pointer-events-none"
                        aria-hidden="true"
                      >
                        2
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="hidden sm:block w-full h-44 rounded-t-3xl rounded-b-2xl bg-white/6 border border-dashed border-white/20" />
                )}
              </div>

              {/* 1st Place Champion (Center, Tallest) */}
              <div className="order-1 sm:order-2 flex flex-col items-center">
                {showFirst && first ? (
                  <div className="w-full flex flex-col items-center reveal-pop">
                    <div className="flex flex-col items-center text-center mb-3 space-y-1.5">
                      <Crown className="w-9 h-9 text-amber-300 drop-shadow-[0_4px_12px_rgba(251,191,36,0.75)]" />
                      <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-gradient-to-r from-yellow-300 to-amber-400 text-amber-950 font-mono text-[11px] font-extrabold shadow-md">
                        <Award className="w-3.5 h-3.5" />
                        {t.kahootChampionBadge}
                      </span>
                      <StudentAvatarOrb cardNumber={first.cardNumber} size="xl" />
                      <div className="font-display text-2xl sm:text-3xl font-extrabold text-white truncate max-w-[240px]">
                        {first.name}
                      </div>
                      <div className="text-xs font-bold text-amber-200">
                        {lang === 'bn'
                          ? getStudentAvatar(first.cardNumber).titleBn
                          : getStudentAvatar(first.cardNumber).titleEn}
                      </div>
                    </div>

                    <div className="w-full rounded-t-3xl rounded-b-2xl bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-500 border-t-2 border-yellow-100 text-amber-950 p-5 sm:p-6 sm:h-56 flex flex-col items-center justify-between shadow-[0_24px_60px_rgba(251,191,36,0.48)] relative overflow-hidden">
                      <div className="text-center z-10">
                        <div className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums">
                          {first.points}
                        </div>
                        <div className="text-xs font-mono font-extrabold uppercase tracking-wider text-amber-900">
                          {t.kahootPtsUnit}
                        </div>
                      </div>
                      <div className="text-xs font-mono font-extrabold text-amber-950/90 z-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                        <span>{t.kahootCorrectRatio(first.correct, first.answered)}</span>
                        <span>· {first.accuracy}%</span>
                        {first.bestStreak >= 2 && (
                          <span className="inline-flex items-center gap-0.5 text-rose-900">
                            <Flame className="w-3.5 h-3.5 fill-current" />
                            {first.bestStreak}
                          </span>
                        )}
                      </div>
                      <div
                        className="absolute -bottom-6 right-3 font-display text-9xl font-black text-amber-950/12 select-none pointer-events-none"
                        aria-hidden="true"
                      >
                        1
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-40 sm:h-56 rounded-t-3xl rounded-b-2xl bg-amber-300/10 border border-dashed border-amber-300/40 flex flex-col items-center justify-center gap-2 text-amber-200/90">
                    <Crown className="w-9 h-9 animate-pulse" />
                    <span className="font-mono text-xs font-extrabold tracking-widest uppercase">
                      {t.kahootFirstPlace}
                    </span>
                  </div>
                )}
              </div>

              {/* 3rd Place (Right on Desktop) */}
              <div className="order-3 flex flex-col items-center">
                {showThird && third ? (
                  <div className="w-full flex flex-col items-center reveal-pop">
                    <div className="flex flex-col items-center text-center mb-3 space-y-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-300/90 text-orange-950 font-mono text-[11px] font-extrabold">
                        <Medal className="w-3.5 h-3.5" />
                        {t.kahootThirdPlace}
                      </span>
                      <StudentAvatarOrb cardNumber={third.cardNumber} size="lg" />
                      <div className="font-display text-xl font-extrabold text-white truncate max-w-[200px]">
                        {third.name}
                      </div>
                      <div className="text-xs font-semibold text-fuchsia-200">
                        {lang === 'bn'
                          ? getStudentAvatar(third.cardNumber).titleBn
                          : getStudentAvatar(third.cardNumber).titleEn}
                      </div>
                    </div>

                    <div className="w-full rounded-t-3xl rounded-b-2xl bg-gradient-to-b from-orange-200 via-amber-500/90 to-orange-700/90 border-t-2 border-orange-100 text-orange-950 p-4 sm:p-5 sm:h-36 flex flex-col items-center justify-between shadow-[0_18px_40px_rgba(234,88,12,0.35)] relative overflow-hidden">
                      <div className="text-center z-10">
                        <div className="font-display text-3xl font-extrabold tabular-nums">
                          {third.points}
                        </div>
                        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-orange-950/85">
                          {t.kahootPtsUnit}
                        </div>
                      </div>
                      <div className="text-xs font-mono font-bold text-orange-950/90 z-10 flex flex-wrap items-center justify-center gap-x-2">
                        <span>{t.kahootCorrectRatio(third.correct, third.answered)}</span>
                        <span>· {third.accuracy}%</span>
                      </div>
                      <div
                        className="absolute -bottom-5 right-3 font-display text-8xl font-black text-orange-950/12 select-none pointer-events-none"
                        aria-hidden="true"
                      >
                        3
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="hidden sm:block w-full h-36 rounded-t-3xl rounded-b-2xl bg-white/6 border border-dashed border-white/20" />
                )}
              </div>
            </div>

            {/* Runners-Up (#4 & #5) */}
            {stage >= 3 && runnersUp.length > 0 && (
              <div className="max-w-2xl mx-auto">
                <div className="text-[11px] font-bold uppercase tracking-wider text-white/70 text-center mb-2">
                  {t.kahootRunnersUpTitle}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {runnersUp.map((row) => (
                    <div
                      key={row.cardNumber}
                      className="rounded-2xl bg-white/12 border border-white/22 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-white/18 text-white font-mono text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                          #{row.rank}
                        </span>
                        <StudentAvatarOrb cardNumber={row.cardNumber} size="xs" />
                        <div className="min-w-0">
                          <div className="font-display text-sm font-extrabold text-white truncate">
                            {row.name}
                          </div>
                          <div className="text-[11px] font-mono text-white/70 tabular-nums">
                            {t.kahootCorrectRatio(row.correct, row.answered)} · {row.accuracy}%
                          </div>
                        </div>
                      </div>
                      <div className="font-display text-lg font-extrabold text-amber-200 tabular-nums shrink-0">
                        {row.points}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 border-t border-white/15">
          {top3.length > 0 && (
            <button
              type="button"
              onClick={startRevealSequence}
              className="btn-3d btn-3d-amber inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t.kahootRevealPodiumAgain}
            </button>
          )}

          {onOpenCertificates && top3.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCertificates();
              }}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/60 text-amber-100 text-xs sm:text-sm font-bold cursor-pointer"
            >
              <Award className="w-4 h-4 text-amber-300" />
              {t.certBtn}
            </button>
          )}

          {onOpenRevision && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRevision();
              }}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-300/50 text-rose-100 text-xs sm:text-sm font-bold cursor-pointer"
            >
              <BookOpenCheck className="w-4 h-4 text-rose-300" />
              {t.revisionBtn}
            </button>
          )}

          {onOpenReports && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenReports();
              }}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              <BarChart3 className="w-4 h-4 text-sky-300" />
              {t.kahootOpenReport}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="btn-3d btn-3d-primary inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
          >
            <PartyPopper className="w-4 h-4" />
            {t.kahootBackToScan}
          </button>
        </div>
      </div>
    </div>
  );
}
