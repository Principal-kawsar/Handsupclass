import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ANSWER_OPTIONS,
  type AnswerOption,
  type ClassRoster,
  type Quiz,
  type RecordedResponse,
} from '../types';
import { playCelebrationChime, playRevealPop, playTimerDone, playTimerTick } from '../lib/audio';
import { useLanguage } from '../lib/i18n';
import { ConfettiBurst } from './ConfettiBurst';

interface PresentModeViewProps {
  activeClass: ClassRoster | null;
  activeQuiz: Quiz;
  activeQuestionIndex: number;
  questionResponses: Record<number, RecordedResponse>;
  initialDark?: boolean;
  onChangeQuestionIndex: (index: number) => void;
  onClose: () => void;
}

const TIMER_PRESETS = [15, 30, 45, 60, 90] as const;

export function PresentModeView({
  activeClass,
  activeQuiz,
  activeQuestionIndex,
  questionResponses,
  initialDark = false,
  onChangeQuestionIndex,
  onClose,
}: PresentModeViewProps) {
  const { t } = useLanguage();
  const [showGraph, setShowGraph] = useState(false);
  const [revealAnswer, setRevealAnswer] = useState(false);
  const [showRosterStrip, setShowRosterStrip] = useState(true);
  const [darkBoard, setDarkBoard] = useState(initialDark);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [timerDuration, setTimerDuration] = useState<number>(30);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [confettiKey, setConfettiKey] = useState(0);

  const clampedIndex = Math.min(activeQuestionIndex, Math.max(0, activeQuiz.questions.length - 1));
  const question = activeQuiz.questions[clampedIndex] ?? null;

  // Reset reveal/graph/timer when moving to a new question
  useEffect(() => {
    setRevealAnswer(false);
    setShowGraph(false);
    setTimerRunning(false);
    setTimeLeft(timerDuration);
  }, [clampedIndex, activeQuiz.id, timerDuration]);

  // Countdown tick loop
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          if (soundEnabled) playTimerDone();
          return 0;
        }
        const next = prev - 1;
        if (soundEnabled && next <= 5 && next > 0) {
          playTimerTick(next <= 3);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, soundEnabled]);

  // Track native fullscreen changes
  useEffect(() => {
    const handler = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  // Keyboard shortcuts for classroom clickers & laptops
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          void document.exitFullscreen();
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowRight') {
        if (clampedIndex < activeQuiz.questions.length - 1) {
          onChangeQuestionIndex(clampedIndex + 1);
        }
      } else if (e.key === 'ArrowLeft') {
        if (clampedIndex > 0) {
          onChangeQuestionIndex(clampedIndex - 1);
        }
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (timeLeft === 0) {
          setTimeLeft(timerDuration);
          setTimerRunning(true);
        } else {
          setTimerRunning((r) => !r);
        }
      } else if (e.key.toLowerCase() === 'g') {
        setShowGraph((v) => !v);
      } else if (e.key.toLowerCase() === 'r') {
        setRevealAnswer((v) => {
          const next = !v;
          if (next) setShowGraph(true);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clampedIndex, activeQuiz.questions.length, onChangeQuestionIndex, onClose, timeLeft, timerDuration]);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by iframe permissions; overlay still fills viewport
    }
  }

  function handleSelectPreset(sec: number) {
    setTimerDuration(sec);
    setTimeLeft(sec);
    setTimerRunning(false);
  }

  function handleResetTimer() {
    setTimerRunning(false);
    setTimeLeft(timerDuration);
  }

  function handleToggleTimer() {
    if (timeLeft === 0) {
      setTimeLeft(timerDuration);
      setTimerRunning(true);
    } else {
      setTimerRunning((r) => !r);
    }
  }

  const stats = useMemo(() => {
    const counts: Record<AnswerOption, number> = { A: 0, B: 0, C: 0, D: 0 };
    Object.values(questionResponses).forEach((rec) => {
      counts[rec.answer]++;
    });
    const total = counts.A + counts.B + counts.C + counts.D;
    const maxCount = Math.max(1, counts.A, counts.B, counts.C, counts.D);
    return { counts, total, maxCount };
  }, [questionResponses]);

  const studentsSorted = useMemo(
    () => [...(activeClass?.students ?? [])].sort((a, b) => a.cardNumber - b.cardNumber),
    [activeClass]
  );

  const progressPct = timerDuration > 0 ? (timeLeft / timerDuration) * 100 : 0;
  const formattedTime = `${String(Math.floor(timeLeft / 60)).padStart(2, '0')}:${String(
    timeLeft % 60
  ).padStart(2, '0')}`;

  const timerColor =
    timeLeft === 0
      ? 'text-red-500'
      : timeLeft <= 5
      ? 'text-red-500'
      : timeLeft <= 10
      ? 'text-amber-500'
      : darkBoard
      ? 'text-white'
      : 'text-slate-900';

  const barTrackColor =
    timeLeft <= 5
      ? 'bg-gradient-to-r from-rose-500 to-red-500'
      : timeLeft <= 10
      ? 'bg-gradient-to-r from-amber-400 to-orange-500'
      : 'bg-gradient-to-r from-sky-500 via-indigo-500 to-fuchsia-500';

  const surfaceBg = darkBoard
    ? 'bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 text-slate-50'
    : 'bg-gradient-to-br from-sky-100 via-violet-50 to-pink-100 text-slate-900';
  const headerBorder = darkBoard ? 'border-white/10 bg-slate-950/60 backdrop-blur-xl' : 'border-white/70 bg-white/65 backdrop-blur-xl';
  const mutedText = darkBoard ? 'text-slate-300' : 'text-slate-600';
  const controlBtn = darkBoard
    ? 'border-white/15 bg-white/10 text-slate-100 hover:bg-white/15 backdrop-blur-md'
    : 'btn-3d btn-3d-glass text-slate-800';

  const optionThemes: Record<AnswerOption, { badge: string; bar: string; lightCard: string; darkCard: string }> = {
    A: {
      badge: 'from-sky-400 to-blue-600',
      bar: 'from-sky-400 to-blue-600',
      lightCard: 'bg-gradient-to-br from-sky-50/90 to-white/75 border-sky-200/80',
      darkCard: 'bg-sky-950/45 border-sky-500/35',
    },
    B: {
      badge: 'from-violet-400 to-purple-600',
      bar: 'from-violet-400 to-purple-600',
      lightCard: 'bg-gradient-to-br from-violet-50/90 to-white/75 border-violet-200/80',
      darkCard: 'bg-violet-950/45 border-violet-500/35',
    },
    C: {
      badge: 'from-amber-400 to-orange-500',
      bar: 'from-amber-400 to-orange-500',
      lightCard: 'bg-gradient-to-br from-amber-50/90 to-white/75 border-amber-200/80',
      darkCard: 'bg-amber-950/45 border-amber-500/35',
    },
    D: {
      badge: 'from-teal-400 to-emerald-600',
      bar: 'from-teal-400 to-emerald-600',
      lightCard: 'bg-gradient-to-br from-emerald-50/90 to-white/75 border-emerald-200/80',
      darkCard: 'bg-emerald-950/45 border-emerald-500/35',
    },
  };

  const correctCount = question ? stats.counts[question.correctAnswer] : 0;
  const classAccuracyPct = stats.total > 0 ? Math.round((correctCount / stats.total) * 100) : 0;

  if (!question) {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col ${surfaceBg} transition-colors duration-200`}
      role="dialog"
      aria-modal="true"
      aria-label="Projector Present Mode"
    >
      <ConfettiBurst triggerKey={confettiKey} count={56} />

      {/* Top Countdown Progress Strip */}
      <div className={`h-2 w-full ${darkBoard ? 'bg-white/10' : 'bg-white/60'} shrink-0`}>
        <div
          className={`h-full ${barTrackColor} transition-all duration-300 ease-linear`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Minimal Classroom Header */}
      <header className={`shrink-0 px-4 sm:px-8 h-16 border-b ${headerBorder} flex items-center justify-between gap-4`}>
        <div className="min-w-0 flex items-center gap-3">
          <span className="font-mono text-xs sm:text-sm font-bold px-3 py-1 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 text-white whitespace-nowrap shrink-0 tabular-nums shadow-md">
            Q{clampedIndex + 1} / {activeQuiz.questions.length}
          </span>
          <div className="min-w-0 hidden sm:block">
            <div className="font-display text-sm font-bold truncate">
              {activeQuiz.title}
              {activeQuiz.classTag && (
                <span className={`font-semibold ${mutedText}`}> · {activeQuiz.classTag}</span>
              )}
            </div>
            {activeClass && (
              <div className={`text-xs truncate ${mutedText}`}>
                {activeClass.name}
                <span className="mx-1.5 opacity-50" aria-hidden="true">·</span>
                <span className="tabular-nums font-mono">
                  {t.scannedShort(stats.total, studentsSorted.length)}
                </span>
              </div>
            )}
          </div>
          <span className={`sm:hidden text-xs font-mono tabular-nums ${mutedText} whitespace-nowrap`}>
            {stats.total}/{studentsSorted.length}
          </span>
        </div>

        {/* Central Countdown Timer */}
        <div className="flex items-center gap-2">
          <div className="hidden lg:flex items-center gap-1 mr-1">
            {TIMER_PRESETS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handleSelectPreset(sec)}
                className={`min-h-[34px] px-2 text-xs font-mono tabular-nums rounded-md transition-colors cursor-pointer ${
                  timerDuration === sec
                    ? darkBoard
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'bg-slate-900 text-white font-semibold'
                    : `${mutedText} hover:opacity-100`
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleToggleTimer}
            title={timerRunning ? 'Pause timer (Space)' : 'Start timer (Space)'}
            className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-lg border font-mono text-base font-bold tabular-nums cursor-pointer ${controlBtn}`}
          >
            <Clock className={`w-4 h-4 ${timeLeft <= 5 && timerRunning ? 'text-red-500' : ''}`} />
            <span className={timerColor}>{formattedTime}</span>
            {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleResetTimer}
            aria-label="Reset timer"
            title="Reset timer"
            className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border cursor-pointer ${controlBtn}`}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Utility Icons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label={soundEnabled ? 'Mute timer chime' : 'Unmute timer chime'}
            className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border cursor-pointer ${controlBtn}`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-50" />}
          </button>
          <button
            type="button"
            onClick={() => setDarkBoard((v) => !v)}
            aria-label={darkBoard ? 'Switch to light board' : 'Switch to dark board'}
            title={darkBoard ? 'Light board' : 'Dark board'}
            className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border cursor-pointer ${controlBtn}`}
          >
            {darkBoard ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className={`hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border cursor-pointer ${controlBtn}`}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.exit}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${controlBtn}`}
          >
            <X className="w-4 h-4" />
            <span className="hidden md:inline">{t.exit}</span>
          </button>
        </div>
      </header>

      {/* Main Projector Canvas */}
      <main className="flex-1 overflow-y-auto px-5 sm:px-10 lg:px-16 py-6 sm:py-10 flex flex-col justify-center gap-8 max-w-6xl w-full mx-auto">
        {timeLeft === 0 && (
          <div className="text-center">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-red-600 dark:text-red-400">
              {t.timesUp}
            </span>
          </div>
        )}

        {revealAnswer && stats.total > 0 && classAccuracyPct >= 60 && (
          <div className="text-center">
            <span className="inline-flex items-center gap-2 text-sm sm:text-base font-extrabold text-emerald-700">
              {t.greatJobBanner(classAccuracyPct)}
            </span>
          </div>
        )}

        {/* Huge Legible Question Prompt */}
        <h1
          className="font-display font-extrabold tracking-tight text-center leading-tight mx-auto max-w-4xl"
          style={{
            fontSize: 'clamp(1.6rem, 3.6vw, 2.95rem)',
            textWrap: 'balance',
          }}
        >
          {question.prompt || t.questionN(clampedIndex + 1)}
        </h1>

        {/* 2x2 High-Contrast Colorful 3D Glass Answer Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {ANSWER_OPTIONS.map((opt) => {
            const count = stats.counts[opt];
            const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
            const barWidth = stats.total > 0 ? Math.round((count / stats.maxCount) * 100) : 0;
            const isCorrect = question.correctAnswer === opt;
            const highlightCorrect = revealAnswer && isCorrect;
            const dimWrong = revealAnswer && !isCorrect;
            const theme = optionThemes[opt];

            let cardStyle = darkBoard
              ? `${theme.darkCard} backdrop-blur-xl shadow-lg`
              : `${theme.lightCard} backdrop-blur-xl shadow-[inset_0_1.5px_0_rgba(255,255,255,0.95),0_12px_28px_-12px_rgba(79,70,229,0.18)]`;
            if (highlightCorrect) {
              cardStyle = darkBoard
                ? 'bg-emerald-900/70 border-emerald-400 ring-2 ring-emerald-400/50 backdrop-blur-xl shadow-[0_0_32px_rgba(16,185,129,0.35)]'
                : 'bg-gradient-to-br from-emerald-50 to-teal-50/90 border-emerald-500 ring-2 ring-emerald-400/35 backdrop-blur-xl shadow-[0_14px_34px_-10px_rgba(16,185,129,0.35)]';
            } else if (dimWrong) {
              cardStyle = darkBoard
                ? 'bg-slate-900/45 border-white/10 opacity-50'
                : 'bg-white/45 border-white/60 opacity-55';
            }

            return (
              <div
                key={opt}
                className={`relative overflow-hidden rounded-3xl border p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between gap-4 ${cardStyle} ${
                  highlightCorrect ? 'reveal-pop' : ''
                }`}
              >
                <div className="flex items-start gap-4 relative z-10">
                  <span
                    className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br ${
                      highlightCorrect ? 'from-emerald-400 to-teal-600' : theme.badge
                    } text-white font-mono font-extrabold text-xl sm:text-2xl flex items-center justify-center shrink-0 icon-orb-3d`}
                  >
                    {highlightCorrect ? <Check className="w-7 h-7" /> : opt}
                  </span>
                  <div className="flex-1 min-w-0 pt-1">
                    <div className="text-lg sm:text-2xl font-bold leading-snug">
                      {question.options[opt] || t.optionPlaceholder(opt)}
                    </div>
                    {highlightCorrect && (
                      <div className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-300 mt-1">
                        {t.correctAnswerLabel(opt)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Optional Revealed Distribution Bar */}
                {showGraph && (
                  <div className="relative z-10 space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs sm:text-sm font-mono tabular-nums font-semibold">
                      <span className={mutedText}>{t.votesCount(count)}</span>
                      <span>{pct}%</span>
                    </div>
                    <div
                      className={`h-4 w-full rounded-full overflow-hidden p-0.5 ${
                        darkBoard ? 'bg-white/10' : 'bg-slate-900/10'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full bar-grow-reveal bg-gradient-to-r ${
                          highlightCorrect
                            ? 'from-emerald-400 to-teal-500'
                            : revealAnswer
                            ? 'from-slate-400 to-slate-500'
                            : theme.bar
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Optional Anonymous Scanned Cards Strip (so students confirm they were captured without exposing their answer) */}
        {showRosterStrip && studentsSorted.length > 0 && (
          <div className="pt-2">
            <div className={`text-xs font-medium text-center mb-2.5 ${mutedText} tabular-nums`}>
              {t.cardsReceivedNote(stats.total, studentsSorted.length)}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {studentsSorted.map((stu) => {
                const isScanned = Boolean(questionResponses[stu.cardNumber]);
                return (
                  <span
                    key={stu.id}
                    title={stu.name}
                    className={`px-2 py-1 rounded-md font-mono text-xs font-semibold tabular-nums border transition-colors ${
                      isScanned
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : darkBoard
                        ? 'bg-slate-900 border-slate-800 text-slate-500'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    #{String(stu.cardNumber).padStart(2, '0')}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Projector Control Bar */}
      <footer className={`shrink-0 px-4 sm:px-8 py-3 border-t ${headerBorder} flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeQuestionIndex(Math.max(0, clampedIndex - 1))}
            disabled={clampedIndex === 0}
            className={`inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-lg border text-sm font-semibold disabled:opacity-35 cursor-pointer ${controlBtn}`}
          >
            <ChevronLeft className="w-4 h-4" />
            {t.previous}
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeQuestionIndex(Math.min(activeQuiz.questions.length - 1, clampedIndex + 1))
            }
            disabled={clampedIndex >= activeQuiz.questions.length - 1}
            className={`inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-lg border text-sm font-semibold disabled:opacity-35 cursor-pointer ${controlBtn}`}
          >
            {t.next}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRosterStrip((v) => !v)}
            aria-pressed={showRosterStrip}
            className={`inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
              showRosterStrip
                ? darkBoard
                  ? 'bg-slate-800 border-slate-700 text-white'
                  : 'bg-slate-100 border-slate-300 text-slate-900'
                : controlBtn
            }`}
          >
            <Users className="w-4 h-4" />
            {t.cardsStripBtn}
          </button>

          <button
            type="button"
            onClick={() => setShowGraph((v) => !v)}
            aria-pressed={showGraph}
            className={`inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-lg border text-xs font-semibold cursor-pointer ${
              showGraph
                ? 'bg-sky-700 border-sky-700 text-white'
                : controlBtn
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            {showGraph ? t.hideGraphBtn : t.revealGraphBtn}
          </button>

          <button
            type="button"
            onClick={() =>
              setRevealAnswer((v) => {
                const next = !v;
                if (next) {
                  setShowGraph(true);
                  if (stats.total > 0 && classAccuracyPct >= 60) {
                    setConfettiKey((k) => k + 1);
                    if (soundEnabled) playCelebrationChime();
                  } else if (soundEnabled) {
                    playRevealPop();
                  }
                }
                return next;
              })
            }
            aria-pressed={revealAnswer}
            className={`btn-3d inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
              revealAnswer ? 'btn-3d-emerald' : 'btn-3d-primary'
            }`}
          >
            {revealAnswer ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {revealAnswer ? t.answerRevealed : t.revealAnswer}
          </button>
        </div>

        <div className={`hidden xl:block text-[11px] font-mono ${mutedText}`}>
          {t.shortcutHint}
        </div>
      </footer>
    </div>
  );
}
