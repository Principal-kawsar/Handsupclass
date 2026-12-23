import type { AppState, ClassRoster, Quiz } from '../types';

export type BadgeId =
  | 'first_scan'
  | 'sharp_shooter'
  | 'hot_streak'
  | 'perfect_quiz'
  | 'active_learner'
  | 'xp_legend';

export interface StudentGamification {
  cardNumber: number;
  name: string;
  xp: number;
  level: number;
  xpInLevel: number; // 0..99
  levelProgressPct: number; // 0..100
  answered: number;
  correct: number;
  accuracy: number | null;
  currentStreak: number;
  bestStreak: number;
  perfectQuizzes: number;
  badges: BadgeId[];
  rank: number;
}

export interface ClassGamificationSummary {
  totalXp: number;
  classLevel: number;
  classLevelProgressPct: number;
  xpToNextClassLevel: number;
  topStreak: number;
  perfectQuizCount: number;
  totalBadgesUnlocked: number;
  assessedQuizCount: number;
  students: StudentGamification[];
}

export const XP_PER_PARTICIPATION = 10;
export const XP_PER_CORRECT = 25;
export const XP_STREAK_BONUS = 15;
export const XP_PER_LEVEL = 100;
export const CLASS_XP_PER_LEVEL = 500;

export function getLevelTierKey(level: number): 'starter' | 'explorer' | 'scholar' | 'champion' | 'master' {
  if (level >= 8) return 'master';
  if (level >= 5) return 'champion';
  if (level >= 3) return 'scholar';
  if (level >= 2) return 'explorer';
  return 'starter';
}

export function computeClassGamification(
  activeClass: ClassRoster | null,
  quizzes: Quiz[],
  responses: AppState['responses']
): ClassGamificationSummary {
  if (!activeClass) {
    return {
      totalXp: 0,
      classLevel: 1,
      classLevelProgressPct: 0,
      xpToNextClassLevel: CLASS_XP_PER_LEVEL,
      topStreak: 0,
      perfectQuizCount: 0,
      totalBadgesUnlocked: 0,
      assessedQuizCount: 0,
      students: [],
    };
  }

  // Chronological quiz order for streak calculation
  const sortedQuizzes = [...quizzes].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  // Track which quizzes have any response for this class
  const assessedQuizzes = sortedQuizzes.filter((q) => {
    const byClass = responses[q.id]?.[activeClass.id];
    if (!byClass) return false;
    return Object.values(byClass).some((qMap) => Object.keys(qMap).length > 0);
  });

  // Collect all roster cards plus any scanned unassigned cards
  const cardNameMap = new Map<number, string>();
  activeClass.students.forEach((s) => cardNameMap.set(s.cardNumber, s.name));
  assessedQuizzes.forEach((q) => {
    const byClass = responses[q.id]?.[activeClass.id] ?? {};
    Object.values(byClass).forEach((qMap) => {
      Object.keys(qMap).forEach((cardStr) => {
        const num = Number(cardStr);
        if (!cardNameMap.has(num)) {
          cardNameMap.set(num, `Card #${num}`);
        }
      });
    });
  });

  const rows: StudentGamification[] = [];
  let totalXp = 0;
  let topStreak = 0;
  let perfectQuizCount = 0;
  let totalBadgesUnlocked = 0;

  for (const [cardNumber, name] of cardNameMap.entries()) {
    let xp = 0;
    let answered = 0;
    let correct = 0;
    let currentStreak = 0;
    let bestStreak = 0;
    let perfectQuizzes = 0;

    for (const q of assessedQuizzes) {
      const byClass = responses[q.id]?.[activeClass.id] ?? {};
      let qAnswered = 0;
      let qCorrect = 0;

      for (const question of q.questions) {
        const rec = byClass[question.id]?.[cardNumber];
        if (!rec) continue;
        answered++;
        qAnswered++;
        xp += XP_PER_PARTICIPATION;

        if (rec.answer === question.correctAnswer) {
          correct++;
          qCorrect++;
          currentStreak++;
          if (currentStreak > bestStreak) bestStreak = currentStreak;
          const streakBonus =
            currentStreak >= 2 ? Math.min(currentStreak - 1, 5) * XP_STREAK_BONUS : 0;
          xp += XP_PER_CORRECT + streakBonus;
        } else {
          currentStreak = 0;
        }
      }

      if (qAnswered >= 2 && qCorrect === qAnswered) {
        perfectQuizzes++;
      }
    }

    const level = Math.floor(xp / XP_PER_LEVEL) + 1;
    const xpInLevel = xp % XP_PER_LEVEL;
    const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : null;

    const badges: BadgeId[] = [];
    if (answered >= 1) badges.push('first_scan');
    if (answered >= 2 && accuracy !== null && accuracy >= 80) badges.push('sharp_shooter');
    if (bestStreak >= 3) badges.push('hot_streak');
    if (perfectQuizzes >= 1) badges.push('perfect_quiz');
    if (answered >= 5) badges.push('active_learner');
    if (xp >= 200) badges.push('xp_legend');

    totalXp += xp;
    if (bestStreak > topStreak) topStreak = bestStreak;
    perfectQuizCount += perfectQuizzes;
    totalBadgesUnlocked += badges.length;

    rows.push({
      cardNumber,
      name,
      xp,
      level,
      xpInLevel,
      levelProgressPct: xpInLevel,
      answered,
      correct,
      accuracy,
      currentStreak,
      bestStreak,
      perfectQuizzes,
      badges,
      rank: 0,
    });
  }

  // Sort by XP desc, then accuracy desc, then bestStreak desc, then cardNumber asc
  rows.sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp;
    const accA = a.accuracy ?? -1;
    const accB = b.accuracy ?? -1;
    if (accB !== accA) return accB - accA;
    if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
    return a.cardNumber - b.cardNumber;
  });

  // Assign dense competition ranks
  let lastRank = 1;
  rows.forEach((row, idx) => {
    if (idx > 0 && row.xp === rows[idx - 1].xp && row.xp > 0) {
      row.rank = lastRank;
    } else {
      row.rank = idx + 1;
      lastRank = row.rank;
    }
  });

  const classLevel = Math.floor(totalXp / CLASS_XP_PER_LEVEL) + 1;
  const classXpInLevel = totalXp % CLASS_XP_PER_LEVEL;

  return {
    totalXp,
    classLevel,
    classLevelProgressPct: Math.round((classXpInLevel / CLASS_XP_PER_LEVEL) * 100),
    xpToNextClassLevel: CLASS_XP_PER_LEVEL - classXpInLevel,
    topStreak,
    perfectQuizCount,
    totalBadgesUnlocked,
    assessedQuizCount: assessedQuizzes.length,
    students: rows,
  };
}
