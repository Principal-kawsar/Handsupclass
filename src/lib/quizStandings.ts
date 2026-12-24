import type { ClassRoster, Quiz, RecordedResponse } from '../types';

export interface QuizStandingRow {
  cardNumber: number;
  name: string;
  points: number;
  lastRoundPts: number;
  lastCorrect: boolean | null;
  lastIsBonus: boolean;
  answered: number;
  correct: number;
  accuracy: number;
  currentStreak: number;
  bestStreak: number;
  rank: number;
  prevRank: number | null;
  rankDelta: number | null;
}

const PARTICIPATION_PTS = 10;
const CORRECT_PTS = 100;
const STREAK_STEP_PTS = 25;
const MAX_STREAK_BONUS_STEPS = 4;

interface RawStudentScore {
  cardNumber: number;
  name: string;
  points: number;
  lastRoundPts: number;
  lastCorrect: boolean | null;
  lastIsBonus: boolean;
  answered: number;
  correct: number;
  currentStreak: number;
  bestStreak: number;
}

function computeScoresThroughIndex(
  rosterMap: Map<number, string>,
  activeQuiz: Quiz,
  quizResponses: Record<string, Record<number, RecordedResponse>>,
  endIndex: number,
  bonusQuestionIds?: ReadonlySet<string>
): RawStudentScore[] {
  const safeEnd = Math.min(endIndex, activeQuiz.questions.length - 1);
  if (safeEnd < 0) return [];

  // Collect all roster students plus any card number scanned up to safeEnd
  const allCards = new Map<number, string>(rosterMap);
  for (let i = 0; i <= safeEnd; i++) {
    const q = activeQuiz.questions[i];
    const qMap = quizResponses[q.id] ?? {};
    for (const key of Object.keys(qMap)) {
      const cardNum = Number(key);
      if (Number.isFinite(cardNum) && !allCards.has(cardNum)) {
        allCards.set(cardNum, `#${String(cardNum).padStart(2, '0')}`);
      }
    }
  }

  const rows: RawStudentScore[] = [];

  allCards.forEach((name, cardNumber) => {
    let points = 0;
    let lastRoundPts = 0;
    let lastCorrect: boolean | null = null;
    let lastIsBonus = false;
    let answered = 0;
    let correct = 0;
    let currentStreak = 0;
    let bestStreak = 0;

    for (let i = 0; i <= safeEnd; i++) {
      const q = activeQuiz.questions[i];
      const qMap = quizResponses[q.id] ?? {};
      const rec = qMap[cardNumber];
      const isBonus = Boolean(bonusQuestionIds?.has(q.id));

      if (rec) {
        answered++;
        let roundPts = PARTICIPATION_PTS;
        const isCorrect = rec.answer === q.correctAnswer;

        if (isCorrect) {
          correct++;
          currentStreak++;
          if (currentStreak > bestStreak) bestStreak = currentStreak;
          roundPts += CORRECT_PTS + STREAK_STEP_PTS * Math.min(currentStreak - 1, MAX_STREAK_BONUS_STEPS);
        } else {
          currentStreak = 0;
        }

        if (isBonus) {
          roundPts *= 2;
        }

        points += roundPts;

        if (i === safeEnd) {
          lastRoundPts = roundPts;
          lastCorrect = isCorrect;
          lastIsBonus = isBonus;
        }
      } else {
        currentStreak = 0;
        if (i === safeEnd) {
          lastRoundPts = 0;
          lastCorrect = null;
          lastIsBonus = isBonus;
        }
      }
    }

    if (answered > 0) {
      rows.push({
        cardNumber,
        name,
        points,
        lastRoundPts,
        lastCorrect,
        lastIsBonus,
        answered,
        correct,
        currentStreak,
        bestStreak,
      });
    }
  });

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.correct !== a.correct) return b.correct - a.correct;
    if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
    if (b.answered !== a.answered) return b.answered - a.answered;
    return a.cardNumber - b.cardNumber;
  });

  return rows;
}

export function computeQuizStandings(
  activeClass: ClassRoster | null,
  activeQuiz: Quiz | null,
  quizResponses: Record<string, Record<number, RecordedResponse>>,
  upToQuestionIndex: number,
  bonusQuestionIds?: ReadonlySet<string>
): QuizStandingRow[] {
  if (!activeQuiz || activeQuiz.questions.length === 0) return [];

  const rosterMap = new Map<number, string>();
  for (const stu of activeClass?.students ?? []) {
    rosterMap.set(stu.cardNumber, stu.name);
  }

  const clampedIndex = Math.max(0, Math.min(upToQuestionIndex, activeQuiz.questions.length - 1));
  const current = computeScoresThroughIndex(
    rosterMap,
    activeQuiz,
    quizResponses,
    clampedIndex,
    bonusQuestionIds
  );

  const prevRankMap = new Map<number, number>();
  if (clampedIndex > 0) {
    const prev = computeScoresThroughIndex(
      rosterMap,
      activeQuiz,
      quizResponses,
      clampedIndex - 1,
      bonusQuestionIds
    );
    prev.forEach((row, idx) => {
      prevRankMap.set(row.cardNumber, idx + 1);
    });
  }

  return current.map((row, idx) => {
    const rank = idx + 1;
    const prevRank = prevRankMap.has(row.cardNumber) ? prevRankMap.get(row.cardNumber)! : null;
    const rankDelta = prevRank !== null ? prevRank - rank : null;
    const accuracy = row.answered > 0 ? Math.round((row.correct / row.answered) * 100) : 0;

    return {
      cardNumber: row.cardNumber,
      name: row.name,
      points: row.points,
      lastRoundPts: row.lastRoundPts,
      lastCorrect: row.lastCorrect,
      lastIsBonus: row.lastIsBonus,
      answered: row.answered,
      correct: row.correct,
      accuracy,
      currentStreak: row.currentStreak,
      bestStreak: row.bestStreak,
      rank,
      prevRank,
      rankDelta,
    };
  });
}
