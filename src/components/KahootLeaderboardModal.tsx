import { useEffect } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Crown,
  Flame,
  Minus,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import type { QuizStandingRow } from '../lib/quizStandings';
import { playRevealPop } from '../lib/audio';
import { useLanguage } from '../lib/i18n';
import { StudentAvatarOrb } from './StudentAvatarOrb';

interface KahootLeaderboardModalProps {
  classTitle?: string;
  quizTitle?: string;
  questionNumber: number; // 1-indexed
  totalQuestions: number;
  standings: QuizStandingRow[];
  isLastQuestion: boolean;
  soundEnabled?: boolean;
  onNextQuestion?: () => void;
  onShowPodium: () => void;
  onClose: () => void;
}

export function KahootLeaderboardModal({
  classTitle,
  quizTitle,
  questionNumber,
  totalQuestions,
  standings,
  isLastQuestion,
  soundEnabled = true,
  onNextQuestion,
  onShowPodium,
  onClose,
}: KahootLeaderboardModalProps) {
  const { t } = useLanguage();
  const top5 = standings.slice(0, 5);
  const maxPoints = Math.max(1, top5[0]?.points ?? 1);

  useEffect(() => {
    if (soundEnabled) {
      playRevealPop();
    }
  }, [soundEnabled, questionNumber]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === 'Enter') {
        e.stopPropagation();
        if (isLastQuestion) {
          onShowPodium();
        } else if (onNextQuestion) {
          onNextQuestion();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose, onNextQuestion, onShowPodium, isLastQuestion]);

  function getRowStyle(rank: number): string {
    if (rank === 1) {
      return 'bg-gradient-to-r from-amber-400/28 via-yellow-400/20 to-orange-500/22 border-amber-300/80 shadow-[0_14px_34px_-12px_rgba(251,191,36,0.45)]';
    }
    if (rank === 2) {
      return 'bg-gradient-to-r from-slate-200/22 via-sky-200/15 to-white/12 border-slate-200/60 shadow-[0_10px_28px_-14px_rgba(148,163,184,0.4)]';
    }
    if (rank === 3) {
      return 'bg-gradient-to-r from-orange-400/22 via-amber-500/14 to-rose-400/14 border-orange-300/55 shadow-[0_10px_28px_-14px_rgba(251,146,60,0.35)]';
    }
    return 'bg-white/12 border-white/22 hover:bg-white/16';
  }

  function getBarGradient(rank: number): string {
    if (rank === 1) return 'from-yellow-300 via-amber-400 to-orange-500';
    if (rank === 2) return 'from-sky-200 via-slate-200 to-indigo-300';
    if (rank === 3) return 'from-orange-300 via-amber-400 to-rose-400';
    return 'from-sky-400 via-indigo-400 to-fuchsia-400';
  }

  function getRankBadgeClass(rank: number): string {
    if (rank === 1) return 'bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 text-amber-950 shadow-lg';
    if (rank === 2) return 'bg-gradient-to-br from-slate-100 via-slate-200 to-slate-400 text-slate-900 shadow-md';
    if (rank === 3) return 'bg-gradient-to-br from-orange-300 via-amber-500 to-orange-700 text-white shadow-md';
    return 'bg-white/18 text-white border border-white/30';
  }

  return (
    <div
      className="fixed inset-0 z-[76] flex flex-col overflow-y-auto p-4 sm:p-8"
      style={{
        background:
          'radial-gradient(at 15% 12%, rgba(99,102,241,0.94), transparent 55%), radial-gradient(at 88% 18%, rgba(217,70,239,0.88), transparent 55%), radial-gradient(at 50% 92%, rgba(14,165,233,0.92), transparent 60%), linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t.kahootTop5Title}
    >
      <div className="max-w-4xl w-full mx-auto flex-1 flex flex-col justify-between gap-5">
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 text-amber-950 flex items-center justify-center shrink-0 icon-orb-3d">
              <Trophy className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight truncate">
                {t.kahootTop5Title}
              </h2>
              <p className="text-xs sm:text-sm text-sky-100/90 font-semibold truncate">
                {t.kahootTop5Sub(questionNumber, totalQuestions)}
                {classTitle ? ` · ${classTitle}` : ''}
                {quizTitle ? ` · ${quizTitle}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.exit}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Point Table */}
        {top5.length === 0 ? (
          <div className="my-auto rounded-3xl bg-white/12 border border-white/22 backdrop-blur-lg p-10 text-center space-y-3">
            <Sparkles className="w-10 h-10 text-amber-300 mx-auto" />
            <p className="text-base sm:text-lg font-semibold text-white/95">
              {t.kahootNoScansYet}
            </p>
          </div>
        ) : (
          <div className="my-auto space-y-3">
            {/* Table Header Row (Desktop) */}
            <div className="hidden sm:grid grid-cols-12 items-center px-4 text-[11px] font-bold uppercase tracking-wider text-white/65">
              <div className="col-span-2">{t.kahootColRank}</div>
              <div className="col-span-5">{t.kahootColStudent}</div>
              <div className="col-span-2 text-center">{t.kahootColStreak}</div>
              <div className="col-span-3 text-right">{t.kahootColPoints}</div>
            </div>

            {top5.map((row, idx) => {
              const barPct = Math.max(8, Math.round((row.points / maxPoints) * 100));
              const isNewEntry = questionNumber > 1 && row.prevRank === null;

              return (
                <div
                  key={row.cardNumber}
                  className={`relative overflow-hidden rounded-2xl border backdrop-blur-lg px-3.5 sm:px-4 py-3 sm:py-3.5 transition-all reveal-pop ${getRowStyle(
                    row.rank
                  )}`}
                  style={{ animationDelay: `${idx * 65}ms` }}
                >
                  <div className="relative z-10 grid grid-cols-12 items-center gap-2 sm:gap-3">
                    {/* Rank + Delta */}
                    <div className="col-span-2 flex items-center gap-1.5 sm:gap-2">
                      <span
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl font-mono text-sm sm:text-base font-extrabold flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeClass(
                          row.rank
                        )}`}
                      >
                        {row.rank === 1 ? <Crown className="w-5 h-5" /> : row.rank}
                      </span>

                      <div className="hidden xs:flex flex-col items-center leading-none min-w-[26px]">
                        {isNewEntry ? (
                          <span className="text-[10px] font-extrabold text-sky-300 tracking-tight">
                            {t.kahootNewBadge}
                          </span>
                        ) : row.rankDelta !== null && row.rankDelta > 0 ? (
                          <span className="inline-flex items-center text-[11px] font-mono font-extrabold text-emerald-300 tabular-nums">
                            <ArrowUpRight className="w-3.5 h-3.5 -mr-0.5" />
                            {row.rankDelta}
                          </span>
                        ) : row.rankDelta !== null && row.rankDelta < 0 ? (
                          <span className="inline-flex items-center text-[11px] font-mono font-extrabold text-rose-300 tabular-nums">
                            <ArrowDownRight className="w-3.5 h-3.5 -mr-0.5" />
                            {Math.abs(row.rankDelta)}
                          </span>
                        ) : (
                          <Minus className="w-3.5 h-3.5 text-white/40" />
                        )}
                      </div>
                    </div>

                    {/* Student Avatar + Name + Status */}
                    <div className="col-span-6 sm:col-span-5 flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <StudentAvatarOrb cardNumber={row.cardNumber} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-display text-sm sm:text-lg font-extrabold text-white truncate">
                            {row.name}
                          </span>
                          {row.lastCorrect === true && (
                            <CheckCircle2
                              className="w-4 h-4 text-emerald-300 shrink-0"
                              aria-label={t.kahootCorrectPill}
                            />
                          )}
                          {row.lastIsBonus && row.lastRoundPts > 0 && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-400 text-amber-950 text-[10px] font-extrabold shrink-0">
                              <Zap className="w-2.5 h-2.5 fill-current" />
                              2×
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-white/75 font-mono tabular-nums">
                          <span>#{String(row.cardNumber).padStart(2, '0')}</span>
                          <span>·</span>
                          <span>{row.accuracy}%</span>
                          <span className="hidden md:inline">
                            · {t.kahootCorrectRatio(row.correct, row.answered)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Streak */}
                    <div className="hidden sm:flex col-span-2 items-center justify-center">
                      {row.currentStreak >= 2 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gradient-to-r from-orange-500/80 to-rose-500/80 border border-orange-300/60 text-white font-mono text-xs font-extrabold tabular-nums">
                          <Flame className="w-3.5 h-3.5 fill-current" />
                          {row.currentStreak}
                        </span>
                      ) : row.currentStreak === 1 ? (
                        <span className="inline-flex items-center gap-1 text-amber-200/80 font-mono text-xs font-bold tabular-nums">
                          <Flame className="w-3.5 h-3.5" />1
                        </span>
                      ) : (
                        <span className="text-white/35 font-mono text-xs">—</span>
                      )}
                    </div>

                    {/* Points + Round Delta */}
                    <div className="col-span-4 sm:col-span-3 flex flex-col items-end justify-center leading-tight">
                      <div className="flex items-baseline gap-1.5">
                        {row.lastRoundPts > 0 && (
                          <span
                            className={`font-mono text-xs sm:text-sm font-extrabold tabular-nums ${
                              row.lastCorrect ? 'text-emerald-300' : 'text-sky-200'
                            }`}
                          >
                            {t.kahootRoundPts(row.lastRoundPts)}
                          </span>
                        )}
                        <span className="font-display text-lg sm:text-2xl font-extrabold text-white tabular-nums">
                          {row.points}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-wide text-white/70">
                        {t.kahootPtsUnit}
                      </span>
                    </div>
                  </div>

                  {/* Animated Score Progress Bar */}
                  <div className="relative z-10 mt-2.5 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${getBarGradient(
                        row.rank
                      )} transition-all duration-700 ease-out`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/15">
          <div className="text-[11px] sm:text-xs font-medium text-white/70">
            {t.kahootAutoTip}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            {!isLastQuestion && top5.length > 0 && (
              <button
                type="button"
                onClick={onShowPodium}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-white/12 hover:bg-white/22 border border-white/25 text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                <Trophy className="w-4 h-4 text-amber-300" />
                {t.kahootPodiumBtn}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-white/12 hover:bg-white/22 border border-white/25 text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              {t.exit}
            </button>

            {isLastQuestion ? (
              <button
                type="button"
                onClick={onShowPodium}
                disabled={top5.length === 0}
                className="btn-3d btn-3d-amber inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl text-sm font-extrabold disabled:opacity-45 cursor-pointer"
              >
                <Trophy className="w-4 h-4" />
                {t.kahootShowPodiumBtn}
              </button>
            ) : (
              onNextQuestion && (
                <button
                  type="button"
                  onClick={onNextQuestion}
                  className="btn-3d btn-3d-emerald inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl text-sm font-extrabold cursor-pointer"
                >
                  <span>{t.kahootNextQuestionBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
