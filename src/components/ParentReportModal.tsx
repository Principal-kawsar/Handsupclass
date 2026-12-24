import { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Flame,
  GraduationCap,
  Minus,
  Printer,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type { AppState, ClassRoster, Quiz } from '../types';
import { computeClassGamification } from '../lib/gamification';
import { getStudentAvatar } from '../lib/avatars';
import { useLanguage } from '../lib/i18n';
import { StudentAvatarOrb } from './StudentAvatarOrb';

interface ParentReportModalProps {
  activeClass: ClassRoster | null;
  quizzes: Quiz[];
  responses: AppState['responses'];
  initialCardNumber?: number;
  onClose: () => void;
}

export function ParentReportModal({
  activeClass,
  quizzes,
  responses,
  initialCardNumber,
  onClose,
}: ParentReportModalProps) {
  const { t, lang } = useLanguage();
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const students = useMemo(
    () => [...(activeClass?.students ?? [])].sort((a, b) => a.cardNumber - b.cardNumber),
    [activeClass]
  );

  const [selectedCard, setSelectedCard] = useState<number>(
    initialCardNumber ?? students[0]?.cardNumber ?? 1
  );

  const gamification = useMemo(
    () => computeClassGamification(activeClass, quizzes, responses),
    [activeClass, quizzes, responses]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) => s.name.toLowerCase().includes(q) || String(s.cardNumber).includes(q)
    );
  }, [students, search]);

  const selectedStudent = students.find((s) => s.cardNumber === selectedCard) ?? students[0] ?? null;

  const studentReport = useMemo(() => {
    if (!activeClass || !selectedStudent) {
      return {
        quizRows: [] as Array<{ title: string; answered: number; correct: number; accuracy: number }>,
        avgAccuracy: 0,
        trend: 'steady' as 'up' | 'steady' | 'practice',
        xp: 0,
        bestStreak: 0,
      };
    }

    const quizRows: Array<{ title: string; answered: number; correct: number; accuracy: number }> = [];
    let totalAnswered = 0;
    let totalCorrect = 0;

    for (const quiz of quizzes) {
      const byClass = responses[quiz.id]?.[activeClass.id];
      if (!byClass) continue;
      let qa = 0;
      let qc = 0;
      for (const q of quiz.questions) {
        const rec = byClass[q.id]?.[selectedStudent.cardNumber];
        if (!rec) continue;
        qa++;
        if (rec.answer === q.correctAnswer) qc++;
      }
      if (qa > 0) {
        totalAnswered += qa;
        totalCorrect += qc;
        quizRows.push({
          title: quiz.title,
          answered: qa,
          correct: qc,
          accuracy: Math.round((qc / qa) * 100),
        });
      }
    }

    const avgAccuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

    let trend: 'up' | 'steady' | 'practice' = avgAccuracy >= 70 ? 'steady' : 'practice';
    if (quizRows.length >= 2) {
      const mid = Math.floor(quizRows.length / 2);
      const firstAvg =
        quizRows.slice(0, mid).reduce((a, b) => a + b.accuracy, 0) / Math.max(1, mid);
      const secondAvg =
        quizRows.slice(mid).reduce((a, b) => a + b.accuracy, 0) /
        Math.max(1, quizRows.length - mid);
      if (secondAvg - firstAvg >= 5) trend = 'up';
      else if (secondAvg < 55) trend = 'practice';
      else trend = 'steady';
    }

    const gRow = gamification.students.find((g) => g.cardNumber === selectedStudent.cardNumber);

    return {
      quizRows,
      avgAccuracy,
      trend,
      xp: gRow?.xp ?? 0,
      bestStreak: gRow?.bestStreak ?? 0,
    };
  }, [activeClass, selectedStudent, quizzes, responses, gamification]);

  const avatarInfo = getStudentAvatar(selectedStudent?.cardNumber ?? 1);
  const todayStr = new Date().toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const trendLabel =
    studentReport.trend === 'up'
      ? t.parentTrendUp
      : studentReport.trend === 'practice'
      ? t.parentTrendPractice
      : t.parentTrendSteady;

  function handleCopyMessage() {
    if (!selectedStudent) return;
    const msg =
      lang === 'bn'
        ? `প্রিয় অভিভাবক,\n${activeClass?.name ?? ''} শ্রেণির ${selectedStudent.name} (কার্ড #${
            selectedStudent.cardNumber
          })-এর কুইজ অগ্রগতি রিপোর্ট:\n• মোট কুইজ: ${studentReport.quizRows.length}\n• গড় সঠিকতা: ${
            studentReport.avgAccuracy
          }%\n• সেরা স্ট্রিক: ${studentReport.bestStreak}\n• মোট XP: ${
            studentReport.xp
          }\nমন্তব্য: ${trendLabel}। ধন্যবাদ!`
        : `Dear Parent,\nProgress report for ${selectedStudent.name} (Card #${
            selectedStudent.cardNumber
          }, ${activeClass?.name ?? ''}):\n• Quizzes completed: ${
            studentReport.quizRows.length
          }\n• Avg accuracy: ${studentReport.avgAccuracy}%\n• Best streak: ${
            studentReport.bestStreak
          }\n• Total XP: ${studentReport.xp}\nStatus: ${trendLabel}. Thank you!`;
    navigator.clipboard?.writeText(msg).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  }

  function handlePrint() {
    document.body.classList.add('print-modal-only');
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => {
        document.body.classList.remove('print-modal-only');
      }, 300);
    }, 80);
  }

  function handleDownloadPng() {
    if (!selectedStudent) return;
    const w = 1080;
    const h = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Vibrant gradient background
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#4f46e5');
    bg.addColorStop(0.5, '#0ea5e9');
    bg.addColorStop(1, '#d946ef');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Inner frosted white card
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(56, 56, w - 112, h - 112, 44);
    ctx.fill();

    // Header bar
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6366f1';
    ctx.font = '800 28px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(t.parentReportTitle, w / 2, 140);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 24px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(`${activeClass?.name ?? ''} · ${todayStr}`, w / 2, 185);

    // Student Name
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 64px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(selectedStudent.name, w / 2, 285);

    ctx.fillStyle = '#0ea5e9';
    ctx.font = '700 26px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(
      `#${String(selectedStudent.cardNumber).padStart(2, '0')} · ${
        lang === 'bn' ? avatarInfo.titleBn : avatarInfo.titleEn
      }`,
      w / 2,
      332
    );

    // Trend pill
    const pillColor =
      studentReport.trend === 'up'
        ? '#10b981'
        : studentReport.trend === 'practice'
        ? '#f59e0b'
        : '#6366f1';
    ctx.fillStyle = pillColor;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 220, 368, 440, 56, 28);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(trendLabel, w / 2, 405);

    // 4 Stat boxes
    const stats = [
      { label: t.parentQuizzesTaken, value: String(studentReport.quizRows.length) },
      { label: t.parentAvgAccuracy, value: `${studentReport.avgAccuracy}%` },
      { label: t.parentBestStreak, value: String(studentReport.bestStreak) },
      { label: t.parentTotalXp, value: String(studentReport.xp) },
    ];
    const boxW = 205;
    const gap = 22;
    const startX = (w - (boxW * 4 + gap * 3)) / 2;
    stats.forEach((st, idx) => {
      const bx = startX + idx * (boxW + gap);
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, 468, boxW, 130, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(st.value, bx + boxW / 2, 535);
      ctx.fillStyle = '#64748b';
      ctx.font = '700 20px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
      ctx.fillText(st.label, bx + boxW / 2, 574);
    });

    // Quiz breakdown bars
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e293b';
    ctx.font = '800 28px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(t.parentQuizBreakdown, 110, 675);

    const rows = studentReport.quizRows.slice(-6);
    rows.forEach((r, idx) => {
      const ry = 720 + idx * 80;
      ctx.fillStyle = '#334155';
      ctx.font = '700 24px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
      const title = r.title.length > 34 ? `${r.title.slice(0, 33)}…` : r.title;
      ctx.fillText(title, 110, ry);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 24px "IBM Plex Mono", monospace';
      ctx.fillText(`${r.accuracy}% (${r.correct}/${r.answered})`, w - 110, ry);
      ctx.textAlign = 'left';

      // Track
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(110, ry + 16, w - 220, 22, 11);
      ctx.fill();

      // Bar fill
      const barW = Math.max(20, ((w - 220) * r.accuracy) / 100);
      ctx.fillStyle = r.accuracy >= 75 ? '#10b981' : r.accuracy >= 50 ? '#f59e0b' : '#f43f5e';
      ctx.beginPath();
      ctx.roundRect(110, ry + 16, barW, 22, 11);
      ctx.fill();
    });

    // Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Handsupclass · Classroom Progress Card', w / 2, h - 102);

    const link = document.createElement('a');
    const safeName = selectedStudent.name.replace(/[^\w\u0980-\u09FF-]+/g, '_');
    link.download = `progress_${safeName}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  return (
    <div
      className="printable-modal-portal fixed inset-0 z-[82] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.parentReportTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="no-print px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 via-sky-500 to-fuchsia-500 text-white flex items-center justify-center icon-orb-3d shrink-0">
              <GraduationCap className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {t.parentReportTitle}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                {t.parentReportSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.exit}
            className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
          {/* Student Selector Sidebar */}
          <aside className="no-print md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/70 dark:bg-slate-900">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.parentSearchPlaceholder}
                className="w-full min-h-[38px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="max-h-48 md:max-h-[420px] overflow-y-auto space-y-1.5">
              {filteredStudents.map((stu) => {
                const active = selectedStudent?.cardNumber === stu.cardNumber;
                return (
                  <button
                    key={stu.id}
                    type="button"
                    onClick={() => setSelectedCard(stu.cardNumber)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
                        : 'hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <StudentAvatarOrb cardNumber={stu.cardNumber} size="xs" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold truncate">{stu.name}</div>
                      <div className={`text-[10px] font-mono ${active ? 'text-white/80' : 'text-slate-500'}`}>
                        #{String(stu.cardNumber).padStart(2, '0')}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Report Preview Card */}
          <div className="md:col-span-8 p-4 sm:p-6 bg-slate-100/70 dark:bg-slate-950/50 flex flex-col justify-between gap-4">
            {!selectedStudent ? (
              <div className="text-center text-sm text-slate-500 p-10">
                {t.parentNoQuizzesYet}
              </div>
            ) : (
              <div className="printable-modal-card rounded-3xl p-2 bg-gradient-to-br from-indigo-500 via-sky-500 to-fuchsia-500 shadow-lg">
                <div className="rounded-[20px] bg-white p-5 sm:p-7 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <StudentAvatarOrb cardNumber={selectedStudent.cardNumber} size="lg" />
                      <div>
                        <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                          {selectedStudent.name}
                        </h3>
                        <p className="text-xs font-semibold text-slate-500">
                          {activeClass?.name} · #{String(selectedStudent.cardNumber).padStart(2, '0')} ·{' '}
                          {lang === 'bn' ? avatarInfo.titleBn : avatarInfo.titleEn}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold text-white ${
                        studentReport.trend === 'up'
                          ? 'bg-emerald-500'
                          : studentReport.trend === 'practice'
                          ? 'bg-amber-500'
                          : 'bg-indigo-500'
                      }`}
                    >
                      {studentReport.trend === 'up' && <TrendingUp className="w-3.5 h-3.5" />}
                      {studentReport.trend === 'practice' && <TrendingDown className="w-3.5 h-3.5" />}
                      {studentReport.trend === 'steady' && <Minus className="w-3.5 h-3.5" />}
                      {trendLabel}
                    </span>
                  </div>

                  {/* 4 Key Stats */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 text-center">
                      <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                        {studentReport.quizRows.length}
                      </div>
                      <div className="text-[11px] font-bold text-slate-500">{t.parentQuizzesTaken}</div>
                    </div>
                    <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3 text-center">
                      <div className="font-display text-2xl font-extrabold text-sky-700 tabular-nums">
                        {studentReport.avgAccuracy}%
                      </div>
                      <div className="text-[11px] font-bold text-sky-700/80">{t.parentAvgAccuracy}</div>
                    </div>
                    <div className="rounded-2xl bg-orange-50 border border-orange-200 p-3 text-center">
                      <div className="font-display text-2xl font-extrabold text-orange-700 tabular-nums inline-flex items-center gap-1">
                        <Flame className="w-5 h-5" />
                        {studentReport.bestStreak}
                      </div>
                      <div className="text-[11px] font-bold text-orange-700/80">{t.parentBestStreak}</div>
                    </div>
                    <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-3 text-center">
                      <div className="font-display text-2xl font-extrabold text-indigo-700 tabular-nums inline-flex items-center gap-1">
                        <Sparkles className="w-4 h-4" />
                        {studentReport.xp}
                      </div>
                      <div className="text-[11px] font-bold text-indigo-700/80">{t.parentTotalXp}</div>
                    </div>
                  </div>

                  {/* Per-Quiz Breakdown */}
                  <div className="space-y-2.5">
                    <h4 className="font-display text-sm font-extrabold text-slate-800">
                      {t.parentQuizBreakdown}
                    </h4>
                    {studentReport.quizRows.length === 0 ? (
                      <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
                        {t.parentNoQuizzesYet}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {studentReport.quizRows.map((row, idx) => (
                          <div key={idx} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-slate-700 truncate">{row.title}</span>
                              <span className="font-mono font-extrabold text-slate-900 tabular-nums shrink-0">
                                {row.accuracy}% ({row.correct}/{row.answered})
                              </span>
                            </div>
                            <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  row.accuracy >= 75
                                    ? 'bg-emerald-500'
                                    : row.accuracy >= 50
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500'
                                }`}
                                style={{ width: `${row.accuracy}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="text-[11px] font-mono text-slate-400 text-right">
                    Handsupclass · {todayStr}
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            {selectedStudent && (
              <div className="no-print flex flex-wrap items-center justify-end gap-2">
                {copied && (
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-300 mr-1">
                    {t.parentMessageCopied}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  {t.parentCopyMessage}
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  {t.certPrintBtn}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="btn-3d btn-3d-primary inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl text-xs font-extrabold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  {t.parentDownloadCard}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
