import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dices, RotateCcw, Sparkles, X } from 'lucide-react';
import type { Student } from '../types';
import { getStudentAvatar, WHEEL_PALETTE } from '../lib/avatars';
import { playWheelTick, playWinnerFanfare } from '../lib/audio';
import { useLanguage } from '../lib/i18n';
import { ConfettiBurst } from './ConfettiBurst';
import { StudentAvatarOrb } from './StudentAvatarOrb';

interface SpinWheelModalProps {
  students: Student[];
  soundEnabled?: boolean;
  onClose: () => void;
}

export function SpinWheelModal({
  students,
  soundEnabled = true,
  onClose,
}: SpinWheelModalProps) {
  const { t, lang } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const rotationRef = useRef(0);
  const lastSliceRef = useRef(-1);

  const [avoidRepeats, setAvoidRepeats] = useState(true);
  const [pickedIds, setPickedIds] = useState<Set<string>>(() => new Set());
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<Student | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);

  const sortedStudents = useMemo(
    () => [...students].sort((a, b) => a.cardNumber - b.cardNumber),
    [students]
  );

  const pool = useMemo(() => {
    if (!avoidRepeats) return sortedStudents;
    return sortedStudents.filter((s) => !pickedIds.has(s.id));
  }, [sortedStudents, avoidRepeats, pickedIds]);

  // Draw wheel on canvas
  const drawWheel = useCallback((angleRad: number, items: Student[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 340;
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 12;

    if (items.length === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(99, 102, 241, 0.25)';
      ctx.fill();
      return;
    }

    const slice = (Math.PI * 2) / items.length;

    // Outer subtle glow ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
    const ringGrad = ctx.createLinearGradient(0, 0, size, size);
    ringGrad.addColorStop(0, '#f43f5e');
    ringGrad.addColorStop(0.25, '#facc15');
    ringGrad.addColorStop(0.5, '#10b981');
    ringGrad.addColorStop(0.75, '#0ea5e9');
    ringGrad.addColorStop(1, '#d946ef');
    ctx.fillStyle = ringGrad;
    ctx.fill();
    ctx.restore();

    items.forEach((stu, i) => {
      const start = angleRad + i * slice;
      const end = start + slice;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = WHEEL_PALETTE[i % WHEEL_PALETTE.length];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.stroke();

      // Label
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + slice / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      const fontSize = items.length > 24 ? 10 : items.length > 14 ? 11.5 : 13;
      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif`;
      const maxLen = items.length > 20 ? 10 : 14;
      const raw = stu.name || `#${stu.cardNumber}`;
      const label = raw.length > maxLen ? `${raw.slice(0, maxLen - 1)}…` : raw;
      ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
      ctx.shadowBlur = 4;
      ctx.fillText(label, radius - 14, 0);
      ctx.restore();
    });

    // Center white/indigo hub
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#4f46e5';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#d946ef';
    ctx.fill();
  }, []);

  useEffect(() => {
    drawWheel(rotationRef.current, pool);
  }, [pool, drawWheel]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [onClose]);

  function getWinnerIndex(angleRad: number, count: number): number {
    if (count <= 0) return -1;
    const slice = (Math.PI * 2) / count;
    // Pointer sits at top (-PI/2)
    const pointerAngle = (-Math.PI / 2 - angleRad) % (Math.PI * 2);
    const normalized = (pointerAngle + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(normalized / slice) % count;
  }

  function handleSpin() {
    if (spinning || pool.length === 0) return;
    setWinner(null);
    setSpinning(true);

    const startAngle = rotationRef.current;
    const extraTurns = (5 + Math.random() * 3) * Math.PI * 2;
    const randomOffset = Math.random() * Math.PI * 2;
    const targetAngle = startAngle + extraTurns + randomOffset;
    const duration = 3600;
    const startTime = performance.now();
    lastSliceRef.current = getWinnerIndex(startAngle, pool.length);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const tNorm = Math.min(1, elapsed / duration);
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - tNorm, 3);
      const currentAngle = startAngle + (targetAngle - startAngle) * eased;
      rotationRef.current = currentAngle;
      drawWheel(currentAngle, pool);

      const curSlice = getWinnerIndex(currentAngle, pool.length);
      if (curSlice !== lastSliceRef.current) {
        lastSliceRef.current = curSlice;
        if (soundEnabled) playWheelTick(curSlice);
      }

      if (tNorm < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        setSpinning(false);
        const winIdx = getWinnerIndex(currentAngle, pool.length);
        const chosen = pool[winIdx] ?? pool[0];
        if (chosen) {
          setWinner(chosen);
          setConfettiKey((k) => k + 1);
          if (soundEnabled) playWinnerFanfare();
          if (avoidRepeats) {
            setPickedIds((prev) => {
              const next = new Set(prev);
              next.add(chosen.id);
              return next;
            });
          }
        }
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }

  function handleReset() {
    if (spinning) return;
    setPickedIds(new Set());
    setWinner(null);
  }

  const winnerMeta = winner ? getStudentAvatar(winner.cardNumber) : null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={t.spinWheelTitle}
      onClick={onClose}
    >
      <ConfettiBurst triggerKey={confettiKey} count={56} />

      <div
        className="glass-surface-strong rounded-3xl w-full max-w-xl p-5 sm:p-7 space-y-5 relative overflow-hidden max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-fuchsia-500 via-indigo-500 to-sky-500 text-white flex items-center justify-center icon-orb-3d shrink-0">
              <Dices className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {t.spinWheelTitle}
              </h2>
              {sortedStudents.length > 0 && avoidRepeats && (
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                  {t.wheelRemainingLabel(pool.length, sortedStudents.length)}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.exit}
            className="btn-3d btn-3d-glass w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {sortedStudents.length === 0 ? (
          <div className="py-10 text-center text-sm font-medium text-slate-600 dark:text-slate-300">
            {t.wheelNoStudents}
          </div>
        ) : (
          <>
            {/* Wheel Canvas */}
            <div className="relative flex items-center justify-center py-2">
              {/* Top Pointer */}
              <div
                className="absolute top-0 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[14px] border-r-[14px] border-t-[24px] border-l-transparent border-r-transparent border-t-amber-400 drop-shadow-[0_4px_6px_rgba(0,0,0,0.4)]"
                aria-hidden="true"
              />
              <canvas
                ref={canvasRef}
                className="w-[280px] h-[280px] sm:w-[340px] sm:h-[340px] drop-shadow-[0_14px_30px_rgba(15,23,42,0.3)]"
              />
            </div>

            {/* Winner Spotlight */}
            {winner && winnerMeta && (
              <div className="rounded-2xl p-4 bg-gradient-to-r from-amber-400/20 via-fuchsia-400/18 to-sky-400/20 border border-amber-300/60 dark:border-amber-400/40 flex items-center gap-4 reveal-pop">
                <StudentAvatarOrb cardNumber={winner.cardNumber} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 dark:text-amber-300 uppercase tracking-wide">
                    <Sparkles className="w-3.5 h-3.5" />
                    {t.wheelWinnerLabel}
                  </div>
                  <div className="font-display text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                    {winner.name}
                  </div>
                  <div className="text-xs font-semibold text-indigo-700 dark:text-sky-300 font-mono">
                    #{String(winner.cardNumber).padStart(2, '0')} · {lang === 'bn' ? winnerMeta.titleBn : winnerMeta.titleEn}
                  </div>
                </div>
              </div>
            )}

            {pool.length === 0 && avoidRepeats && (
              <p className="text-center text-sm font-semibold text-indigo-700 dark:text-sky-300">
                {t.wheelAllPicked}
              </p>
            )}

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={avoidRepeats}
                  onChange={(e) => setAvoidRepeats(e.target.checked)}
                  className="w-4 h-4 rounded accent-indigo-600"
                />
                <span>{t.avoidRepeatsLabel}</span>
              </label>

              <div className="flex items-center gap-2">
                {avoidRepeats && pickedIds.size > 0 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={spinning}
                    className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-45"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t.resetWheelBtn}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSpin}
                  disabled={spinning || pool.length === 0}
                  className="btn-3d btn-3d-amber inline-flex items-center gap-2 min-h-[44px] px-6 rounded-xl text-sm font-extrabold cursor-pointer disabled:opacity-45"
                >
                  <Dices className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
                  {spinning ? t.spinningText : winner ? t.spinAgainBtn : t.spinNowBtn}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
