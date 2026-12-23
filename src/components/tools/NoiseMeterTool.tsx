import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Smile, Meh, AlertTriangle } from 'lucide-react';
import { playNoiseAlert } from '../../lib/audio';
import { useLanguage } from '../../lib/i18n';

interface NoiseMeterToolProps {
  soundEnabled?: boolean;
}

export function NoiseMeterTool({ soundEnabled = true }: NoiseMeterToolProps) {
  const { t } = useLanguage();
  const [listening, setListening] = useState(false);
  const [level, setLevel] = useState(0); // 0..100
  const [sensitivity, setSensitivity] = useState(60); // 15..100
  const [alertChime, setAlertChime] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastAlertRef = useRef(0);
  const smoothLevelRef = useRef(0);
  const sensitivityRef = useRef(sensitivity);
  const alertChimeRef = useRef(alertChime);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    sensitivityRef.current = sensitivity;
  }, [sensitivity]);

  useEffect(() => {
    alertChimeRef.current = alertChime;
  }, [alertChime]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    smoothLevelRef.current = 0;
    setLevel(0);
    setListening(false);
  }, []);

  useEffect(() => {
    return () => stopMic();
  }, [stopMic]);

  async function startMic() {
    setErrorMsg(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg(t.noiseErrUnsupported);
      return;
    }
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioContextCtor();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      setListening(true);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteTimeDomainData(dataArray);
        let sumSq = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const normalized = (dataArray[i] - 128) / 128;
          sumSq += normalized * normalized;
        }
        const rms = Math.sqrt(sumSq / dataArray.length);
        // Scale by sensitivity (15..100) into a lively 0..100 meter reading
        const gainFactor = 1.4 + (sensitivityRef.current / 100) * 5.2;
        const raw = Math.min(100, Math.round(rms * 100 * gainFactor));
        smoothLevelRef.current = smoothLevelRef.current * 0.74 + raw * 0.26;
        const smoothed = Math.round(smoothLevelRef.current);
        setLevel(smoothed);

        const now = performance.now();
        if (
          smoothed >= 78 &&
          alertChimeRef.current &&
          soundEnabledRef.current &&
          now - lastAlertRef.current > 4500
        ) {
          lastAlertRef.current = now;
          playNoiseAlert();
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setErrorMsg(t.noiseErrDenied);
      stopMic();
    }
  }

  const zone: 'idle' | 'quiet' | 'moderate' | 'loud' = !listening
    ? 'idle'
    : level >= 72
    ? 'loud'
    : level >= 38
    ? 'moderate'
    : 'quiet';

  const zoneStyles = {
    idle: {
      orb: 'from-indigo-500 to-sky-500',
      text: 'text-slate-700 dark:text-slate-200',
      status: t.noiseStatusIdle,
      hint: t.noiseHintQuiet,
      bar: 'from-slate-300 to-slate-400',
      Icon: Mic,
    },
    quiet: {
      orb: 'from-emerald-400 to-teal-600',
      text: 'text-emerald-600 dark:text-emerald-300',
      status: t.noiseStatusQuiet,
      hint: t.noiseHintQuiet,
      bar: 'from-emerald-400 via-teal-400 to-sky-400',
      Icon: Smile,
    },
    moderate: {
      orb: 'from-amber-400 to-orange-500',
      text: 'text-amber-600 dark:text-amber-300',
      status: t.noiseStatusModerate,
      hint: t.noiseHintModerate,
      bar: 'from-emerald-400 via-amber-400 to-orange-500',
      Icon: Meh,
    },
    loud: {
      orb: 'from-rose-500 to-red-600',
      text: 'text-rose-600 dark:text-rose-300',
      status: t.noiseStatusLoud,
      hint: t.noiseHintLoud,
      bar: 'from-amber-400 via-orange-500 to-rose-600',
      Icon: AlertTriangle,
    },
  }[zone];

  const ZoneIcon = zoneStyles.Icon;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center text-center gap-3 py-2">
        <div
          className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br ${zoneStyles.orb} text-white flex items-center justify-center icon-orb-3d transition-transform duration-150 ${
            zone === 'loud' ? 'animate-bounce' : ''
          }`}
          style={{
            transform: listening ? `scale(${1 + Math.min(level, 100) / 520})` : 'scale(1)',
          }}
        >
          <ZoneIcon className="w-12 h-12 sm:w-14 sm:h-14" strokeWidth={2.2} />
        </div>

        <div className="space-y-1">
          <div className={`font-display text-2xl sm:text-3xl font-extrabold ${zoneStyles.text}`}>
            {zoneStyles.status}
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md">
            {zoneStyles.hint}
          </p>
        </div>
      </div>

      {/* Live Level Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono font-bold tabular-nums text-slate-600 dark:text-slate-300">
          <span>{t.noiseStatusQuiet}</span>
          <span>{level}%</span>
          <span>{t.noiseStatusLoud}</span>
        </div>
        <div className="h-7 w-full rounded-2xl bg-slate-900/12 dark:bg-white/10 p-1 overflow-hidden shadow-inner relative">
          <div
            className={`h-full rounded-xl bg-gradient-to-r ${zoneStyles.bar} transition-[width] duration-100 ease-out`}
            style={{ width: `${Math.max(listening ? 4 : 0, level)}%` }}
          />
          {/* Threshold ticks */}
          <span
            className="absolute top-0 bottom-0 w-0.5 bg-white/70 pointer-events-none"
            style={{ left: '38%' }}
            aria-hidden="true"
          />
          <span
            className="absolute top-0 bottom-0 w-0.5 bg-white/70 pointer-events-none"
            style={{ left: '72%' }}
            aria-hidden="true"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl bg-rose-500/12 border border-rose-400/40 px-4 py-3 text-xs sm:text-sm font-medium text-rose-700 dark:text-rose-200 text-center">
          {errorMsg}
        </div>
      )}

      {/* Controls */}
      <div className="glass-surface rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 min-w-[180px] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
            <label htmlFor="noise-sensitivity">{t.noiseSensitivity}</label>
            <span className="font-mono tabular-nums">{sensitivity}%</span>
          </div>
          <input
            id="noise-sensitivity"
            type="range"
            min={15}
            max={100}
            value={sensitivity}
            onChange={(e) => setSensitivity(Number(e.target.value))}
            className="w-full accent-indigo-600 cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={() => setAlertChime((v) => !v)}
          className={`btn-3d btn-3d-glass inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
            alertChime ? 'text-indigo-700 dark:text-sky-300' : 'opacity-65'
          }`}
        >
          {alertChime ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          <span>{t.noiseAlertSound}</span>
        </button>

        <button
          type="button"
          onClick={listening ? stopMic : () => void startMic()}
          className={`btn-3d inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl text-sm font-extrabold whitespace-nowrap cursor-pointer ${
            listening ? 'btn-3d-amber' : 'btn-3d-primary'
          }`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          <span>{listening ? t.noiseStopMic : t.noiseStartMic}</span>
        </button>
      </div>
    </div>
  );
}
