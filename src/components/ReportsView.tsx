import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Award,
  BookOpenCheck,
  Check,
  Download,
  GraduationCap,
  Printer,
  RotateCcw,
  ScanLine,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import { ANSWER_OPTIONS, type AnswerOption, type AppState, type ClassRoster, type Quiz, type RecordedResponse } from '../types';
import { exportQuizReportCsv } from '../lib/csv';
import { exportStateBackupJson, parseStateBackupJson } from '../lib/storage';
import { computeClassGamification } from '../lib/gamification';
import { computeQuizStandings } from '../lib/quizStandings';
import { useLanguage } from '../lib/i18n';
import { GamificationPanel } from './GamificationPanel';
import { CertificateModal } from './CertificateModal';
import { RevisionModeModal } from './RevisionModeModal';
import { ParentReportModal } from './ParentReportModal';

interface ReportsViewProps {
  fullState: AppState;
  classes: ClassRoster[];
  quizzes: Quiz[];
  activeClass: ClassRoster | null;
  activeQuiz: Quiz | null;
  quizResponses: Record<string, Record<number, RecordedResponse>>;
  onSelectClass: (id: string) => void;
  onSelectQuiz: (id: string) => void;
  onClearQuizResults: () => void;
  onGoToScan: (questionIndex?: number) => void;
  onRestoreState: (nextState: AppState) => void;
  onResetSampleData: () => void;
}

type SortField = 'card' | 'name' | 'accuracy';

