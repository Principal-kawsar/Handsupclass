import { useEffect, useState } from 'react';
import { Heart, Rocket, Sparkles, Star, Trophy } from 'lucide-react';
import { playReactionPop } from '../lib/audio';
import { useLanguage } from '../lib/i18n';

export type ReactionKind = 'star' | 'rocket' | 'heart' | 'trophy' | 'sparkle';

interface FloatingItem {
  id: number;
  kind: ReactionKind;
  left: number;
  driftX: number;
  spin: number;
  dur: number;
  delay: number;
  size: number;
}

const REACTION_META: Record<
  ReactionKind,
  { Icon: typeof Star; gradient: string; color: string }
> = {
  star: { Icon: Star, gradient: 'from-amber-400 to-yellow-500', color: '#facc15' },
  rocket: { Icon: Rocket, gradient: 'from-sky-400 to-indigo-600', color: '#38bdf8' },
  heart: { Icon: Heart, gradient: 'from-rose-500 to-pink-500', color: '#fb7185' },
  trophy: { Icon: Trophy, gradient: 'from-yellow-400 to-orange-500', color: '#fbbf24' },
  sparkle: { Icon: Sparkles, gradient: 'from-fuchsia-500 to-violet-600', color: '#e879f9' },
};

let seqId = 1;

export function useReactionBurst(soundEnabled = true) {
  const [items, setItems] = useState<FloatingItem[]>([]);

  const launch = (kind: ReactionKind, count = 14) => {
    if (soundEnabled) playReactionPop();
    const batch: FloatingItem[] = Array.from({ length: count }, (_, i) => ({
      id: seqId++,
      kind,
      left: 12 + Math.random() * 76,
      driftX: (Math.random() - 0.5) * 140,
      spin: (Math.random() - 0.5) * 80,
      dur: 1.8 + Math.random() * 0.9,
      delay: i * 0.045,
      size: 28 + Math.random() * 18,
    }));
    setItems((prev) => [...prev.slice(-40), ...batch]);
  };

  useEffect(() => {
    if (items.length === 0) return;
    const t = window.setTimeout(() => {
      setItems([]);
    }, 3200);
    return () => window.clearTimeout(t);
  }, [items.length]);

  return { items, launch };
}

export function ReactionBurstLayer({ items }: { items: FloatingItem[] }) {
  if (items.length === 0) return null;
  return (
    <div className="fixed inset-0 pointer-events-none z-[95] overflow-hidden" aria-hidden="true">
      {items.map((item) => {
        const meta = REACTION_META[item.kind];
        const Icon = meta.Icon;
        return (
          <span
            key={item.id}
            className={`reaction-orb inline-flex items-center justify-center rounded-2xl bg-gradient-to-br ${meta.gradient} text-white shadow-lg`}
            style={
              {
                left: `${item.left}%`,
                width: `${item.size}px`,
                height: `${item.size}px`,
                animationDelay: `${item.delay}s`,
                '--drift-x': `${item.driftX}px`,
                '--spin': `${item.spin}deg`,
                '--dur': `${item.dur}s`,
              } as React.CSSProperties
            }
          >
            <Icon className="w-3/5 h-3/5 fill-white/25" strokeWidth={2.2} />
          </span>
        );
      })}
    </div>
  );
}

interface CheerBoardToolProps {
  onLaunch: (kind: ReactionKind) => void;
}

export function CheerBoardTool({ onLaunch }: CheerBoardToolProps) {
  const { t } = useLanguage();
  const buttons: Array<{ kind: ReactionKind; label: string }> = [
    { kind: 'star', label: t.cheerStar },
    { kind: 'rocket', label: t.cheerRocket },
    { kind: 'heart', label: t.cheerHeart },
    { kind: 'trophy', label: t.cheerTrophy },
    { kind: 'sparkle', label: t.cheerSparkle },
  ];

  return (
    <div className="space-y-5 text-center">
      <div>
        <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-100">
          {t.cheerTitle}
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
          {t.cheerSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {buttons.map(({ kind, label }) => {
          const meta = REACTION_META[kind];
          const Icon = meta.Icon;
          return (
            <button
              key={kind}
              type="button"
              onClick={() => onLaunch(kind)}
              className={`btn-3d rounded-3xl p-5 min-h-[116px] bg-gradient-to-br ${meta.gradient} text-white flex flex-col items-center justify-center gap-2 shadow-lg cursor-pointer hover:scale-[1.04] active:scale-[0.96] transition-transform`}
            >
              <Icon className="w-9 h-9 fill-white/20" strokeWidth={2.2} />
              <span className="font-display text-sm font-extrabold">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
