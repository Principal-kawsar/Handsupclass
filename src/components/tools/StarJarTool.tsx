import { useEffect, useState } from 'react';
import { Minus, Plus, RotateCcw, Sparkles, Star } from 'lucide-react';
import { playStarPop, playWinnerFanfare } from '../../lib/audio';
import { useLanguage } from '../../lib/i18n';
import { ConfettiBurst } from '../ConfettiBurst';

const JAR_STORAGE_KEY = 'cardpulse_star_jar_v1';
const GOALS = [10, 15, 20, 30, 50] as const;

interface JarState {
  stars: number;
  goal: number;
}

type JarStore = Record<string, JarState>;

function readJarStore(): JarStore {
  try {
    const raw = window.localStorage.getItem(JAR_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as JarStore) : {};
  } catch {
    return {};
  }
}

function writeJarStore(store: JarStore): void {
  try {
    window.localStorage.setItem(JAR_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

interface StarJarToolProps {
  classId: string;
  soundEnabled?: boolean;
}

export function StarJarTool({ classId, soundEnabled = true }: StarJarToolProps) {
  const { t } = useLanguage();
  const key = classId || 'default';

  const [jar, setJar] = useState<JarState>(() => {
    const store = readJarStore();
    return store[key] ?? { stars: 0, goal: 20 };
  });
  const [lastReason, setLastReason] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);

  useEffect(() => {
    const store = readJarStore();
    setJar(store[key] ?? { stars: 0, goal: 20 });
  }, [key]);

  function updateJar(next: JarState, celebrate = false) {
    setJar(next);
    const store = readJarStore();
    store[key] = next;
    writeJarStore(store);
    if (celebrate) {
      setConfettiKey((k) => k + 1);
      if (soundEnabled) playWinnerFanfare();
    }
  }

  function addStars(delta: number, reason?: string) {
    const prevFull = jar.stars >= jar.goal;
    const nextStars = Math.max(0, Math.min(jar.goal, jar.stars + delta));
    const justFilled = !prevFull && nextStars >= jar.goal;
    updateJar({ ...jar, stars: nextStars }, justFilled);
    if (reason) setLastReason(reason);
    if (!justFilled && delta > 0 && soundEnabled) {
      playStarPop();
    }
  }

  function setGoal(goal: number) {
    updateJar({ stars: Math.min(jar.stars, goal), goal });
  }

  function handleReset() {
    setLastReason(null);
    updateJar({ ...jar, stars: 0 });
  }

  const pct = jar.goal > 0 ? Math.min(100, Math.round((jar.stars / jar.goal) * 100)) : 0;
  const isFull = jar.stars >= jar.goal;
  const visibleStars = Math.min(jar.stars, 40);

  const reasons = [
    { label: t.jarReasonFocus, amount: 1 },
    { label: t.jarReasonHelp, amount: 1 },
    { label: t.jarReasonReady, amount: 2 },
    { label: t.jarReasonTeam, amount: 2 },
  ];

  return (
    <div className="space-y-5">
      <ConfettiBurst triggerKey={confettiKey} count={68} />

      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10">
        {/* Visual Glass Star Jar */}
        <div className="relative flex flex-col items-center shrink-0">
          {/* Jar Lid */}
          <div className="w-28 h-5 rounded-t-xl bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600 border border-amber-200/80 shadow-md z-10" />
          {/* Jar Neck */}
          <div className="w-24 h-2.5 bg-white/45 dark:bg-slate-200/20 border-x border-white/75 dark:border-white/25" />
          {/* Jar Body */}
          <div
            className={`relative w-44 h-56 sm:w-48 sm:h-60 rounded-[2rem] border-2 overflow-hidden flex flex-col-reverse p-3 gap-1.5 backdrop-blur-md transition-all ${
              isFull
                ? 'border-amber-300 shadow-[0_0_40px_rgba(251,191,36,0.55)] bg-amber-400/18'
                : 'border-white/80 dark:border-white/30 bg-white/35 dark:bg-slate-900/40 shadow-[inset_0_2px_18px_rgba(255,255,255,0.45),0_14px_30px_rgba(15,23,42,0.22)]'
            }`}
          >
            {/* Glowing liquid fill indicator */}
            <div
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-amber-500/40 via-yellow-400/25 to-transparent transition-all duration-500 pointer-events-none"
              style={{ height: `${pct}%` }}
              aria-hidden="true"
            />
            {/* Glass shine highlight */}
            <div
              className="absolute top-3 left-3 w-3 h-36 rounded-full bg-white/45 blur-[2px] pointer-events-none"
              aria-hidden="true"
            />
            {/* Stacked Golden Stars */}
            <div className="relative z-10 flex flex-wrap-reverse justify-center gap-1.5 content-start">
              {Array.from({ length: visibleStars }).map((_, idx) => (
                <Star
                  key={idx}
                  className="w-6 h-6 text-amber-400 fill-amber-400 drop-shadow-[0_2px_6px_rgba(245,158,11,0.65)] reveal-pop"
                />
              ))}
            </div>
          </div>

          <div className="mt-3 text-center">
            <div className="font-display text-xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {t.jarProgressLabel(jar.stars, jar.goal)}
            </div>
            {isFull && (
              <div className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-600 dark:text-amber-300 mt-0.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t.jarFullBanner}</span>
              </div>
            )}
            {!isFull && lastReason && (
              <div className="text-xs font-semibold text-indigo-700 dark:text-sky-300 mt-0.5">
                {lastReason}
              </div>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="flex-1 w-full space-y-4">
          {/* Goal selector */}
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {t.jarGoalLabel}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGoal(g)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-bold font-mono tabular-nums cursor-pointer transition-all ${
                    jar.goal === g
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                      : 'btn-3d-glass text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Add/Remove Buttons */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => addStars(1)}
              className="btn-3d btn-3d-amber inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl text-sm font-extrabold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>1</span>
              <Star className="w-3.5 h-3.5 fill-current" />
            </button>
            <button
              type="button"
              onClick={() => addStars(2)}
              className="btn-3d btn-3d-amber inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl text-sm font-extrabold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>2</span>
              <Star className="w-3.5 h-3.5 fill-current" />
            </button>
            <button
              type="button"
              onClick={() => addStars(5)}
              className="btn-3d btn-3d-primary inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl text-sm font-extrabold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>5</span>
              <Star className="w-3.5 h-3.5 fill-current" />
            </button>
            <button
              type="button"
              onClick={() => addStars(-1)}
              disabled={jar.stars === 0}
              aria-label="Remove 1 star"
              className="btn-3d btn-3d-glass inline-flex items-center justify-center min-h-[44px] w-[44px] rounded-xl cursor-pointer disabled:opacity-40"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Positive Reason Chips */}
          <div className="grid grid-cols-2 gap-2">
            {reasons.map((r) => (
              <button
                key={r.label}
                type="button"
                onClick={() => addStars(r.amount, `+${r.amount} · ${r.label}`)}
                className="btn-3d btn-3d-glass min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="truncate">{r.label}</span>
                <span className="font-mono text-amber-600 dark:text-amber-300 shrink-0">
                  +{r.amount}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleReset}
            disabled={jar.stars === 0}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 disabled:opacity-40 cursor-pointer pt-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.jarResetBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
