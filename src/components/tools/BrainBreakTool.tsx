import { useEffect, useRef, useState } from 'react';
import { Clock, Hand, Heart, RefreshCw, Smile, Sparkles, Wind, Zap } from 'lucide-react';
import { playTimerDone, playTimerTick, playWheelTick, playWinnerFanfare } from '../../lib/audio';
import { useLanguage } from '../../lib/i18n';
import { ConfettiBurst } from '../ConfettiBurst';

interface BrainBreakToolProps {
  soundEnabled?: boolean;
}

interface BreakItem {
  id: string;
  en: string;
  bn: string;
  descEn: string;
  descBn: string;
  gradient: string;
  Icon: typeof Sparkles;
}

const BREAK_LIST: BreakItem[] = [
  {
    id: 'stretch',
    en: 'Reach for the Sky!',
    bn: 'আকাশ ছোঁয়ার স্ট্রেচিং!',
    descEn: 'Stand up and stretch both arms tall for 15 seconds.',
    descBn: 'দাঁড়িয়ে দুই হাত উপরে তুলে ১৫ সেকেন্ড লম্বা হোন।',
    gradient: 'from-sky-400 to-indigo-500',
    Icon: Zap,
  },
  {
    id: 'highfive',
    en: 'High-Five Neighbor',
    bn: 'বন্ধুকে হাই-ফাইভ!',
    descEn: 'Turn to someone nearby and give a friendly high-five.',
    descBn: 'পাশের বন্ধুর সাথে হাসিমুখে হাই-ফাইভ দিন।',
    gradient: 'from-amber-400 to-orange-500',
    Icon: Hand,
  },
  {
    id: 'breaths',
    en: '3 Calm Breaths',
    bn: '৩টি শান্ত গভীর শ্বাস',
    descEn: 'Breathe in slowly… hold… breathe out gently 3 times.',
    descBn: 'ধীরে শ্বাস নিন… থামুন… ধীরে ছাড়ুন (৩ বার)।',
    gradient: 'from-emerald-400 to-teal-500',
    Icon: Wind,
  },
  {
    id: 'smile',
    en: 'Smile & Wave!',
    bn: 'হাসুন ও হাত নাড়ুন!',
    descEn: 'Give a giant smile and wave to friends across the room.',
    descBn: 'বড় করে হেসে ক্লাসের সবাইকে হাত নেড়ে শুভেচ্ছা জানান।',
    gradient: 'from-rose-400 to-pink-500',
    Icon: Smile,
  },
  {
    id: 'clap',
    en: 'Clap Yourself Proud',
    bn: 'নিজের জন্য হাততালি!',
    descEn: 'Give yourself and your class 5 super-fast claps!',
    descBn: 'নিজের ও ক্লাসের সবার জন্য টানা ৫টি জোরে তালি দিন!',
    gradient: 'from-fuchsia-500 to-purple-600',
    Icon: Sparkles,
  },
  {
    id: 'shoulders',
    en: 'Shoulder Rolls',
    bn: 'কাঁধ ঘোরানো ব্যায়াম',
    descEn: 'Roll your shoulders forward 5 times, then backward 5 times.',
    descBn: 'সামনে ৫ বার ও পেছনে ৫ বার ধীরে কাঁধ ঘোরান।',
    gradient: 'from-cyan-400 to-blue-500',
    Icon: RefreshCw,
  },
  {
    id: 'gratitude',
    en: 'One Kind Word',
    bn: 'একটি সুন্দর কথা বলুন',
    descEn: 'Tell a classmate one nice thing they did today!',
    descBn: 'পাশের বন্ধুকে আজকের একটি ভালো কাজের প্রশংসা করুন!',
    gradient: 'from-pink-500 to-rose-500',
    Icon: Heart,
  },
];

export function BrainBreakTool({ soundEnabled = true }: BrainBreakToolProps) {
  const { t, lang } = useLanguage();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);

  const cycleRef = useRef<number | null>(null);
  const doneRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (cycleRef.current !== null) window.clearInterval(cycleRef.current);
      if (doneRef.current !== null) window.clearTimeout(doneRef.current);
    };
  }, []);

  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 1) {
          setConfettiKey((k) => k + 1);
          if (soundEnabled) playTimerDone();
          return 0;
        }
        const next = prev - 1;
        if (soundEnabled && next <= 5 && next > 0) playTimerTick(next <= 3);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timeLeft, soundEnabled]);

  function pickRandomBreak() {
    if (spinning) return;
    setSpinning(true);
    setTimeLeft(null);
    let ticks = 0;
    cycleRef.current = window.setInterval(() => {
      ticks += 1;
      setCurrentIdx((prev) => (prev + 1) % BREAK_LIST.length);
      if (soundEnabled) playWheelTick(ticks);
    }, 90);

    doneRef.current = window.setTimeout(() => {
      if (cycleRef.current !== null) {
        window.clearInterval(cycleRef.current);
        cycleRef.current = null;
      }
      const next = Math.floor(Math.random() * BREAK_LIST.length);
      setCurrentIdx(next);
      setSpinning(false);
      setConfettiKey((k) => k + 1);
      if (soundEnabled) playWinnerFanfare();
    }, 950);
  }

  const item = BREAK_LIST[currentIdx];
  const Icon = item.Icon;

  return (
    <div className="space-y-5 flex flex-col items-center text-center">
      <ConfettiBurst triggerKey={confettiKey} count={48} />

      <div
        className={`w-full rounded-3xl p-7 sm:p-9 bg-gradient-to-br ${item.gradient} text-white shadow-[0_18px_40px_rgba(79,70,229,0.32)] border border-white/40 space-y-3 transition-all ${
          spinning ? 'scale-[0.98] opacity-90' : 'reveal-pop'
        }`}
      >
        <span className="w-16 h-16 mx-auto rounded-2xl bg-white/22 backdrop-blur-sm flex items-center justify-center icon-orb-3d">
          <Icon className="w-8 h-8" strokeWidth={2.2} />
        </span>
        <div className="font-display text-2xl sm:text-3xl font-extrabold">
          {lang === 'bn' ? item.bn : item.en}
        </div>
        <p className="text-sm sm:text-base font-medium text-white/92 max-w-md mx-auto">
          {lang === 'bn' ? item.descBn : item.descEn}
        </p>

        {timeLeft !== null && (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-black/20 font-mono text-xl font-extrabold tabular-nums">
            <Clock className="w-5 h-5" />
            <span>{timeLeft === 0 ? t.breakDoneLabel : `${timeLeft}s`}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={pickRandomBreak}
          disabled={spinning}
          className="btn-3d btn-3d-amber inline-flex items-center gap-2 min-h-[44px] px-6 rounded-xl text-sm font-extrabold cursor-pointer disabled:opacity-65"
        >
          <Sparkles className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
          <span>{t.breakPickBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => setTimeLeft(30)}
          className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl text-xs font-extrabold cursor-pointer"
        >
          <Clock className="w-4 h-4 text-sky-600 dark:text-sky-300" />
          <span>{t.breakStart30}</span>
        </button>

        <button
          type="button"
          onClick={() => setTimeLeft(60)}
          className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl text-xs font-extrabold cursor-pointer"
        >
          <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
          <span>{t.breakStart60}</span>
        </button>
      </div>
    </div>
  );
}