export function ReportsView({
  fullState,
  classes,
  quizzes,
  activeClass,
  activeQuiz,
  quizResponses,
  onSelectClass,
  onSelectQuiz,
  onClearQuizResults,
  onGoToScan,
  onRestoreState,
  onResetSampleData,
}: ReportsViewProps) {
  const { t } = useLanguage();
  const [sortField, setSortField] = useState<SortField>('card');
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [reportView, setReportView] = useState<'single' | 'progress' | 'leaderboard'>('single');
  const [confirmClear, setConfirmClear] = useState<boolean>(false);
  const [backupNotice, setBackupNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [pendingRestore, setPendingRestore] = useState<AppState | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [showCertificates, setShowCertificates] = useState<boolean>(false);
  const [showRevision, setShowRevision] = useState<boolean>(false);
  const [showParentReports, setShowParentReports] = useState<boolean>(false);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  function handleBackupFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupNotice(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseStateBackupJson(String(reader.result ?? ''));
        setPendingRestore(parsed);
      } catch (err) {
        setPendingRestore(null);
        setBackupNotice({
          kind: 'error',
          text: err instanceof Error ? err.message : 'Unable to read backup file.',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  const reportData = useMemo(() => {
    if (!activeQuiz || !activeClass) {
      return {
        students: [],
        questionStats: [],
        weakQuestions: [],
        absentStudents: [],
        overallAccuracy: 0,
        totalResponses: 0,
        totalCorrect: 0,
        participatingStudents: 0,
      };
    }

    const studentsMap = new Map(activeClass.students.map((s) => [s.cardNumber, s.name]));
    const cardSet = new Set<number>(activeClass.students.map((s) => s.cardNumber));
    Object.values(quizResponses).forEach((qMap) => {
      Object.keys(qMap).forEach((k) => cardSet.add(Number(k)));
    });

    const studentRows = Array.from(cardSet).map((cardNumber) => {
      let answered = 0;
      let correct = 0;
      const perQuestion = activeQuiz.questions.map((q) => {
        const rec = quizResponses[q.id]?.[cardNumber];
        if (!rec) return { answer: null as string | null, isCorrect: false };
        answered++;
        const isCorrect = rec.answer === q.correctAnswer;
        if (isCorrect) correct++;
        return { answer: rec.answer, isCorrect };
      });
      return {
        cardNumber,
        name: studentsMap.get(cardNumber) ?? t.unassignedCardName(cardNumber),
        answered,
        correct,
        accuracy: answered > 0 ? Math.round((correct / answered) * 100) : -1,
        perQuestion,
      };
    });

    studentRows.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'card') cmp = a.cardNumber - b.cardNumber;
      else if (sortField === 'name') cmp = a.name.localeCompare(b.name);
      else cmp = a.accuracy - b.accuracy;
      return sortAsc ? cmp : -cmp;
    });

    let totalResponses = 0;
    let totalCorrect = 0;

    const questionStats = activeQuiz.questions.map((q, idx) => {
      const qMap = quizResponses[q.id] ?? {};
      const entries = Object.values(qMap);
      const counts: Record<AnswerOption, number> = { A: 0, B: 0, C: 0, D: 0 };
      for (const e of entries) counts[e.answer]++;
      const correctCount = counts[q.correctAnswer];
      totalResponses += entries.length;
      totalCorrect += correctCount;
      const accuracy = entries.length > 0 ? Math.round((correctCount / entries.length) * 100) : null;
      return {
        id: q.id,
        index: idx,
        prompt: q.prompt || t.questionN(idx + 1),
        correctAnswer: q.correctAnswer,
        answered: entries.length,
        correct: correctCount,
        accuracy,
        counts,
      };
    });

    const participatingStudents = studentRows.filter((s) => s.answered > 0).length;
    const absentStudents = studentRows.filter((s) => s.answered === 0 && activeClass.students.some((st) => st.cardNumber === s.cardNumber));
    const weakQuestions = questionStats.filter((qs) => qs.accuracy !== null && qs.accuracy < 60);
    const overallAccuracy = totalResponses > 0 ? Math.round((totalCorrect / totalResponses) * 100) : 0;

    return {
      students: studentRows,
      questionStats,
      weakQuestions,
      absentStudents,
      overallAccuracy,
      totalResponses,
      totalCorrect,
      participatingStudents,
    };
  }, [activeQuiz, activeClass, quizResponses, sortField, sortAsc, t]);

  // Multi-quiz progress across all quizzes for the active class
  const progressData = useMemo(() => {
    if (!activeClass) return { assessedQuizzes: [], rows: [] };
    const assessedQuizzes = quizzes.filter((q) => {
      const byClass = fullState.responses[q.id]?.[activeClass.id];
      if (!byClass) return false;
      return Object.values(byClass).some((qMap) => Object.keys(qMap).length > 0);
    });

    const rows = [...activeClass.students]
      .sort((a, b) => a.cardNumber - b.cardNumber)
      .map((stu) => {
        let totalCorrect = 0;
        let totalAnswered = 0;
        const perQuiz = assessedQuizzes.map((q) => {
          const byClass = fullState.responses[q.id]?.[activeClass.id] ?? {};
          let qc = 0;
          let qa = 0;
          for (const question of q.questions) {
            const rec = byClass[question.id]?.[stu.cardNumber];
            if (!rec) continue;
            qa++;
            if (rec.answer === question.correctAnswer) qc++;
          }
          totalCorrect += qc;
          totalAnswered += qa;
          return {
            quizId: q.id,
            answered: qa,
            correct: qc,
            accuracy: qa > 0 ? Math.round((qc / qa) * 100) : null,
          };
        });

        return {
          student: stu,
          perQuiz,
          totalAnswered,
          totalCorrect,
          avgAccuracy: totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : null,
        };
      });

    return { assessedQuizzes, rows };
  }, [activeClass, quizzes, fullState.responses]);

  const gamificationSummary = useMemo(
    () => computeClassGamification(activeClass, quizzes, fullState.responses),
    [activeClass, quizzes, fullState.responses]
  );

  const quizStandings = useMemo(
    () =>
      computeQuizStandings(
        activeClass,
        activeQuiz,
        quizResponses,
        Math.max(0, (activeQuiz?.questions.length ?? 1) - 1)
      ),
    [activeClass, activeQuiz, quizResponses]
  );

  function toggleSort(field: SortField) {
    if (sortField === field) setSortAsc((v) => !v);
    else {
      setSortField(field);
      setSortAsc(field === 'accuracy' ? false : true);
    }
  }

  return (
    <div className="space-y-6">
      {/* Clean Printable Report Header (visible only when printing / saving PDF) */}
      <div className="hidden print-only border-b border-slate-300 pb-4 mb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-black">
              {t.printReportTitle}
            </h1>
            <p className="text-sm text-slate-700 dark:text-slate-200 mt-1">
              {reportView === 'single'
                ? `${activeClass?.name ?? ''} · ${activeQuiz?.title ?? ''}${activeQuiz?.classTag ? ` (${activeQuiz.classTag})` : ''}`
                : `${activeClass?.name ?? ''} · ${t.printReportMultiSub}`}
            </p>
          </div>
          <div className="text-right text-xs text-slate-600 dark:text-slate-300 font-mono">
            <div>{t.printDateLabel} {new Date().toLocaleDateString()}</div>
            {reportView === 'single' && reportData.totalResponses > 0 && (
              <div>{t.printOverallLabel} {reportData.overallAccuracy}%</div>
            )}
          </div>
        </div>
      </div>

      {/* Header & Actions */}
      <div className="no-print flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">
            {t.reportsTitle}
          </h1>
          <p className="text-sm text-slate-200/90 mt-1">
            {t.reportsSubtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeQuiz && activeClass && (
            <button
              type="button"
              onClick={() => setShowRevision(true)}
              className="btn-3d btn-3d-glass inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 text-xs sm:text-sm font-bold rounded-xl whitespace-nowrap cursor-pointer"
            >
              <BookOpenCheck className="w-4 h-4 text-rose-500" />
              {t.revisionBtn}
            </button>
          )}
          {activeClass && activeClass.students.length > 0 && (
            <button
              type="button"
              onClick={() => setShowCertificates(true)}
              className="btn-3d btn-3d-amber inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 text-xs sm:text-sm font-extrabold rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Award className="w-4 h-4" />
              {t.certBtn}
            </button>
          )}
          {activeClass && activeClass.students.length > 0 && (
            <button
              type="button"
              onClick={() => setShowParentReports(true)}
              className="btn-3d btn-3d-glass inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 text-xs sm:text-sm font-bold rounded-xl whitespace-nowrap cursor-pointer"
            >
              <GraduationCap className="w-4 h-4 text-indigo-500" />
              {t.parentReportBtn}
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-3d btn-3d-glass inline-flex items-center justify-center gap-2 min-h-[44px] px-4 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {t.printPdf}
          </button>
          {activeQuiz && activeClass && reportView === 'single' && (
            <button
              type="button"
              onClick={() => exportQuizReportCsv(activeQuiz, activeClass, quizResponses)}
              disabled={reportData.totalResponses === 0}
              className="btn-3d btn-3d-primary inline-flex items-center justify-center gap-2 min-h-[44px] px-4 disabled:opacity-45 text-sm font-bold rounded-xl whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" />
              {t.exportCsv}
            </button>
          )}
          {reportView === 'single' && reportData.totalResponses > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 border border-slate-200 dark:border-slate-700 hover:border-red-200 hover:bg-red-50 text-slate-600 dark:text-slate-300 hover:text-red-700 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              {t.clearData}
            </button>
          )}
          {confirmClear && (
            <div className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1">
              <span className="text-xs font-medium text-red-800">{t.clearResultsConfirm}</span>
              <button
                type="button"
                onClick={() => {
                  onClearQuizResults();
                  setConfirmClear(false);
                }}
                className="min-h-[34px] px-2.5 bg-red-600 text-white text-xs font-semibold rounded-md cursor-pointer"
              >
                {t.confirm}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[34px] px-2 text-xs text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Session Selectors & View Mode Toggle */}
      <div className="no-print glass-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="report-class" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t.classLabel}
            </label>
            <select
              id="report-class"
              value={activeClass?.id ?? ''}
              onChange={(e) => onSelectClass(e.target.value)}
              className="glass-input min-h-[40px] max-w-[240px] px-3 text-sm font-medium text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none truncate"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {reportView === 'single' && (
            <div className="flex items-center gap-2">
              <label htmlFor="report-quiz" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.quizLabel}
              </label>
              <select
                id="report-quiz"
                value={activeQuiz?.id ?? ''}
                onChange={(e) => onSelectQuiz(e.target.value)}
                className="glass-input min-h-[40px] max-w-[280px] px-3 text-sm font-medium text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none truncate"
              >
                {quizzes.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.classTag ? `${q.title} · ${q.classTag}` : q.title}
                  </option>
                ))}
              </select>
              {activeQuiz?.classTag && (
                <span className="hidden md:inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                  <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                  {activeQuiz.classTag}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-900/6 rounded-xl">
          <button
            type="button"
            onClick={() => setReportView('single')}
            className={`min-h-[34px] px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              reportView === 'single'
                ? 'bg-white dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100'
            }`}
          >
            {t.singleQuiz}
          </button>
          <button
            type="button"
            onClick={() => setReportView('progress')}
            className={`min-h-[34px] px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              reportView === 'progress'
                ? 'bg-white dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100'
            }`}
          >
            {t.multiQuizProgress}
          </button>
          <button
            type="button"
            onClick={() => setReportView('leaderboard')}
            className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              reportView === 'leaderboard'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                : 'text-amber-700 hover:text-amber-900'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            {t.leaderboardTab}
          </button>
        </div>
      </div>

      {/* Gamification Leaderboard & Badges View */}
      {reportView === 'leaderboard' && (
        <GamificationPanel
          summary={gamificationSummary}
          onOpenScan={() => onGoToScan(0)}
          activeClass={activeClass}
          activeQuiz={activeQuiz}
          quizResponses={quizResponses}
        />
      )}

      {/* Multi-Quiz Progress View */}
      {reportView === 'progress' && (
        <section className="glass-surface-strong rounded-3xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                {t.progressTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {t.progressSubtitle(progressData.assessedQuizzes.length, activeClass?.name ?? '')}
              </p>
            </div>
          </div>

          {progressData.assessedQuizzes.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {t.noQuizzesAssessedYet}
              </p>
              <button
                type="button"
                onClick={() => onGoToScan(0)}
                className="inline-flex items-center gap-2 min-h-[40px] px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer mt-1"
              >
                <ScanLine className="w-4 h-4" />
                {t.openLiveScan}
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 pl-5 pr-3 w-20">{t.card}</th>
                    <th className="py-3 px-3 min-w-[160px]">{t.student}</th>
                    {progressData.assessedQuizzes.map((q) => (
                      <th key={q.id} className="py-3 px-3 text-center max-w-[160px]">
                        <div className="truncate">{q.title}</div>
                        {q.classTag && (
                          <div className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 truncate mt-0.5">
                            {q.classTag}
                          </div>
                        )}
                      </th>
                    ))}
                    <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">{t.colAverage}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {progressData.rows.map((row) => (
                    <tr key={row.student.id} className="hover:bg-slate-50/60">
                      <td className="py-3 pl-5 pr-3 font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                        #{String(row.student.cardNumber).padStart(2, '0')}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-900 dark:text-slate-100">{row.student.name}</td>
                      {row.perQuiz.map((pq) => (
                        <td key={pq.quizId} className="py-3 px-3 text-center font-mono text-xs tabular-nums">
                          {pq.accuracy === null ? (
                            <span className="text-slate-300">—</span>
                          ) : (
                            <span
                              className={
                                pq.accuracy >= 70
                                  ? 'text-emerald-700 font-semibold'
                                  : pq.accuracy >= 50
                                  ? 'text-amber-700 font-semibold'
                                  : 'text-red-700 font-semibold'
                              }
                            >
                              {pq.accuracy}% ({pq.correct}/{pq.answered})
                            </span>
                          )}
                        </td>
                      ))}
                      <td className="py-3 pl-3 pr-5 text-right font-mono text-xs font-bold tabular-nums">
                        {row.avgAccuracy === null ? (
                          <span className="text-slate-400 font-normal">—</span>
                        ) : (
                          <span
                            className={
                              row.avgAccuracy >= 70
                                ? 'text-emerald-700'
                                : row.avgAccuracy >= 50
                                ? 'text-amber-700'
                                : 'text-red-700'
                            }
                          >
                            {row.avgAccuracy}%
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {reportView === 'single' && (
      <>

      {/* Overall Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card-3d rounded-3xl p-5">
          <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">{t.classAccuracy}</div>
          <div className="font-display text-3xl font-extrabold bg-gradient-to-r from-indigo-600 to-sky-600 dark:from-indigo-300 dark:to-sky-300 bg-clip-text text-transparent tabular-nums mt-1">
            {reportData.totalResponses > 0 ? `${reportData.overallAccuracy}%` : '—'}
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
            {t.ofCorrect(reportData.totalCorrect, reportData.totalResponses)}
          </div>
        </div>
        <div className="glass-card-3d rounded-3xl p-5">
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{t.studentsRecorded}</div>
          <div className="font-display text-3xl font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-300 dark:to-teal-300 bg-clip-text text-transparent tabular-nums mt-1">
            {reportData.participatingStudents}
            <span className="text-lg font-medium text-slate-400">
              {' '}/ {activeClass?.students.length ?? 0}
            </span>
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">{t.uniqueCardsScanned}</div>
        </div>
        <div className="glass-card-3d rounded-3xl p-5">
          <div className="text-xs font-semibold text-violet-700 dark:text-violet-300">{t.totalScans}</div>
          <div className="font-display text-3xl font-extrabold bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-300 dark:to-fuchsia-300 bg-clip-text text-transparent tabular-nums mt-1">
            {reportData.totalResponses}
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">{t.savedInBrowser}</div>
        </div>
        <div className="glass-card-3d rounded-3xl p-5">
          <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">{t.questionsMetric}</div>
          <div className="font-display text-3xl font-extrabold bg-gradient-to-r from-amber-500 to-orange-600 dark:from-amber-300 dark:to-orange-300 bg-clip-text text-transparent tabular-nums mt-1">
            {activeQuiz?.questions.length ?? 0}
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">{t.mcqItems}</div>
        </div>
      </div>

      {/* Weak Questions / Review Needed Alert */}
      {reportData.weakQuestions.length > 0 && (
        <section className="bg-amber-50/80 border border-amber-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-900">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <h2 className="font-display text-sm font-bold">
              {t.reviewRecommended(reportData.weakQuestions.length)}
            </h2>
          </div>
          <div className="space-y-2.5">
            {reportData.weakQuestions.map((wq) => (
              <div
                key={wq.id}
                className="bg-white dark:bg-slate-800/80 border border-amber-200/80 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100">Q{wq.index + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-red-700">{t.pctCorrect(wq.accuracy ?? 0)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.key}: <strong className="font-mono text-emerald-700">{wq.correctAnswer}</strong>
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{wq.prompt}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                    {ANSWER_OPTIONS.map((opt) => (
                      <span
                        key={opt}
                        className={opt === wq.correctAnswer ? 'text-emerald-700 font-semibold' : ''}
                      >
                        {opt}: {wq.counts[opt]}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onGoToScan(wq.index)}
                  className="no-print inline-flex items-center gap-1.5 min-h-[38px] px-3.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  {t.reaskBtn(wq.index + 1)}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Attendance / Unscanned Student Summary */}
      {reportData.totalResponses > 0 && reportData.absentStudents.length > 0 && (
        <div className="text-xs text-slate-600 dark:text-slate-300 px-1">
          <span className="font-semibold text-slate-800 dark:text-slate-100">{t.notScannedLine(reportData.absentStudents.length)}</span>{' '}
          {reportData.absentStudents.map((s) => `#${s.cardNumber} ${s.name}`).join(', ')}
        </div>
      )}

      {/* Empty prompt if no data yet */}
      {reportData.totalResponses === 0 && (
        <div className="no-print bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {t.noResponsesYet}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t.noResponsesYetSub}
          </p>
          <button
            type="button"
            onClick={() => onGoToScan(0)}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            <ScanLine className="w-4 h-4" />
            {t.openLiveScan}
          </button>
        </div>
      )}

      {/* Question Breakdown */}
      {activeQuiz && activeQuiz.questions.length > 0 && (
        <section className="glass-surface-strong rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            {t.questionBreakdown}
          </h2>
          <div className="space-y-4">
            {reportData.questionStats.map((qs) => {
              const barColor =
                qs.accuracy === null
                  ? 'bg-slate-200'
                  : qs.accuracy >= 70
                  ? 'bg-emerald-500'
                  : qs.accuracy >= 50
                  ? 'bg-amber-500'
                  : 'bg-red-500';
              return (
                <div
                  key={qs.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center pb-4 border-b border-slate-100 last:border-b-0 last:pb-0"
                >
                  <div className="md:col-span-6 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                        Q{qs.index + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{t.key}: <strong className="font-mono text-slate-800 dark:text-slate-100">{qs.correctAnswer}</strong></span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => onGoToScan(qs.index)}
                        className="text-sky-700 hover:underline font-medium cursor-pointer"
                      >
                        {t.scanLink}
                      </button>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{qs.prompt}</p>
                  </div>
                  <div className="md:col-span-4">
                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${qs.accuracy ?? 0}%` }}
                      />
                    </div>
                  </div>
                  <div className="md:col-span-2 text-left md:text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                    {qs.accuracy === null ? (
                      <span className="text-slate-400">{t.noScans}</span>
                    ) : (
                      <span>
                        <strong className="text-slate-900 dark:text-slate-100">{qs.accuracy}%</strong> ({qs.correct}/{qs.answered})
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Individual Student Scoreboard Table */}
      {activeQuiz && reportData.students.length > 0 && (
        <section className="glass-surface-strong rounded-3xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-900/8 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              {t.individualAccuracy}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {t.studentsCountLabel(reportData.students.length)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 pl-5 pr-3 w-24">
                    <button
                      type="button"
                      onClick={() => toggleSort('card')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:text-slate-100 cursor-pointer"
                    >
                      {t.card}
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 min-w-[160px]">
                    <button
                      type="button"
                      onClick={() => toggleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:text-slate-100 cursor-pointer"
                    >
                      {t.student}
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  {activeQuiz.questions.map((q, idx) => (
                    <th key={q.id} className="py-3 px-2 text-center font-mono whitespace-nowrap">
                      Q{idx + 1}
                    </th>
                  ))}
                  <th className="py-3 px-3 text-right whitespace-nowrap">{t.colScore}</th>
                  <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('accuracy')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:text-slate-100 cursor-pointer"
                    >
                      {t.colAccuracy}
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {reportData.students.map((stu) => (
                  <tr key={stu.cardNumber} className="hover:bg-slate-50/60">
                    <td className="py-3 pl-5 pr-3 font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      #{String(stu.cardNumber).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-900 dark:text-slate-100">{stu.name}</td>
                    {stu.perQuestion.map((pq, i) => (
                      <td key={i} className="py-3 px-2 text-center font-mono text-xs">
                        {pq.answer ? (
                          <span
                            className={`inline-flex items-center justify-center gap-0.5 font-bold ${
                              pq.isCorrect ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {pq.isCorrect ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <X className="w-3.5 h-3.5" />
                            )}
                            {pq.answer}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    ))}
                    <td className="py-3 px-3 text-right font-mono text-xs text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap">
                      {stu.answered > 0 ? `${stu.correct} / ${stu.answered}` : '—'}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono text-xs font-bold tabular-nums whitespace-nowrap">
                      {stu.accuracy < 0 ? (
                        <span className="text-slate-400 font-normal">—</span>
                      ) : (
                        <span
                          className={
                            stu.accuracy >= 70
                              ? 'text-emerald-700'
                              : stu.accuracy >= 50
                              ? 'text-amber-700'
                              : 'text-red-700'
                          }
                        >
                          {stu.accuracy}%
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      </>
      )}

      {/* Full Data Backup & Restore (JSON) */}
      <section className="no-print glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              {t.backupTitle}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              {t.backupSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                exportStateBackupJson(fullState);
                setBackupNotice({ kind: 'success', text: t.msgBackupDownloaded });
              }}
              className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-indigo-600" />
              {t.backupJsonBtn}
            </button>
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-teal-600" />
              {t.restoreJsonBtn}
            </button>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-red-700 hover:bg-red-50/80 rounded-xl whitespace-nowrap transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.resetDemoBtn}
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 bg-red-50/90 border border-red-200 rounded-xl px-2.5 py-1">
                <span className="text-xs font-semibold text-red-800">{t.resetConfirmText}</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetSampleData();
                    setConfirmReset(false);
                    setBackupNotice({ kind: 'success', text: t.msgStarterRestored });
                  }}
                  className="btn-3d min-h-[32px] px-2.5 bg-gradient-to-r from-red-500 to-rose-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {t.confirm}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[32px] px-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  {t.cancel}
                </button>
              </div>
            )}
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleBackupFileChange}
              className="hidden"
            />
          </div>
        </div>

        {pendingRestore && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-amber-950">
              {t.readyToRestore(pendingRestore.classes.length, pendingRestore.quizzes.length)}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onRestoreState(pendingRestore);
                  setPendingRestore(null);
                  setBackupNotice({ kind: 'success', text: t.msgBackupRestored });
                }}
                className="min-h-[36px] px-3.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-md cursor-pointer"
              >
                {t.restoreNowBtn}
              </button>
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="min-h-[36px] px-2.5 text-xs font-medium text-amber-900 hover:underline cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        )}

        {backupNotice && (
          <p
            className={`text-xs font-medium px-3 py-2 rounded-lg border ${
              backupNotice.kind === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {backupNotice.text}
          </p>
        )}
      </section>

      {showCertificates && (
        <CertificateModal
          activeClass={activeClass}
          activeQuiz={activeQuiz}
          standings={quizStandings}
          onClose={() => setShowCertificates(false)}
        />
      )}

      {showRevision && activeQuiz && (
        <RevisionModeModal
          activeClass={activeClass}
          activeQuiz={activeQuiz}
          quizResponses={quizResponses}
          onClose={() => setShowRevision(false)}
        />
      )}

      {showParentReports && (
        <ParentReportModal
          activeClass={activeClass}
          quizzes={quizzes}
          responses={fullState.responses}
          onClose={() => setShowParentReports(false)}
        />
      )}
    </div>
  );
}
