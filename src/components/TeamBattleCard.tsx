import { useMemo, useState } from 'react';
import { Crown, Swords, Users } from 'lucide-react';
import type { ClassRoster, Quiz, RecordedResponse } from '../types';
import { computeTeamBattle, type TeamCount } from '../lib/avatars';
import { useLanguage } from '../lib/i18n';

interface TeamBattleCardProps {
  activeClass: ClassRoster | null;
  activeQuiz: Quiz | null;
  quizResponses: Record<string, Record<number, RecordedResponse>>;
  initialTeamCount?: TeamCount;
  className?: string;
}

const TEAM_COUNTS: TeamCount[] = [2, 3, 4];

export function TeamBattleCard({
  activeClass,
  activeQuiz,
  quizResponses,
  initialTeamCount = 2,
  className = '',
}: TeamBattleCardProps) {
  const { t, lang } = useLanguage();
  const [teamCount, setTeamCount] = useState<TeamCount>(initialTeamCount);

  const standings = useMemo(
    () => computeTeamBattle(activeClass, quizResponses, activeQuiz?.questions ?? [], teamCount),
    [activeClass, quizResponses, activeQuiz, teamCount]
  );

  const maxPoints = Math.max(1, ...standings.map((s) => s.points));
  const hasAnyPoints = standings.some((s) => s.points > 0);

  return (
    <section className={`glass-surface-strong rounded-3xl p-5 sm:p-6 space-y-5 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 via-fuchsia-500 to-indigo-500 text-white flex items-center justify-center shrink-0 icon-orb-3d">
            <Swords className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
              {t.teamBattleTitle}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              {t.teamBattleSub}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900/8 dark:bg-white/10 shrink-0 self-start sm:self-center">
          {TEAM_COUNTS.map((count) => {
            const active = teamCount === count;
            return (
              <button
                key={count}
                type="button"
                onClick={() => setTeamCount(count)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-white/10'
                }`}
              >
                {t.teamsCountOption(count)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3.5">
        {standings.map((team, idx) => {
          const teamName = lang === 'bn' ? team.nameBn : team.nameEn;
          const barPct = hasAnyPoints ? Math.max(team.points > 0 ? 8 : 2, Math.round((team.points / maxPoints) * 100)) : 2;
          return (
            <div
              key={team.id}
              className={`rounded-2xl border p-3.5 sm:p-4 transition-all ${team.softBg} ${
                team.isLeader && hasAnyPoints ? 'ring-2 ring-amber-400/50 shadow-md' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-xl bg-gradient-to-br ${team.gradient} text-white font-mono text-xs font-extrabold flex items-center justify-center shrink-0 icon-orb-3d`}
                  >
                    {team.isLeader && hasAnyPoints ? (
                      <Crown className="w-4 h-4" />
                    ) : (
                      `#${idx + 1}`
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {teamName}
                      </span>
                      {team.isLeader && hasAnyPoints && (
                        <span className="text-[11px] font-extrabold text-amber-600 dark:text-amber-300">
                          {t.teamLeaderBadge}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {t.teamMembersCount(team.members)}
                      </span>
                      {team.accuracy !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold">{team.accuracy}%</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className={`font-display text-lg sm:text-xl font-extrabold tabular-nums whitespace-nowrap ${team.textAccent}`}>
                  {t.teamPointsLabel(team.points)}
                </div>
              </div>

              <div className="h-3.5 w-full rounded-full bg-slate-900/12 dark:bg-white/10 p-0.5 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${team.barGradient} transition-all duration-700 ease-out progress-shimmer`}
                  style={{ width: `${barPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {!hasAnyPoints && (
        <p className="text-xs text-center font-medium text-slate-600 dark:text-slate-300 pt-1">
          {t.teamEmptySub}
        </p>
      )}
    </section>
  );
}
