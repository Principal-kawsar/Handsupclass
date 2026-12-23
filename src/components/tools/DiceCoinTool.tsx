import { useEffect, useRef, useState } from 'react';
import { Coins, Dices } from 'lucide-react';
import { playCoinFlip, playDiceRoll } from '../../lib/audio';
import { useLanguage } from '../../lib/i18n';

interface DiceCoinToolProps {
  soundEnabled?: boolean;
}

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function DieFace({ value, rolling }: { value: number; rolling: boolean }) {
  const activePips = PIP_POSITIONS[value] ?? [4];
  return (
    <div
      className={`w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-gradient-to-br from-white via-slate-50 to-slate-200 dark:from-slate-100 dark:via-white dark:to-slate-300 border-2 border-white shadow-[inset_0_4px_10px_rgba(255,255,255,0.9),inset_0_-6px_12px_rgba(15,23,42,0.14),0_18px_36px_-10px_rgba(79,70,229,0.42)] p-4 grid grid-cols-3 grid-rows-3 gap-1.5 place-items-center ${
        rolling ? 'animate-dice-tumble' : 'reveal-pop'
      }`}
      aria-label={`Die showing ${value}`}
    >
      {Array.from({ length: 9 }).map((_, idx) => {
        const show = activePips.includes(idx);
        return (
          <span
            key={idx}
            className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full transition-opacity ${
              show
                ? value === 1
                  ? 'bg-gradient-to-br from-rose-500 to-red-600 shadow-inner'
                  : 'bg-gradient-to-br from-indigo-600 to-slate-900 shadow-inner'
                : 'opacity-0'
            }`}
          />
        );
      })}
    </div>
  );
}

export function DiceCoinTool({ soundEnabled = true }: DiceCoinToolProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<'dice' | 'coin'>('dice');
  const [diceCount, setDiceCount] = useState<1 | 2>(1);
  const [diceValues, setDiceValues] = useState<[number, number]>([6, 4]);
  const [rolling, setRolling] = useState(false);

  const [coinSide, setCoinSide] = useState<'heads' | 'tails'>('heads');
  const [flipKey, setFlipKey] = useState(0);
  const [flipping, setFlipping] = useState(false);

  const timerRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
    };
  }, []);

  function rollDice() {
    if (rolling) return;
    setRolling(true);
    if (soundEnabled) playDiceRoll();
    if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
    intervalRef.current = window.setInterval(() => {
      setDiceValues([
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
      ]);
    }, 85);

    timerRef.current = window.setTimeout(() => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setDiceValues([
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
      ]);
      setRolling(false);
    }, 640);
  }

  function flipCoin() {
    if (flipping) return;
    setFlipping(true);
    setFlipKey((k) => k + 1);
    if (soundEnabled) playCoinFlip();
    const nextSide: 'heads' | 'tails' = Math.random() < 0.5 ? 'heads' : 'tails';
    timerRef.current = window.setTimeout(() => {
      setCoinSide(nextSide);
      setFlipping(false);
    }, 680);
  }

  const total = diceCount === 2 ? diceValues[0] + diceValues[1] : diceValues[0];

  return (
    <div className="space-y-6 flex flex-col items-center">
      {/* Mode Switch */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900/8 dark:bg-white/10">
        <button
          type="button"
          onClick={() => setMode('dice')}
          className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-lg text-xs font-bold cursor-pointer transition-all ${
            mode === 'dice'
              ? 'bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white shadow-sm'
              : 'text-slate-700 dark:text-slate-200'
          }`}
        >
          <Dices className="w-4 h-4" />
          <span>{t.diceModeLabel}</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('coin')}
          className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-lg text-xs font-bold cursor-pointer transition-all ${
            mode === 'coin'
              ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-sm'
              : 'text-slate-700 dark:text-slate-200'
          }`}
        >
          <Coins className="w-4 h-4" />
          <span>{t.coinModeLabel}</span>
        </button>
      </div>

      {mode === 'dice' ? (
        <div className="flex flex-col items-center gap-6 py-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDiceCount(1)}
              className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold cursor-pointer ${
                diceCount === 1 ? 'btn-3d-primary text-white' : 'btn-3d-glass text-slate-700 dark:text-slate-200'
              }`}
            >
              {t.diceOneLabel}
            </button>
            <button
              type="button"
              onClick={() => setDiceCount(2)}
              className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold cursor-pointer ${
                diceCount === 2 ? 'btn-3d-primary text-white' : 'btn-3d-glass text-slate-700 dark:text-slate-200'
              }`}
            >
              {t.diceTwoLabel}
            </button>
          </div>

          <div className="flex items-center justify-center gap-6">
            <DieFace value={diceValues[0]} rolling={rolling} />
            {diceCount === 2 && <DieFace value={diceValues[1]} rolling={rolling} />}
          </div>

          <div className="font-display text-2xl font-extrabold text-indigo-700 dark:text-sky-300 tabular-nums">
            {t.diceTotalLabel(total)}
          </div>

          <button
            type="button"
            onClick={rollDice}
            disabled={rolling}
            className="btn-3d btn-3d-primary inline-flex items-center gap-2 min-h-[46px] px-8 rounded-xl text-sm font-extrabold cursor-pointer disabled:opacity-65"
          >
            <Dices className={`w-4 h-4 ${rolling ? 'animate-spin' : ''}`} />
            <span>{t.diceRollBtn}</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-6 py-4" style={{ perspective: '800px' }}>
          <div
            key={flipKey}
            className={`w-40 h-40 sm:w-44 sm:h-44 rounded-full border-4 flex flex-col items-center justify-center shadow-[0_20px_44px_rgba(245,158,11,0.45),inset_0_4px_12px_rgba(255,255,255,0.65)] ${
              coinSide === 'heads'
                ? 'bg-gradient-to-br from-yellow-200 via-amber-400 to-orange-500 border-yellow-100 text-amber-950'
                : 'bg-gradient-to-br from-slate-100 via-slate-300 to-slate-500 border-white text-slate-900'
            } ${flipping ? 'animate-coin-spin' : ''}`}
          >
            <Coins className="w-10 h-10 mb-1 opacity-85" />
            <span className="font-display text-2xl font-extrabold tracking-wide">
              {coinSide === 'heads' ? t.coinHeads : t.coinTails}
            </span>
          </div>

          <button
            type="button"
            onClick={flipCoin}
            disabled={flipping}
            className="btn-3d btn-3d-amber inline-flex items-center gap-2 min-h-[46px] px-8 rounded-xl text-sm font-extrabold cursor-pointer disabled:opacity-65"
          >
            <Coins className="w-4 h-4" />
            <span>{t.coinFlipBtn}</span>
          </button>
        </div>
      )}
    </div>
  );
}
