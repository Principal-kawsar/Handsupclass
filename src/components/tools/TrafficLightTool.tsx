import { useState } from 'react';
import { VolumeX, MessageCircle, Users } from 'lucide-react';
import { playRevealPop } from '../../lib/audio';
import { useLanguage } from '../../lib/i18n';

type LightMode = 'red' | 'yellow' | 'green';

interface TrafficLightToolProps {
  soundEnabled?: boolean;
}

export function TrafficLightTool({ soundEnabled = true }: TrafficLightToolProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<LightMode>('green');

  const configs: Record<
    LightMode,
    {
      title: string;
      desc: string;
      bulbOn: string;
      bulbOff: string;
      glow: string;
      bannerBg: string;
      textColor: string;
      Icon: typeof VolumeX;
    }
  > = {
    red: {
      title: t.lightRedTitle,
      desc: t.lightRedDesc,
      bulbOn: 'bg-gradient-to-br from-rose-400 via-red-500 to-rose-700',
      bulbOff: 'bg-rose-950/55 border-rose-500/20',
      glow: 'shadow-[0_0_48px_rgba(244,63,94,0.85),inset_0_4px_10px_rgba(255,255,255,0.45)] scale-105',
      bannerBg: 'bg-rose-500/15 border-rose-400/45',
      textColor: 'text-rose-700 dark:text-rose-300',
      Icon: VolumeX,
    },
    yellow: {
      title: t.lightYellowTitle,
      desc: t.lightYellowDesc,
      bulbOn: 'bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500',
      bulbOff: 'bg-amber-950/55 border-amber-500/20',
      glow: 'shadow-[0_0_48px_rgba(251,191,36,0.85),inset_0_4px_10px_rgba(255,255,255,0.5)] scale-105',
      bannerBg: 'bg-amber-500/15 border-amber-400/45',
      textColor: 'text-amber-700 dark:text-amber-300',
      Icon: MessageCircle,
    },
    green: {
      title: t.lightGreenTitle,
      desc: t.lightGreenDesc,
      bulbOn: 'bg-gradient-to-br from-emerald-300 via-emerald-500 to-teal-600',
      bulbOff: 'bg-emerald-950/55 border-emerald-500/20',
      glow: 'shadow-[0_0_48px_rgba(16,185,129,0.85),inset_0_4px_10px_rgba(255,255,255,0.45)] scale-105',
      bannerBg: 'bg-emerald-500/15 border-emerald-400/45',
      textColor: 'text-emerald-700 dark:text-emerald-300',
      Icon: Users,
    },
  };

  function handleSelect(next: LightMode) {
    setMode(next);
    if (soundEnabled) playRevealPop();
  }

  const activeCfg = configs[mode];
  const ActiveIcon = activeCfg.Icon;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10 py-2">
      {/* 3D Traffic Light Housing */}
      <div className="rounded-[2.25rem] bg-slate-900/90 dark:bg-slate-950 border-2 border-slate-700/80 p-4 flex sm:flex-col items-center gap-4 shadow-[0_20px_50px_rgba(15,23,42,0.5)] shrink-0">
        {(['red', 'yellow', 'green'] as LightMode[]).map((color) => {
          const cfg = configs[color];
          const isOn = mode === color;
          return (
            <button
              key={color}
              type="button"
              onClick={() => handleSelect(color)}
              aria-label={cfg.title}
              aria-pressed={isOn}
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 transition-all duration-200 cursor-pointer flex items-center justify-center ${
                isOn
                  ? `${cfg.bulbOn} border-white/80 ${cfg.glow}`
                  : `${cfg.bulbOff} opacity-45 hover:opacity-75`
              }`}
            >
              <cfg.Icon
                className={`w-7 h-7 sm:w-8 sm:h-8 ${isOn ? 'text-white' : 'text-white/40'}`}
                strokeWidth={2.4}
              />
            </button>
          );
        })}
      </div>

      {/* Active Mode Banner & Quick Buttons */}
      <div className="flex-1 w-full space-y-5 text-center sm:text-left">
        <div
          className={`rounded-3xl border p-6 space-y-2.5 transition-colors duration-200 ${activeCfg.bannerBg}`}
        >
          <div className={`inline-flex items-center gap-2 font-display text-2xl sm:text-3xl font-extrabold ${activeCfg.textColor}`}>
            <ActiveIcon className="w-7 h-7" />
            <span>{activeCfg.title}</span>
          </div>
          <p className="text-sm sm:text-base font-medium text-slate-700 dark:text-slate-200">
            {activeCfg.desc}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {(['red', 'yellow', 'green'] as LightMode[]).map((color) => {
            const cfg = configs[color];
            const isOn = mode === color;
            return (
              <button
                key={color}
                type="button"
                onClick={() => handleSelect(color)}
                className={`btn-3d min-h-[44px] px-3 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                  isOn
                    ? `${cfg.bulbOn} text-white shadow-md`
                    : 'btn-3d-glass text-slate-700 dark:text-slate-200'
                }`}
              >
                {cfg.title}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
