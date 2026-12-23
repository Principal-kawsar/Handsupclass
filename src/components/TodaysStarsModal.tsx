import { useEffect, useMemo, useState } from 'react';
import { Award, Crown, Flame, PartyPopper, Sparkles, Swords, Trophy, X } from 'lucide-react';
import type { ClassRoster, Quiz, RecordedResponse } from '../types';
import type { ClassGamificationSummary } from '../lib/gamification';
import { computeTeamBattle, getStudentAvatar } from '../lib/avatars';
import { playApplauseCheer } from '../lib/audio';
import { useLanguage } from '../lib/i18n';
import { ConfettiBurst } from './ConfettiBurst';
import { StudentAvatarOrb } from './StudentAvatarOrb';

interface TodaysStarsModalProps {
  activeClass: ClassRoster | null;
  activeQuiz: Quiz | null;
  quizResponses: Record<string, Record<number, RecordedResponse>>;
  summary: ClassGamificationSummary;
  soundEnabled?: boolean;
  onClose: () => void;
}

export function TodaysStarsModal({
  activeClass,
  activeQuiz,
  quizResponses,
  summary,
  soundEnabled = true,
  onClose,
}: TodaysStarsModalProps) {
  const { t, lang } = useLanguage();
  const [confettiKey, setConfettiKey] = useState(1);

  useEffect(() => {
    if (soundEnabled) {
      playApplauseCheer();
    }
  }, [soundEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const classStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    if (activeQuiz) {
      for (const q of activeQuiz.questions) {
        const qMap = quizResponses[q.id] ?? {};
        Object.values(qMap).forEach((rec) => {
          answered++;
          if (rec.answer === q.correctAnswer) correct++;
        });
      }
    }
    const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : null;
    return { answered, correct, accuracy };
  }, [activeQuiz, quizResponses]);

  const activeStudents = useMemo(
    () => summary.students.filter((s) => s.xp > 0),
    [summary.students]
  );

  const top3 = activeStudents.slice(0, 3);

  const topStreakStudent = useMemo(() => {
    if (activeStudents.length === 0) return null;
    const sorted = [...activeStudents].sort((a, b) => b.bestStreak - a.bestStreak || b.xp - a.xp);
    return sorted[0]?.bestStreak >= 1 ? sorted[0] : null;
  }, [activeStudents]);

  const mostActiveStudent = useMemo(() => {
    if (activeStudents.length === 0) return null;
    const sorted = [...activeStudents].sort((a, b) => b.answered - a.answered || b.xp - a.xp);
    return sorted[0]?.answered >= 1 ? sorted[0] : null;
  }, [activeStudents]);

  const winningTeam = useMemo(() => {
    const teams = computeTeamBattle(activeClass, quizResponses, activeQuiz?.questions ?? [], 2);
    return teams[0] && teams[0].points > 0 ? teams[0] : null;
  }, [activeClass, quizResponses, activeQuiz]);

  function handleCelebrateAgain() {
    setConfettiKey((k) => k + 1);
    if (soundEnabled) playApplauseCheer();
  }

  return (
    <div
      className="fixed inset-0 z-[75] flex flex-col overflow-y-auto p-4 sm:p-8"
      style={{
        background:
          'radial-gradient(at 15% 15%, rgba(99,102,241,0.92), transparent 55%), radial-gradient(at 85% 20%, rgba(217,70,239,0.88), transparent 55%), radial-gradient(at 50% 90%, rgba(14,165,233,0.92), transparent 60%), linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t.todaysStarsTitle}
    >
      <ConfettiBurst triggerKey={confettiKey} count={72} />

      <div className="max-w-5xl w-full mx-auto flex-1 flex flex-col justify-between gap-6">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-white/90 text-xs sm:text-sm font-semibold min-w-0">
            <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
            <span className="truncate">
              {activeClass?.name}
              {activeQuiz?.title ? ` · ${activeQuiz.title}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCelebrateAgain}
              className="btn-3d btn-3d-amber inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              <PartyPopper className="w-4 h-4" />
              {t.celebrateAgainBtn}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.exit}
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Hero Title & Class Trophy */}
        <div className="text-center space-y-3 py-2">
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-3xl bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 text-white flex items-center justify-center icon-orb-3d">
            <Trophy className="w-9 h-9 sm:w-11 sm:h-11" />
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            {t.todaysStarsTitle}
          </h1>
          <p className="text-sm sm:text-base text-white/85 font-medium">
            {t.todaysStarsSubtitle}
          </p>
          {classStats.accuracy !== null && (
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-md text-white font-display text-base sm:text-lg font-extrabold tabular-nums">
              <Award className="w-5 h-5 text-amber-300" />
              <span>{t.starClassAccuracy}:</span>
              <span className="text-amber-300">{classStats.accuracy}%</span>
            </div>
          )}
        </div>

        {top3.length === 0 ? (
          <div className="rounded-3xl bg-white/12 border border-white/20 backdrop-blur-lg p-10 text-center text-white/90 font-medium">
            {t.starNoDataYet}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Top 3 Champions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              {/* 2nd Place */}
              {top3[1] && (
                <div className="rounded-3xl bg-white/16 border border-white/30 backdrop-blur-lg p-5 text-center space-y-2 order-2 sm:order-1">
                  <div className="flex justify-center">
                    <StudentAvatarOrb cardNumber={top3[1].cardNumber} size="lg" />
                  </div>
                  <div className="font-mono text-xs font-extrabold text-slate-200">#2</div>
                  <div className="font-display text-lg font-extrabold text-white truncate">
                    {top3[1].name}
                  </div>
                  <div className="text-xs font-semibold text-sky-200">
                    {lang === 'bn'
                      ? getStudentAvatar(top3[1].cardNumber).titleBn
                      : getStudentAvatar(top3[1].cardNumber).titleEn}
                  </div>
                  <div className="text-xs font-bold text-white/90 font-mono tabular-nums">
                    {t.totalXpLabel(top3[1].xp)} · {top3[1].accuracy ?? 0}%
                  </div>
                </div>
              )}

              {/* 1st Place */}
              {top3[0] && (
                <div className="rounded-3xl bg-gradient-to-b from-amber-400/35 to-orange-500/20 border-2 border-amber-300/80 backdrop-blur-lg p-6 text-center space-y-2.5 order-1 sm:order-2 sm:-translate-y-2 shadow-[0_20px_50px_rgba(251,191,36,0.3)]">
                  <Crown className="w-7 h-7 text-amber-300 mx-auto" />
                  <div className="flex justify-center">
                    <StudentAvatarOrb cardNumber={top3[0].cardNumber} size="xl" />
                  </div>
                  <div className="font-mono text-xs font-extrabold text-amber-200">#1</div>
                  <div className="font-display text-2xl font-extrabold text-white truncate">
                    {top3[0].name}
                  </div>
                  <div className="text-xs font-bold text-amber-200">
                    {lang === 'bn'
                      ? getStudentAvatar(top3[0].cardNumber).titleBn
                      : getStudentAvatar(top3[0].cardNumber).titleEn}
                  </div>
                  <div className="text-sm font-extrabold text-white font-mono tabular-nums">
                    {t.totalXpLabel(top3[0].xp)} · {top3[0].accuracy ?? 0}%
                  </div>
                </div>
              )}

              {/* 3rd Place */}
              {top3[2] && (
                <div className="rounded-3xl bg-white/14 border border-white/25 backdrop-blur-lg p-5 text-center space-y-2 order-3">
                  <div className="flex justify-center">
                    <StudentAvatarOrb cardNumber={top3[2].cardNumber} size="lg" />
                  </div>
                  <div className="font-mono text-xs font-extrabold text-orange-200">#3</div>
                  <div className="font-display text-lg font-extrabold text-white truncate">
                    {top3[2].name}
                  </div>
                  <div className="text-xs font-semibold text-fuchsia-200">
                    {lang === 'bn'
                      ? getStudentAvatar(top3[2].cardNumber).titleBn
                      : getStudentAvatar(top3[2].cardNumber).titleEn}
                  </div>
                  <div className="text-xs font-bold text-white/90 font-mono tabular-nums">
                    {t.totalXpLabel(top3[2].xp)} · {top3[2].accuracy ?? 0}%
                  </div>
                </div>
              )}
            </div>

            {/* Special Shout-Outs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {topStreakStudent && (
                <div className="rounded-2xl bg-white/12 border border-white/20 backdrop-blur-md p-4 flex items-center gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 text-white flex items-center justify-center shrink-0 icon-orb-3d">
                    <Flame className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-orange-200">
                      {t.starTopStreak}
                    </div>
                    <div className="font-display text-base font-extrabold text-white truncate">
                      {topStreakStudent.name}
                    </div>
                    <div className="text-xs text-white/80 font-mono tabular-nums">
                      {t.streakSuffix(topStreakStudent.bestStreak)}
                    </div>
                  </div>
                </div>
              )}

              {mostActiveStudent && (
                <div className="rounded-2xl bg-white/12 border border-white/20 backdrop-blur-md p-4 flex items-center gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white flex items-center justify-center shrink-0 icon-orb-3d">
                    <Sparkles className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-sky-200">
                      {t.starMostActive}
                    </div>
                    <div className="font-display text-base font-extrabold text-white truncate">
                      {mostActiveStudent.name}
                    </div>
                    <div className="text-xs text-white/80 font-mono tabular-nums">
                      {t.totalXpLabel(mostActiveStudent.xp)} · {mostActiveStudent.answered}✓
                    </div>
                  </div>
                </div>
              )}

              {winningTeam && (
                <div className="rounded-2xl bg-white/12 border border-white/20 backdrop-blur-md p-4 flex items-center gap-3">
                  <span
                    className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${winningTeam.gradient} text-white flex items-center justify-center shrink-0 icon-orb-3d`}
                  >
                    <Swords className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-200">
                      {t.starWinningTeam}
                    </div>
                    <div className="font-display text-base font-extrabold text-white truncate">
                      {lang === 'bn' ? winningTeam.nameBn : winningTeam.nameEn}
                    </div>
                    <div className="text-xs text-white/80 font-mono tabular-nums">
                      {t.teamPointsLabel(winningTeam.points)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="text-center text-xs text-white/60 font-mono">
          {t.exit}: Esc
        </div>
      </div>
    </div>
  );
}
