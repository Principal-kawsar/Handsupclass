import { useState } from 'react';
import {
  Award,
  Crown,
  Flame,
  Medal,
  PartyPopper,
  ScanLine,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  getLevelTierKey,
  type BadgeId,
  type ClassGamificationSummary,
} from '../lib/gamification';
import { playCelebrationChime } from '../lib/audio';
import { useLanguage, type Translations } from '../lib/i18n';
import { ConfettiBurst } from './ConfettiBurst';

interface GamificationPanelProps {
  summary: ClassGamificationSummary;
  onOpenScan: () => void;
}

const BADGE_META: Record<
  BadgeId,
  {
    icon: typeof Star;
    gradient: string;
    label: (t: Translations) => string;
    desc: (t: Translations) => string;
  }
> = {
  first_scan: {
    icon: Star,
    gradient: 'from-sky-400 to-blue-600',
    label: (t) => t.badgeFirstScan,
    desc: (t) => t.badgeFirstScanDesc,
  },
  sharp_shooter: {
    icon: Target,
    gradient: 'from-emerald-400 to-teal-600',
    label: (t) => t.badgeSharpShooter,
    desc: (t) => t.badgeSharpShooterDesc,
  },
  hot_streak: {
    icon: Flame,
    gradient: 'from-amber-400 to-orange-600',
    label: (t) => t.badgeHotStreak,
    desc: (t) => t.badgeHotStreakDesc,
  },
  perfect_quiz: {
    icon: Crown,
    gradient: 'from-yellow-400 to-amber-500',
    label: (t) => t.badgePerfectQuiz,
    desc: (t) => t.badgePerfectQuizDesc,
  },
  active_learner: {
    icon: Zap,
    gradient: 'from-violet-400 to-purple-600',
    label: (t) => t.badgeActiveLearner,
    desc: (t) => t.badgeActiveLearnerDesc,
  },
  xp_legend: {
    icon: Trophy,
    gradient: 'from-pink-500 to-rose-600',
    label: (t) => t.badgeXpLegend,
    desc: (t) => t.badgeXpLegendDesc,
  },
};

const BADGE_ORDER: BadgeId[] = [
  'first_scan',
  'sharp_shooter',
  'hot_streak',
  'perfect_quiz',
  'active_learner',
  'xp_legend',
];

function getTierLabel(level: number, t: Translations): string {
  const key = getLevelTierKey(level);
  if (key === 'master') return t.tierMaster;
  if (key === 'champion') return t.tierChampion;
  if (key === 'scholar') return t.tierScholar;
  if (key === 'explorer') return t.tierExplorer;
  return t.tierStarter;
}

