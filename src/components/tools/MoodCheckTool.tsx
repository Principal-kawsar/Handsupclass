import { useState } from 'react';
import { HelpCircle, Meh, Rocket, RotateCcw, Smile } from 'lucide-react';
import { playRevealPop } from '../../lib/audio';
import { useLanguage } from '../../lib/i18n';

type MoodKey = 'A' | 'B' | 'C' | 'D';

interface MoodCheckToolProps {
  soundEnabled?: boolean;
}

export function MoodCheckTool({ soundEnabled = true }: MoodCheckToolProps) {
  const { t } = useLanguage();
  const [counts, setCounts] = useState<Record<MoodKey, number>>({ A: 0, B: 0, C: 0, D: 0 });

  const total = counts.A + counts.B + counts.C + counts.D;

  const moods: Array<{
    key: MoodKey;
    label: string;
    gradient: string;
    soft: string;
    Icon: typeof Smile;
  }> = [
    {
      key: 'A',
      label: t.moodOptionA,
      gradient: 'from-emerald-400 to-teal-600',
      soft: 'bg-emerald-500/12 border-emerald-400/40',
      Icon: Smile,
    },
    {
      key: 'B',
      label: t.moodOptionB,
      gradient: 'from-sky-400 to-indigo-600',
      soft: 'bg-sky-500/12 border-sky-400/40',
      Icon: Rocket,
    },
    {
      key: 'C',
      label: t.moodOptionC,
      gradient: 'from-amber-400 to-orange-500',
      soft: 'bg-amber-500/12 border-amber-400/40',
      Icon: Meh,
    },
    {
      key: 'D',
      label: t.moodOptionD,
      gradient: 'from-fuchsia-500 to-rose-600',
      soft: 'bg-fuchsia-500/12 border-fuchsia-400/40',
      Icon: HelpCircle,
    },
  ];

  function addVote(key: MoodKey) {
    setCounts((prev) => ({ ...prev, [key]: prev[key] + 1 }));
    if (soundEnabled) playRevealPop();
  }

  function handleReset() {
    setCounts({ A: 0, B: 0, C: 0, D: 0 });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-100">
            {t.moodTitle}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            {t.moodSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={total === 0}
          className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-40"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t.moodResetBtn}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {moods.map(({ key, label, gradient, soft, Icon }) => {
          const count = counts[key];
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => addVote(key)}
              className={`rounded-3xl border p-4 sm:p-5 text-left transition-transform hover:scale-[1.015] active:scale-[0.985] cursor-pointer space-y-3 ${soft}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${gradient} text-white flex items-center justify-center shrink-0 icon-orb-3d`}
                  >
                    <Icon className="w-6 h-6" strokeWidth={2.2} />
                  </span>
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-extrabold text-slate-600 dark:text-slate-300">
                      {key}
                    </div>
                    <div className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {label}
                    </div>
                  </div>
                </div>

                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white">
                    {count}
                  </div>
                  <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    {pct}%
                  </div>
                </div>
              </div>

              <div className="h-3 w-full rounded-full bg-slate-900/12 dark:bg-white/10 overflow-hidden p-0.5">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-300`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-center font-medium text-slate-600 dark:text-slate-300">
        {t.moodTapHint}
      </p>
    </div>
  );
}
