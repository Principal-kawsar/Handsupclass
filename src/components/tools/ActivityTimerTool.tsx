import { useEffect, useState } from 'react';
import { Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { playTimerDone, playTimerTick } from '../../lib/audio';
import { useLanguage } from '../../lib/i18n';
import { ConfettiBurst } from '../ConfettiBurst';

interface ActivityTimerToolProps {
  soundEnabled?: boolean;
}

const MINUTE_PRESETS = [1, 2, 3, 5, 10, 15] as const;

export function ActivityTimerTool({ soundEnabled = true }: ActivityTimerToolProps) {
  const { t } = useLanguage();
  const [activityLabel, setActivityLabel] = useState('');
  const [durationSec, setDurationSec] = useState(180);
  const [timeLeft, setTimeLeft] = useState(180);
  const [running, setRunning] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setConfettiKey((k) => k + 1);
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
  }, [running, soundEnabled]);

  function selectMinutes(min: number) {
    const sec = min * 60;
    setRunning(false);
    setDurationSec(sec);
    setTimeLeft(sec);
  }

  function addThirtySeconds() {
    setDurationSec((d) => Math.max(d, timeLeft + 30));
    setTimeLeft((prev) => prev + 30);
  }

  function handleToggle() {
    if (timeLeft === 0) {
      setTimeLeft(durationSec);
      setRunning(true);
    } else {
      setRunning((r) => !r);
    }
  }

  function handleReset() {
    setRunning(false);
    setTimeLeft(durationSec);
  }

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const progress = durationSec > 0 ? timeLeft / durationSec : 0;
  const dashOffset = circumference * (1 - progress);

  const ringStroke =
    timeLeft === 0 || timeLeft <= 10
      ? '#f43f5e'
      : timeLeft <= 30
      ? '#f59e0b'
      : '#0ea5e9';

  return (
    <div className="space-y-5 flex flex-col items-center">
      <ConfettiBurst triggerKey={confettiKey} count={52} />

      <input
        type="text"
        value={activityLabel}
        onChange={(e) => setActivityLabel(e.target.value)}
        placeholder={t.timerActivityPlaceholder}
        className="glass-input w-full max-w-md min-h-[42px] px-4 rounded-xl text-sm font-semibold text-center focus:outline-none"
      />

      {/* Circular SVG Countdown Ring */}
      <div className="relative w-52 h-52 sm:w-60 sm:h-60 flex items-center justify-center">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200" aria-hidden="true">
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            className="text-slate-900/10 dark:text-white/12"
          />
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={ringStroke}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset,stroke] duration-300 ease-linear"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className={`font-mono text-4xl sm:text-5xl font-extrabold tabular-nums tracking-tight ${
              timeLeft === 0
                ? 'text-rose-600 dark:text-rose-300'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {formatted}
          </span>
          {timeLeft === 0 && (
            <span className="text-xs font-extrabold text-rose-600 dark:text-rose-300 mt-1 px-4">
              {t.timerDoneBanner}
            </span>
          )}
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {MINUTE_PRESETS.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => selectMinutes(m)}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-bold font-mono tabular-nums cursor-pointer transition-all ${
              durationSec === m * 60 && !running
                ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
                : 'btn-3d-glass text-slate-700 dark:text-slate-200'
            }`}
          >
            {t.timerPresetMin(m)}
          </button>
        ))}
        <button
          type="button"
          onClick={addThirtySeconds}
          className="btn-3d btn-3d-glass inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl text-xs font-bold font-mono cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.timerCustomAdd.replace('+', '')}</span>
        </button>
      </div>

      {/* Playback Controls */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleToggle}
          className={`btn-3d inline-flex items-center gap-2 min-h-[46px] px-7 rounded-xl text-sm font-extrabold cursor-pointer ${
            running ? 'btn-3d-amber' : 'btn-3d-emerald'
          }`}
        >
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span>{running ? t.timerPauseBtn : t.timerStartBtn}</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          aria-label={t.reset}
          className="btn-3d btn-3d-glass inline-flex items-center justify-center min-h-[46px] w-[46px] rounded-xl cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
