import { useMemo, useState } from 'react';
import { Award, Crown, Gift, Hand, Shuffle, Sparkles, Star, Trophy, Zap } from 'lucide-react';
import { playWinnerFanfare } from '../../lib/audio';
import { useLanguage } from '../../lib/i18n';
import { ConfettiBurst } from '../ConfettiBurst';

interface MysteryBoxToolProps {
  soundEnabled?: boolean;
}

interface RewardDef {
  id: string;
  en: string;
  bn: string;
  gradient: string;
  Icon: typeof Star;
}

const REWARDS: RewardDef[] = [
  { id: 'xp50', en: '+50 Bonus Points!', bn: '+৫০ বোনাস পয়েন্ট!', gradient: 'from-amber-400 to-orange-500', Icon: Star },
  { id: 'applause', en: 'Big Class Applause!', bn: 'সবার জোর হাততালি!', gradient: 'from-emerald-400 to-teal-500', Icon: Sparkles },
  { id: 'stretch', en: '1-Min Stretch Break!', bn: '১ মিনিট স্ট্রেচিং বিরতি!', gradient: 'from-sky-400 to-indigo-500', Icon: Zap },
  { id: 'double', en: '2× Next Question!', bn: 'পরের প্রশ্নে ২× পয়েন্ট!', gradient: 'from-fuchsia-500 to-purple-600', Icon: Crown },
  { id: 'highfive', en: 'Class High-Five Wave!', bn: 'সবাইকে হাই-ফাইভ!', gradient: 'from-rose-500 to-pink-500', Icon: Hand },
  { id: 'trophy', en: 'Star of the Round!', bn: 'এই রাউন্ডের সেরা তারকা!', gradient: 'from-yellow-400 to-amber-500', Icon: Trophy },
  { id: 'choice', en: 'Teacher Bonus Treat!', bn: 'শিক্ষকের বিশেষ পুরস্কার!', gradient: 'from-violet-500 to-indigo-600', Icon: Award },
  { id: 'cheer', en: 'Team Victory Cheer!', bn: 'দলীয় জয়ধ্বনি!', gradient: 'from-cyan-400 to-sky-600', Icon: Gift },
];

const BOX_GRADIENTS = [
  'from-rose-500 via-pink-500 to-fuchsia-500',
  'from-indigo-500 via-violet-500 to-purple-600',
  'from-sky-400 via-cyan-500 to-teal-500',
  'from-amber-400 via-orange-500 to-rose-500',
  'from-emerald-400 via-teal-500 to-cyan-600',
  'from-fuchsia-500 via-purple-500 to-indigo-500',
];

function pickSixRewards(): RewardDef[] {
  const pool = [...REWARDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 6);
}

export function MysteryBoxTool({ soundEnabled = true }: MysteryBoxToolProps) {
  const { t, lang } = useLanguage();
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [opened, setOpened] = useState<Set<number>>(() => new Set());
  const [confettiKey, setConfettiKey] = useState(0);

  const boxes = useMemo(() => {
    void shuffleSeed;
    return pickSixRewards();
  }, [shuffleSeed]);

  function openBox(idx: number) {
    if (opened.has(idx)) return;
    setOpened((prev) => {
      const next = new Set(prev);
      next.add(idx);
      return next;
    });
    setConfettiKey((k) => k + 1);
    if (soundEnabled) playWinnerFanfare();
  }

  function handleShuffle() {
    setOpened(new Set());
    setShuffleSeed((s) => s + 1);
  }

  return (
    <div className="space-y-5">
      <ConfettiBurst triggerKey={confettiKey} count={60} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-100">
            {t.giftTitle}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            {t.giftSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleShuffle}
          className="btn-3d btn-3d-primary inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl text-xs font-extrabold cursor-pointer shrink-0"
        >
          <Shuffle className="w-4 h-4" />
          <span>{t.giftShuffleBtn}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
        {boxes.map((reward, idx) => {
          const isOpen = opened.has(idx);
          const RewardIcon = reward.Icon;
          const closedGrad = BOX_GRADIENTS[idx % BOX_GRADIENTS.length];

          if (!isOpen) {
            return (
              <button
                key={`${shuffleSeed}-${idx}`}
                type="button"
                onClick={() => openBox(idx)}
                className={`btn-3d rounded-3xl p-5 min-h-[138px] bg-gradient-to-br ${closedGrad} text-white flex flex-col items-center justify-center gap-2 border border-white/40 shadow-lg cursor-pointer hover:scale-[1.03] transition-transform`}
              >
                <Gift className="w-10 h-10 drop-shadow-md" strokeWidth={2} />
                <span className="font-display text-base font-extrabold">
                  {t.giftBoxLabel(idx + 1)}
                </span>
                <span className="text-[11px] font-semibold opacity-90">
                  {t.giftTapPrompt}
                </span>
              </button>
            );
          }

          return (
            <div
              key={`${shuffleSeed}-${idx}`}
              className={`rounded-3xl p-5 min-h-[138px] bg-gradient-to-br ${reward.gradient} text-white flex flex-col items-center justify-center gap-2 text-center border-2 border-white/80 shadow-[0_14px_30px_rgba(245,158,11,0.35)] reveal-pop`}
            >
              <span className="w-11 h-11 rounded-2xl bg-white/25 backdrop-blur-sm flex items-center justify-center">
                <RewardIcon className="w-6 h-6" />
              </span>
              <div className="font-display text-sm sm:text-base font-extrabold leading-snug">
                {lang === 'bn' ? reward.bn : reward.en}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
