import { useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  X,
} from 'lucide-react';
import { ANSWER_OPTIONS, type AnswerOption, type ClassRoster, type Quiz, type RecordedResponse } from '../types';
import { playRevealPop } from '../lib/audio';
import { useLanguage } from '../lib/i18n';

const EXPLANATIONS_STORAGE_KEY = 'cardpulse_explanations_v1';

function loadExplanations(): Record<string, string> {
  try {
    const raw = localStorage.getItem(EXPLANATIONS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

function saveExplanations(map: Record<string, string>): void {
  try {
    localStorage.setItem(EXPLANATIONS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

interface RevisionModeModalProps {
  activeClass: ClassRoster | null;
  activeQuiz: Quiz;
  quizResponses: Record<string, Record<number, RecordedResponse>>;
  soundEnabled?: boolean;
  onClose: () => void;
}

const THRESHOLDS = [50, 60, 80, 101] as const;

export function RevisionModeModal({
  activeClass,
  activeQuiz,
  quizResponses,
  soundEnabled = true,
  onClose,
}: RevisionModeModalProps) {
  const { t } = useLanguage();
  const [threshold, setThreshold] = useState<number>(60);
  const [cursor, setCursor] = useState(0);
  const [revealAnswer, setRevealAnswer] = useState(false);
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(() => new Set());
  const [explanations, setExplanations] = useState<Record<string, string>>(() => loadExplanations());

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

  const allStats = useMemo(() => {
    return activeQuiz.questions.map((q, index) => {
      const qMap = quizResponses[q.id] ?? {};
      const counts: Record<AnswerOption, number> = { A: 0, B: 0, C: 0, D: 0 };
      Object.values(qMap).forEach((rec) => {
        counts[rec.answer]++;
      });
      const total = counts.A + counts.B + counts.C + counts.D;
      const correctCount = counts[q.correctAnswer];
      const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : null;
      return { question: q, index, counts, total, correctCount, accuracy };
    });
  }, [activeQuiz, quizResponses]);

  const filtered = useMemo(() => {
    if (threshold > 100) return allStats;
    return allStats.filter((item) => item.accuracy !== null && item.accuracy < threshold);
  }, [allStats, threshold]);

  const safeCursor = filtered.length > 0 ? Math.min(cursor, filtered.length - 1) : 0;
  const activeItem = filtered[safeCursor] ?? null;

  function handleSelectIndex(idx: number) {
    setCursor(idx);
    setRevealAnswer(false);
  }

  function handleNoteChange(val: string) {
    if (!activeItem) return;
    const key = `${activeQuiz.id}:${activeItem.question.id}`;
    setExplanations((prev) => {
      const next = { ...prev, [key]: val };
      saveExplanations(next);
      return next;
    });
  }

  function toggleReviewed() {
    if (!activeItem) return;
    setReviewedIds((prev) => {
      const next = new Set(prev);
      if (next.has(activeItem.question.id)) next.delete(activeItem.question.id);
      else {
        next.add(activeItem.question.id);
        if (soundEnabled) playRevealPop();
      }
      return next;
    });
  }

  const reviewedCount = filtered.filter((f) => reviewedIds.has(f.question.id)).length;
  const currentNote = activeItem
    ? explanations[`${activeQuiz.id}:${activeItem.question.id}`] ?? ''
    : '';
  const maxBar = activeItem
    ? Math.max(1, activeItem.counts.A, activeItem.counts.B, activeItem.counts.C, activeItem.counts.D)
    : 1;

  return (
    <div
      className="fixed inset-0 z-[79] flex flex-col overflow-y-auto p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={t.revisionTitle}
      onClick={onClose}
    >
      <div
        className="max-w-5xl w-full mx-auto my-auto glass-surface-strong rounded-3xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-900/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 via-orange-500 to-amber-500 text-white flex items-center justify-center shrink-0 icon-orb-3d">
              <BookOpenCheck className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {t.revisionTitle}
                {activeClass && (
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {' '}· {activeClass.name}
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                {t.revisionSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.exit}
            className="btn-3d btn-3d-glass w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Threshold Filter & Progress Bar */}
        <div className="px-5 py-3 bg-slate-900/4 dark:bg-white/5 border-b border-slate-900/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mr-1">
              {t.revisionThresholdLabel}
            </span>
            {THRESHOLDS.map((val) => {
              const active = threshold === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setThreshold(val);
                    setCursor(0);
                    setRevealAnswer(false);
                  }}
                  className={`min-h-[32px] px-3 rounded-lg text-xs font-mono font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-xs'
                      : 'bg-white/70 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-white'
                  }`}
                >
                  {val > 100 ? t.revisionThresholdAll : `< ${val}%`}
                </button>
              );
            })}
          </div>

          {filtered.length > 0 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold font-mono tabular-nums">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t.revisionProgressLabel(reviewedCount, filtered.length)}
            </div>
          )}
        </div>

        {/* Content */}
        {!activeItem ? (
          <div className="p-10 text-center space-y-2">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <p className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              {t.revisionEmptyMsg}
            </p>
          </div>
        ) : (
          <div className="p-5 space-y-5">
            {/* Pill Strip of Missed Questions */}
            <div className="flex flex-wrap items-center gap-1.5">
              {filtered.map((item, idx) => {
                const isSelected = idx === safeCursor;
                const isDone = reviewedIds.has(item.question.id);
                return (
                  <button
                    key={item.question.id}
                    type="button"
                    onClick={() => handleSelectIndex(idx)}
                    className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-xl font-mono text-xs font-bold cursor-pointer border transition-all ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                        : isDone
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-700 dark:text-emerald-300'
                        : 'bg-white/75 dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {isDone && <Check className="w-3.5 h-3.5" />}
                    <span>Q{item.index + 1}</span>
                    {item.accuracy !== null && (
                      <span className="opacity-80">· {item.accuracy}%</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Question Card */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 text-white font-mono text-xs font-extrabold">
                    Q{activeItem.index + 1}
                  </span>
                  {activeItem.accuracy !== null && (
                    <span
                      className={`px-3 py-1 rounded-xl font-mono text-xs font-extrabold ${
                        activeItem.accuracy < 50
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : activeItem.accuracy < 75
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {activeItem.accuracy}% ({activeItem.correctCount}/{activeItem.total})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRevealAnswer((v) => {
                        if (!v && soundEnabled) playRevealPop();
                        return !v;
                      });
                    }}
                    className={`btn-3d inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                      revealAnswer ? 'btn-3d-emerald' : 'btn-3d-primary'
                    }`}
                  >
                    {revealAnswer ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    {revealAnswer ? t.revisionHideAnswer : t.revisionShowAnswer}
                  </button>

                  <button
                    type="button"
                    onClick={toggleReviewed}
                    className={`btn-3d inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                      reviewedIds.has(activeItem.question.id)
                        ? 'btn-3d-emerald'
                        : 'btn-3d-glass'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {reviewedIds.has(activeItem.question.id)
                      ? t.revisionReviewedDone
                      : t.revisionMarkReviewed}
                  </button>
                </div>
              </div>

              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                {activeItem.question.prompt || t.questionN(activeItem.index + 1)}
              </h3>

              {/* 2x2 Options with Vote Distribution */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ANSWER_OPTIONS.map((opt) => {
                  const count = activeItem.counts[opt];
                  const pct = activeItem.total > 0 ? Math.round((count / activeItem.total) * 100) : 0;
                  const barW = activeItem.total > 0 ? Math.round((count / maxBar) * 100) : 0;
                  const isCorrect = activeItem.question.correctAnswer === opt;
                  const showCorrect = revealAnswer && isCorrect;

                  return (
                    <div
                      key={opt}
                      className={`rounded-2xl border p-4 space-y-2 transition-all ${
                        showCorrect
                          ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-400/35 dark:bg-emerald-950/60 dark:border-emerald-400'
                          : 'bg-white/75 border-slate-200 dark:bg-white/8 dark:border-white/15'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`w-9 h-9 rounded-xl font-mono font-extrabold text-sm flex items-center justify-center shrink-0 ${
                            showCorrect
                              ? 'bg-emerald-500 text-white'
                              : 'bg-slate-900/8 dark:bg-white/15 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {showCorrect ? <Check className="w-4 h-4" /> : opt}
                        </span>
                        <div className="min-w-0 flex-1 pt-1">
                          <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                            {activeItem.question.options[opt] || t.optionPlaceholder(opt)}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-mono font-bold text-slate-500 dark:text-slate-300 tabular-nums">
                          <span>{t.votesCount(count)}</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              showCorrect ? 'bg-emerald-500' : 'bg-gradient-to-r from-indigo-500 to-sky-500'
                            }`}
                            style={{ width: `${barW}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Saved Explanation Note */}
              <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/90 dark:border-amber-700/50 p-4 space-y-2">
                <label className="flex items-center gap-2 text-xs font-extrabold text-amber-900 dark:text-amber-300">
                  <Lightbulb className="w-4 h-4" />
                  {t.revisionExplanationLabel}
                </label>
                <textarea
                  value={currentNote}
                  onChange={(e) => handleNoteChange(e.target.value)}
                  rows={2}
                  placeholder={t.revisionExplanationPlaceholder}
                  className="w-full rounded-xl border border-amber-200 dark:border-amber-700/50 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            </div>

            {/* Footer Prev / Next */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-900/10 dark:border-white/10">
              <button
                type="button"
                onClick={() => handleSelectIndex(Math.max(0, safeCursor - 1))}
                disabled={safeCursor === 0}
                className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl text-xs font-bold disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                {t.previous}
              </button>
              <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-300 tabular-nums">
                {safeCursor + 1} / {filtered.length}
              </span>
              <button
                type="button"
                onClick={() => handleSelectIndex(Math.min(filtered.length - 1, safeCursor + 1))}
                disabled={safeCursor >= filtered.length - 1}
                className="btn-3d btn-3d-primary inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl text-xs font-bold disabled:opacity-35 cursor-pointer"
              >
                {t.next}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
