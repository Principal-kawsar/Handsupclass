import type { ClassRoster, Question, RecordedResponse } from '../types';

export type AvatarIconName =
  | 'Rocket'
  | 'Zap'
  | 'Crown'
  | 'Star'
  | 'Flame'
  | 'Compass'
  | 'Sparkles'
  | 'Award'
  | 'Target'
  | 'Feather'
  | 'Sun'
  | 'Shield';

export interface StudentAvatarMeta {
  iconName: AvatarIconName;
  gradient: string;
  titleEn: string;
  titleBn: string;
}

const AVATAR_POOL: StudentAvatarMeta[] = [
  {
    iconName: 'Rocket',
    gradient: 'from-indigo-500 via-violet-500 to-fuchsia-500',
    titleEn: 'Sky Voyager',
    titleBn: 'আকাশ অভিযাত্রী',
  },
  {
    iconName: 'Zap',
    gradient: 'from-amber-400 via-orange-500 to-rose-500',
    titleEn: 'Lightning Mind',
    titleBn: 'বিদ্যুৎ মেধা',
  },
  {
    iconName: 'Crown',
    gradient: 'from-yellow-400 via-amber-500 to-orange-500',
    titleEn: 'Quiz Royal',
    titleBn: 'কুইজ মহারাজ',
  },
  {
    iconName: 'Star',
    gradient: 'from-sky-400 via-blue-500 to-indigo-600',
    titleEn: 'Rising Star',
    titleBn: 'উদীয়মান তারা',
  },
  {
    iconName: 'Flame',
    gradient: 'from-orange-500 via-red-500 to-pink-600',
    titleEn: 'Spark Igniter',
    titleBn: 'অগ্নিশিখা',
  },
  {
    iconName: 'Compass',
    gradient: 'from-teal-400 via-cyan-500 to-sky-600',
    titleEn: 'Idea Explorer',
    titleBn: 'নতুন আবিষ্কারক',
  },
  {
    iconName: 'Sparkles',
    gradient: 'from-fuchsia-500 via-pink-500 to-rose-500',
    titleEn: 'Bright Spark',
    titleBn: 'উজ্জ্বল জ্যোতি',
  },
  {
    iconName: 'Award',
    gradient: 'from-emerald-400 via-teal-500 to-cyan-600',
    titleEn: 'Gold Seeker',
    titleBn: 'স্বর্ণ বিজয়ী',
  },
  {
    iconName: 'Target',
    gradient: 'from-rose-500 via-pink-500 to-fuchsia-600',
    titleEn: 'Bullseye Pro',
    titleBn: 'অব্যর্থ লক্ষ্য',
  },
  {
    iconName: 'Feather',
    gradient: 'from-violet-400 via-purple-500 to-indigo-600',
    titleEn: 'Calm Thinker',
    titleBn: 'শান্ত চিন্তাবিদ',
  },
  {
    iconName: 'Sun',
    gradient: 'from-amber-300 via-yellow-500 to-orange-500',
    titleEn: 'Sunny Genius',
    titleBn: 'সূর্য প্রতিভা',
  },
  {
    iconName: 'Shield',
    gradient: 'from-blue-500 via-indigo-500 to-violet-600',
    titleEn: 'Class Captain',
    titleBn: 'দলের সেনাপতি',
  },
];

export function getStudentAvatar(cardNumber: number): StudentAvatarMeta {
  const safe = Math.abs(Math.floor(cardNumber)) || 1;
  return AVATAR_POOL[(safe - 1) % AVATAR_POOL.length];
}

export type TeamCount = 2 | 3 | 4;

export interface TeamMeta {
  id: 'red' | 'blue' | 'green' | 'gold';
  nameEn: string;
  nameBn: string;
  hex: string;
  gradient: string;
  barGradient: string;
  softBg: string;
  textAccent: string;
}