export function GamificationPanel({ summary, onOpenScan }: GamificationPanelProps) {
  const { t } = useLanguage();
  const [confettiKey, setConfettiKey] = useState(0);

  const activeStudents = summary.students.filter((s) => s.xp > 0);
  const top3 = activeStudents.slice(0, 3);
  const badgeCounts = new Map<BadgeId, number>();
  summary.students.forEach((s) => {
    s.badges.forEach((b) => badgeCounts.set(b, (badgeCounts.get(b) ?? 0) + 1));
  });

  function triggerCelebrate() {
    setConfettiKey((k) => k + 1);
    playCelebrationChime();
  }

  return (
    <div className="space-y-6">
      <ConfettiBurst triggerKey={confettiKey} count={52} />

      {/* Class Level & XP Quest Hero Card */}
      <section className="glass-surface-strong rounded-3xl p-5 sm:p-7 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full opacity-40 blur-3xl"
          style={{ background: 'linear-gradient(135deg, #a855f7, #0ea5e9)' }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white flex flex-col items-center justify-center shrink-0 icon-orb-3d">
              <span className="text-[10px] font-bold uppercase tracking-wider leading-none opacity-90">
                LV
              </span>
              <span className="font-display text-2xl sm:text-3xl font-extrabold leading-none tabular-nums">
                {summary.classLevel}
              </span>
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100">
                  {t.classQuestTitle}
                </h2>
                <span className="text-xs font-semibold text-indigo-700 tabular-nums">
                  {t.classLevelLabel(summary.classLevel)}
                </span>
              </div>

              <div className="max-w-lg space-y-1.5">
                <div className="h-3.5 w-full rounded-full bg-slate-900/10 p-0.5 overflow-hidden shadow-inner">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-fuchsia-500 transition-all duration-500"
                    style={{ width: `${Math.max(summary.totalXp > 0 ? 4 : 0, summary.classLevelProgressPct)}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  <span className="font-bold text-indigo-700">
                    {t.totalXpLabel(summary.totalXp)}
                  </span>
                  <span>{t.xpToNextLevel(summary.xpToNextClassLevel)}</span>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">{t.xpRulesHint}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="glass-surface rounded-2xl px-3.5 py-2.5 text-center min-w-[92px]">
              <div className="flex items-center justify-center gap-1 text-orange-600">
                <Flame className="w-4 h-4" />
                <span className="font-display text-lg font-extrabold tabular-nums">
                  {summary.topStreak}×
                </span>
              </div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                {t.topStreakLabel}
              </div>
            </div>

            <div className="glass-surface rounded-2xl px-3.5 py-2.5 text-center min-w-[92px]">
              <div className="flex items-center justify-center gap-1 text-violet-600">
                <Award className="w-4 h-4" />
                <span className="font-display text-lg font-extrabold tabular-nums">
                  {summary.totalBadgesUnlocked}
                </span>
              </div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                {t.badgesUnlockedLabel}
              </div>
            </div>

            <button
              type="button"
              onClick={triggerCelebrate}
              className="btn-3d btn-3d-amber inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              <PartyPopper className="w-4 h-4" />
              {t.celebrateBtn}
            </button>
          </div>
        </div>
      </section>

      {activeStudents.length === 0 ? (
        <section className="glass-surface rounded-3xl p-8 sm:p-10 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center icon-orb-3d">
            <Trophy className="w-7 h-7" />
          </div>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            {t.gamificationEmptyTitle}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            {t.gamificationEmptySub}
          </p>
          <button
            type="button"
            onClick={onOpenScan}
            className="btn-3d btn-3d-primary inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl text-sm font-bold cursor-pointer mt-1"
          >
            <ScanLine className="w-4 h-4" />
            {t.openLiveScan}
          </button>
        </section>
      ) : (
        <>
          {/* 3D Glass Podium for Top 3 */}
          {top3.length > 0 && (
            <section className="glass-surface rounded-3xl p-5 sm:p-7 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Crown className="w-5 h-5 text-amber-500" />
                  {t.podiumTitle}
                </h3>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  {t.perfectQuizzesLabel}: <strong className="text-slate-900 dark:text-slate-100">{summary.perfectQuizCount}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end pt-2">
                {/* 2nd Place (left on desktop) */}
                {top3[1] && (
                  <div className="podium-silver rounded-2xl p-5 text-center space-y-2 order-2 sm:order-1 sm:translate-y-2">
                    <div className="w-11 h-11 mx-auto rounded-xl bg-gradient-to-br from-slate-200 to-slate-500 text-white flex items-center justify-center icon-orb-3d">
                      <Medal className="w-6 h-6" />
                    </div>
                    <div className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">#2</div>
                    <div className="font-display text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {top3[1].name}
                    </div>
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                      {t.totalXpLabel(top3[1].xp)} · LV {top3[1].level}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                      {top3[1].accuracy ?? 0}%
                      {top3[1].bestStreak >= 2 && ` · ${t.streakSuffix(top3[1].bestStreak)}`}
                    </div>
                  </div>
                )}

                {/* 1st Place (center elevated) */}
                {top3[0] && (
                  <div className="podium-gold rounded-3xl p-6 text-center space-y-2.5 order-1 sm:order-2 sm:-translate-y-2">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 text-white flex items-center justify-center icon-orb-3d">
                      <Crown className="w-8 h-8" />
                    </div>
                    <div className="font-mono text-xs font-extrabold text-amber-900">#1</div>
                    <div className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {top3[0].name}
                    </div>
                    <div className="text-sm font-extrabold text-amber-950 tabular-nums">
                      {t.totalXpLabel(top3[0].xp)} · LV {top3[0].level}
                    </div>
                    <div className="text-xs font-semibold text-amber-900/80 tabular-nums">
                      {top3[0].accuracy ?? 0}%
                      {top3[0].bestStreak >= 2 && ` · ${t.streakSuffix(top3[0].bestStreak)}`}
                    </div>
                  </div>
                )}

                {/* 3rd Place (right on desktop) */}
                {top3[2] && (
                  <div className="podium-bronze rounded-2xl p-5 text-center space-y-2 order-3 sm:translate-y-4">
                    <div className="w-11 h-11 mx-auto rounded-xl bg-gradient-to-br from-orange-300 to-amber-700 text-white flex items-center justify-center icon-orb-3d">
                      <Award className="w-6 h-6" />
                    </div>
                    <div className="font-mono text-xs font-bold text-orange-900">#3</div>
                    <div className="font-display text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {top3[2].name}
                    </div>
                    <div className="text-xs font-bold text-orange-950 tabular-nums">
                      {t.totalXpLabel(top3[2].xp)} · LV {top3[2].level}
                    </div>
                    <div className="text-[11px] font-semibold text-orange-900/80 tabular-nums">
                      {top3[2].accuracy ?? 0}%
                      {top3[2].bestStreak >= 2 && ` · ${t.streakSuffix(top3[2].bestStreak)}`}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Achievement Badges Showcase */}
          <section className="glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Award className="w-5 h-5 text-violet-600" />
              {t.badgeShowcaseTitle}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {BADGE_ORDER.map((id) => {
                const meta = BADGE_META[id];
                const Icon = meta.icon;
                const earnedCount = badgeCounts.get(id) ?? 0;
                const unlocked = earnedCount > 0;
                return (
                  <div
                    key={id}
                    className={`rounded-2xl p-3.5 text-center space-y-2 border transition-transform ${
                      unlocked
                        ? 'glass-card-3d border-white/90 dark:border-white/12'
                        : 'bg-white/35 dark:bg-slate-800/60 border-white/50 opacity-60'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 mx-auto rounded-xl bg-gradient-to-br ${
                        unlocked ? meta.gradient : 'from-slate-300 to-slate-400'
                      } text-white flex items-center justify-center icon-orb-3d`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
                      {meta.label(t)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {meta.desc(t)}
                    </div>
                    <div className="text-[11px] font-mono font-bold text-indigo-700 tabular-nums">
                      {earnedCount} / {summary.students.length}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Full Student XP Leaderboard Table */}
          <section className="glass-surface-strong rounded-3xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-900/5 flex items-center justify-between gap-3">
              <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                {t.xpLeaderboardTitle}
              </h3>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {t.studentsCountLabel(summary.students.length)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-900/8 bg-white/45 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 pl-5 pr-3 w-16">{t.colRank}</th>
                    <th className="py-3 px-3 min-w-[160px]">{t.student}</th>
                    <th className="py-3 px-3 min-w-[180px]">{t.colLevelXp}</th>
                    <th className="py-3 px-3 text-center whitespace-nowrap">{t.colStreak}</th>
                    <th className="py-3 px-3 text-center whitespace-nowrap">{t.colAccuracy}</th>
                    <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">{t.colBadges}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/5 text-sm">
                  {summary.students.map((stu) => (
                    <tr key={stu.cardNumber} className="hover:bg-white/45 transition-colors">
                      <td className="py-3 pl-5 pr-3 font-mono text-xs font-extrabold tabular-nums">
                        {stu.xp > 0 ? (
                          <span
                            className={
                              stu.rank === 1
                                ? 'text-amber-600'
                                : stu.rank === 2
                                ? 'text-slate-600 dark:text-slate-300'
                                : stu.rank === 3
                                ? 'text-orange-600'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            #{stu.rank}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{stu.name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          #{String(stu.cardNumber).padStart(2, '0')} · {getTierLabel(stu.level, t)}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1">
                          <span className="font-bold text-indigo-700">LV {stu.level}</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200">{stu.xp} XP</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-900/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-500 transition-all duration-300"
                            style={{ width: `${stu.levelProgressPct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-xs font-bold tabular-nums whitespace-nowrap">
                        {stu.bestStreak >= 2 ? (
                          <span className="inline-flex items-center gap-1 text-orange-600">
                            <Flame className="w-3.5 h-3.5" />
                            {stu.bestStreak}×
                          </span>
                        ) : (
                          <span className="text-slate-400">{stu.bestStreak}×</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-xs font-bold tabular-nums">
                        {stu.accuracy === null ? (
                          <span className="text-slate-300">—</span>
                        ) : (
                          <span
                            className={
                              stu.accuracy >= 70
                                ? 'text-emerald-700'
                                : stu.accuracy >= 50
                                ? 'text-amber-700'
                                : 'text-rose-700'
                            }
                          >
                            {stu.accuracy}%
                          </span>
                        )}
                      </td>
                      <td className="py-3 pl-3 pr-5">
                        <div className="flex items-center justify-end gap-1">
                          {stu.badges.length === 0 ? (
                            <span className="text-xs text-slate-300">—</span>
                          ) : (
                            stu.badges.map((bid) => {
                              const meta = BADGE_META[bid];
                              const Icon = meta.icon;
                              return (
                                <span
                                  key={bid}
                                  title={`${meta.label(t)}: ${meta.desc(t)}`}
                                  className={`w-6 h-6 rounded-lg bg-gradient-to-br ${meta.gradient} text-white inline-flex items-center justify-center shadow-sm`}
                                >
                                  <Icon className="w-3.5 h-3.5" />
                                </span>
                              );
                            })
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
