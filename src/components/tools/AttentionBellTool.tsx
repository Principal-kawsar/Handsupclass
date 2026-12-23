import { useEffect, useRef, useState } from 'react';
import { Bell, Hand, Sparkles, Volume2 } from 'lucide-react';
import {
  playAttentionBell,
  playClapPattern,
  playMagicChime,
  playWhistle,
} from '../../lib/audio';
import { useLanguage } from '../../lib/i18n';

interface AttentionBellToolProps {
  soundEnabled?: boolean;
}

export function AttentionBellTool({ soundEnabled = true }: AttentionBellToolProps) {
  const { t } = useLanguage();
  const [customMessage, setCustomMessage] = useState('');
  const [flashMessage, setFlashMessage] = useState<string | null>(null);
  const [flashGradient, setFlashGradient] = useState('from-indigo-600 via-sky-500 to-fuchsia-500');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  function triggerSignal(
    soundFn: () => void,
    defaultMsg: string,
    gradient: string
  ) {
    if (soundEnabled) soundFn();
    setFlashMessage(customMessage.trim() || defaultMsg);
    setFlashGradient(gradient);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setFlashMessage(null);
    }, 3200);
  }

  const signals = [
    {
      id: 'bell',
      label: t.bellBtnDesk,
      msg: t.bellMsgEyes,
      gradient: 'from-amber-400 via-orange-500 to-rose-500',
      Icon: Bell,
      play: playAttentionBell,
    },
    {
      id: 'chime',
      label: t.bellBtnChime,
      msg: t.bellMsgQuiet,
      gradient: 'from-sky-400 via-indigo-500 to-violet-600',
      Icon: Sparkles,
      play: playMagicChime,
    },
    {
      id: 'clap',
      label: t.bellBtnClap,
      msg: t.bellMsgHands,
      gradient: 'from-emerald-400 via-teal-500 to-cyan-600',
      Icon: Hand,
      play: playClapPattern,
    },
    {
      id: 'whistle',
      label: t.bellBtnWhistle,
      msg: t.bellMsgFreeze,
      gradient: 'from-fuchsia-500 via-pink-500 to-rose-600',
      Icon: Volume2,
      play: playWhistle,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Big Spotlight Flash Banner */}
      <div
        className={`rounded-3xl p-7 sm:p-9 text-center transition-all duration-300 border ${
          flashMessage
            ? `bg-gradient-to-r ${flashGradient} text-white border-white/50 shadow-[0_18px_40px_rgba(79,70,229,0.4)] reveal-pop`
            : 'glass-surface text-slate-600 dark:text-slate-300 border-white/50 dark:border-white/10'
        }`}
      >
        {flashMessage ? (
          <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
            {flashMessage}
          </div>
        ) : (
          <div className="space-y-1.5">
            <Bell className="w-8 h-8 mx-auto text-indigo-500 dark:text-sky-300" />
            <p className="text-sm font-semibold">{t.bellTapHint}</p>
          </div>
        )}
      </div>

      {/* 4 Tactile Sound Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {signals.map(({ id, label, msg, gradient, Icon, play }) => (
          <button
            key={id}
            type="button"
            onClick={() => triggerSignal(play, msg, gradient)}
            className={`btn-3d rounded-2xl p-4 bg-gradient-to-br ${gradient} text-white flex flex-col items-center justify-center gap-2 min-h-[104px] shadow-lg cursor-pointer hover:brightness-105`}
          >
            <Icon className="w-7 h-7" strokeWidth={2.2} />
            <span className="font-display text-sm font-extrabold">{label}</span>
          </button>
        ))}
      </div>

      {/* Custom Message Input */}
      <input
        type="text"
        value={customMessage}
        onChange={(e) => setCustomMessage(e.target.value)}
        placeholder={t.bellCustomPlaceholder}
        className="glass-input w-full min-h-[44px] px-4 rounded-xl text-sm font-medium focus:outline-none"
      />
    </div>
  );
}