const TEAM_DEFS: TeamMeta[] = [
  {
    id: 'red',
    nameEn: 'Red Tigers',
    nameBn: 'রেড টাইগার্স',
    hex: '#f43f5e',
    gradient: 'from-rose-500 to-orange-500',
    barGradient: 'from-rose-500 via-red-500 to-orange-400',
    softBg: 'bg-rose-500/12 border-rose-400/35',
    textAccent: 'text-rose-600 dark:text-rose-300',
  },
  {
    id: 'blue',
    nameEn: 'Blue Eagles',
    nameBn: 'ব্লু ঈগলস',
    hex: '#0ea5e9',
    gradient: 'from-sky-500 to-indigo-500',
    barGradient: 'from-cyan-400 via-sky-500 to-indigo-500',
    softBg: 'bg-sky-500/12 border-sky-400/35',
    textAccent: 'text-sky-600 dark:text-sky-300',
  },
  {
    id: 'green',
    nameEn: 'Green Lions',
    nameBn: 'গ্রিন লায়ন্স',
    hex: '#10b981',
    gradient: 'from-emerald-500 to-teal-500',
    barGradient: 'from-lime-400 via-emerald-500 to-teal-500',
    softBg: 'bg-emerald-500/12 border-emerald-400/35',
    textAccent: 'text-emerald-600 dark:text-emerald-300',
  },
  {
    id: 'gold',
    nameEn: 'Gold Stars',
    nameBn: 'গোল্ড স্টার্স',
    hex: '#f59e0b',
    gradient: 'from-amber-400 to-yellow-500',
    barGradient: 'from-amber-400 via-yellow-400 to-orange-500',
    softBg: 'bg-amber-500/12 border-amber-400/35',
    textAccent: 'text-amber-600 dark:text-amber-300',
  },
];

export interface TeamStanding extends TeamMeta {
  members: number;
  answered: number;
  correct: number;
  points: number;
  accuracy: number | null;
  isLeader: boolean;
}

export function getTeamForCard(cardNumber: number, teamCount: TeamCount): TeamMeta {
  const idx = Math.abs(Math.floor(cardNumber - 1)) % teamCount;
  return TEAM_DEFS[idx];
}

export function computeTeamBattle(
  activeClass: ClassRoster | null,
  quizResponses: Record<string, Record<number, RecordedResponse>>,
  questions: Question[],
  teamCount: TeamCount
): TeamStanding[] {
  const buckets: TeamStanding[] = TEAM_DEFS.slice(0, teamCount).map((def) => ({
    ...def,
    members: 0,
    answered: 0,
    correct: 0,
    points: 0,
    accuracy: null,
    isLeader: false,
  }));

  const rosterCards = new Set<number>();
  (activeClass?.students ?? []).forEach((s) => rosterCards.add(s.cardNumber));
  Object.values(quizResponses).forEach((qMap) => {
    Object.keys(qMap).forEach((k) => rosterCards.add(Number(k)));
  });

  const sortedCards = Array.from(rosterCards).sort((a, b) => a - b);
  sortedCards.forEach((cardNum, index) => {
    const bucket = buckets[index % teamCount];
    bucket.members += 1;

    for (const q of questions) {
      const rec = quizResponses[q.id]?.[cardNum];
      if (!rec) continue;
      bucket.answered += 1;
      bucket.points += 10; // participation
      if (rec.answer === q.correctAnswer) {
        bucket.correct += 1;
        bucket.points += 25; // correct bonus
      }
    }
  });

  buckets.forEach((b) => {
    b.accuracy = b.answered > 0 ? Math.round((b.correct / b.answered) * 100) : null;
  });

  const maxPoints = Math.max(0, ...buckets.map((b) => b.points));
  if (maxPoints > 0) {
    buckets.forEach((b) => {
      if (b.points === maxPoints) b.isLeader = true;
    });
  }

  return [...buckets].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const accA = a.accuracy ?? -1;
    const accB = b.accuracy ?? -1;
    if (accB !== accA) return accB - accA;
    return a.nameEn.localeCompare(b.nameEn);
  });
}

export const WHEEL_PALETTE = [
  '#4f46e5', // indigo
  '#0ea5e9', // sky
  '#d946ef', // fuchsia
  '#10b981', // emerald
  '#f59e0b', // amber
  '#f43f5e', // rose
  '#8b5cf6', // violet
  '#06b6d4', // cyan
] as const;
