import { useMemo, useState } from 'react';
import { Check, Copy, Shuffle, Users } from 'lucide-react';
import type { Student } from '../../types';
import { playRevealPop } from '../../lib/audio';
import { useLanguage } from '../../lib/i18n';
import { StudentAvatarOrb } from '../StudentAvatarOrb';

interface GroupMakerToolProps {
  students: Student[];
  soundEnabled?: boolean;
}

const GROUP_SIZES = [2, 3, 4, 5, 6] as const;

const GROUP_COLORS = [
  { border: 'border-indigo-400/45 bg-indigo-500/10', badge: 'from-indigo-500 to-violet-600' },
  { border: 'border-sky-400/45 bg-sky-500/10', badge: 'from-sky-400 to-blue-600' },
  { border: 'border-emerald-400/45 bg-emerald-500/10', badge: 'from-emerald-400 to-teal-600' },
  { border: 'border-amber-400/45 bg-amber-500/10', badge: 'from-amber-400 to-orange-500' },
  { border: 'border-rose-400/45 bg-rose-500/10', badge: 'from-rose-500 to-pink-600' },
  { border: 'border-fuchsia-400/45 bg-fuchsia-500/10', badge: 'from-fuchsia-500 to-purple-600' },
];

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function GroupMakerTool({ students, soundEnabled = true }: GroupMakerToolProps) {
  const { t } = useLanguage();
  const [groupSize, setGroupSize] = useState<number>(3);
  const [seed, setSeed] = useState(0);
  const [copied, setCopied] = useState(false);

  const groups = useMemo(() => {
    if (students.length === 0) return [];
    const base = seed === 0
      ? [...students].sort((a, b) => a.cardNumber - b.cardNumber)
      : shuffleArray(students);
    const result: Student[][] = [];
    for (let i = 0; i < base.length; i += groupSize) {
      result.push(base.slice(i, i + groupSize));
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, groupSize, seed]);

  function handleShuffle() {
    setSeed((s) => s + 1);
    setCopied(false);
    if (soundEnabled) playRevealPop();
  }

  async function handleCopy() {
    const text = groups
      .map((grp, idx) => `${t.groupsLabel(idx + 1)}: ${grp.map((s) => s.name).join(', ')}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  }

  if (students.length === 0) {
    return (
      <div className="py-12 text-center space-y-2.5">
        <Users className="w-10 h-10 mx-auto text-indigo-400" />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {t.groupsEmptySub}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            {t.groupsSizeLabel}:
          </span>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900/8 dark:bg-white/10">
            {GROUP_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setGroupSize(sz);
                  setCopied(false);
                }}
                className={`min-h-[34px] min-w-[34px] px-2.5 rounded-lg text-xs font-bold font-mono tabular-nums cursor-pointer transition-all ${
                  groupSize === sz
                    ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-white/10'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? t.groupsCopiedBtn : t.groupsCopyBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleShuffle}
            className="btn-3d btn-3d-primary inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl text-xs font-extrabold cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            <span>{t.groupsShuffleBtn}</span>
          </button>
        </div>
      </div>

      {/* Group Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pr-1">
        {groups.map((grp, idx) => {
          const palette = GROUP_COLORS[idx % GROUP_COLORS.length];
          return (
            <div
              key={`${seed}-${idx}`}
              className={`rounded-2xl border p-3.5 space-y-2.5 ${palette.border}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-lg bg-gradient-to-r ${palette.badge} text-white font-display text-xs font-extrabold shadow-sm`}
                >
                  {t.groupsLabel(idx + 1)}
                </span>
                <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                  {grp.length}
                </span>
              </div>

              <div className="space-y-1.5">
                {grp.map((stu) => (
                  <div key={stu.id} className="flex items-center gap-2 min-w-0">
                    <StudentAvatarOrb cardNumber={stu.cardNumber} size="xs" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {stu.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
