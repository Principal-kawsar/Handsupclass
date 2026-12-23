import { useEffect, useMemo, useState } from 'react';

interface ConfettiBurstProps {
  triggerKey: number;
  count?: number;
}

const COLORS = [
  '#0ea5e9', // sky
  '#6366f1', // indigo
  '#a855f7', // violet
  '#ec4899', // pink
  '#f59e0b', // amber
  '#10b981', // emerald
  '#14b8a6', // teal
  '#f43f5e', // rose
];

export function ConfettiBurst({ triggerKey, count = 42 }: ConfettiBurstProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (triggerKey <= 0) return;
    setVisible(true);
    const id = window.setTimeout(() => setVisible(false), 3200);
    return () => window.clearTimeout(id);
  }, [triggerKey]);

  const pieces = useMemo(() => {
    if (triggerKey <= 0) return [];
    return Array.from({ length: count }, (_, i) => {
      const left = Math.random() * 100;
      const color = COLORS[i % COLORS.length];
      const size = 6 + Math.random() * 7;
      const isRound = i % 3 === 0;
      const driftX = (Math.random() - 0.5) * 160;
      const spin = 360 + Math.random() * 540;
      const dur = 1.9 + Math.random() * 1.1;
      const delay = Math.random() * 0.25;
      return {
        id: `${triggerKey}-${i}`,
        left,
        color,
        size,
        isRound,
        driftX,
        spin,
        dur,
        delay,
      };
    });
  }, [triggerKey, count]);

  if (!visible || pieces.length === 0) return null;

  return (
    <div className="confetti-layer fixed inset-0 pointer-events-none z-[90] overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={
            {
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: p.isRound ? `${p.size}px` : `${p.size * 1.5}px`,
              borderRadius: p.isRound ? '9999px' : '3px',
              backgroundColor: p.color,
              boxShadow: `0 0 8px ${p.color}66`,
              animationDelay: `${p.delay}s`,
              '--drift-x': `${p.driftX}px`,
              '--spin': `${p.spin}deg`,
              '--dur': `${p.dur}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
