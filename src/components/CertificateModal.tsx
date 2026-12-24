import { useEffect, useMemo, useState } from 'react';
import { Award, Download, Printer, Sparkles, X } from 'lucide-react';
import type { ClassRoster, Quiz, Student } from '../types';
import type { QuizStandingRow } from '../lib/quizStandings';
import { getStudentAvatar } from '../lib/avatars';
import { useLanguage } from '../lib/i18n';
import { StudentAvatarOrb } from './StudentAvatarOrb';

const SCHOOL_META_KEY = 'cardpulse_school_meta_v1';

type AwardPreset = 'champion' | 'second' | 'third' | 'streak' | 'active' | 'participant';

interface SchoolMeta {
  schoolName: string;
  teacherName: string;
}

function loadSchoolMeta(): SchoolMeta {
  try {
    const raw = localStorage.getItem(SCHOOL_META_KEY);
    if (!raw) return { schoolName: '', teacherName: '' };
    const parsed = JSON.parse(raw) as Partial<SchoolMeta>;
    return {
      schoolName: typeof parsed.schoolName === 'string' ? parsed.schoolName : '',
      teacherName: typeof parsed.teacherName === 'string' ? parsed.teacherName : '',
    };
  } catch {
    return { schoolName: '', teacherName: '' };
  }
}

function saveSchoolMeta(meta: SchoolMeta): void {
  try {
    localStorage.setItem(SCHOOL_META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors
  }
}

interface CertificateModalProps {
  activeClass: ClassRoster | null;
  activeQuiz?: Quiz | null;
  standings?: QuizStandingRow[];
  initialCardNumber?: number;
  onClose: () => void;
}

const AWARD_STYLES: Record<
  AwardPreset,
  { border: string; accent: string; hex1: string; hex2: string; ribbon: string }
> = {
  champion: {
    border: 'from-yellow-300 via-amber-400 to-orange-500',
    accent: 'text-amber-600',
    hex1: '#f59e0b',
    hex2: '#ea580c',
    ribbon: '#d97706',
  },
  second: {
    border: 'from-slate-200 via-sky-300 to-indigo-400',
    accent: 'text-indigo-600',
    hex1: '#6366f1',
    hex2: '#0ea5e9',
    ribbon: '#4f46e5',
  },
  third: {
    border: 'from-orange-300 via-amber-500 to-rose-400',
    accent: 'text-orange-600',
    hex1: '#f97316',
    hex2: '#e11d48',
    ribbon: '#c2410c',
  },
  streak: {
    border: 'from-orange-400 via-rose-500 to-fuchsia-500',
    accent: 'text-rose-600',
    hex1: '#f43f5e',
    hex2: '#d946ef',
    ribbon: '#be123c',
  },
  active: {
    border: 'from-sky-400 via-indigo-500 to-violet-500',
    accent: 'text-sky-600',
    hex1: '#0ea5e9',
    hex2: '#6366f1',
    ribbon: '#0284c7',
  },
  participant: {
    border: 'from-emerald-400 via-teal-500 to-sky-500',
    accent: 'text-emerald-600',
    hex1: '#10b981',
    hex2: '#0ea5e9',
    ribbon: '#059669',
  },
};

export function CertificateModal({
  activeClass,
  activeQuiz,
  standings = [],
  initialCardNumber,
  onClose,
}: CertificateModalProps) {
  const { t, lang } = useLanguage();
  const [meta, setMeta] = useState<SchoolMeta>(() => loadSchoolMeta());

  const studentOptions = useMemo<Student[]>(() => {
    const base = [...(activeClass?.students ?? [])].sort((a, b) => a.cardNumber - b.cardNumber);
    if (base.length > 0) return base;
    return standings.map((s) => ({
      id: `card-${s.cardNumber}`,
      cardNumber: s.cardNumber,
      name: s.name,
    }));
  }, [activeClass, standings]);

  const defaultCard = useMemo(() => {
    if (initialCardNumber !== undefined) return initialCardNumber;
    if (standings[0]) return standings[0].cardNumber;
    return studentOptions[0]?.cardNumber ?? 1;
  }, [initialCardNumber, standings, studentOptions]);

  const [selectedCard, setSelectedCard] = useState<number>(defaultCard);

  const selectedStanding = useMemo(
    () => standings.find((s) => s.cardNumber === selectedCard) ?? null,
    [standings, selectedCard]
  );

  const inferAward = (cardNum: number): AwardPreset => {
    const idx = standings.findIndex((s) => s.cardNumber === cardNum);
    if (idx === 0) return 'champion';
    if (idx === 1) return 'second';
    if (idx === 2) return 'third';
    return 'participant';
  };

  const [award, setAward] = useState<AwardPreset>(() => inferAward(defaultCard));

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

  function handleMetaChange(field: keyof SchoolMeta, value: string) {
    setMeta((prev) => {
      const next = { ...prev, [field]: value };
      saveSchoolMeta(next);
      return next;
    });
  }

  function handleSelectStudent(cardNum: number) {
    setSelectedCard(cardNum);
    setAward(inferAward(cardNum));
  }

  const selectedStudent = studentOptions.find((s) => s.cardNumber === selectedCard) ?? {
    id: `card-${selectedCard}`,
    cardNumber: selectedCard,
    name: selectedStanding?.name ?? `#${String(selectedCard).padStart(2, '0')}`,
  };

  const awardLabelMap: Record<AwardPreset, string> = {
    champion: t.certChampion,
    second: t.certRunnerUp2,
    third: t.certRunnerUp3,
    streak: t.certTopStreak,
    active: t.certMostActive,
    participant: t.certStarParticipant,
  };

  const style = AWARD_STYLES[award];
  const avatarInfo = getStudentAvatar(selectedStudent.cardNumber);
  const todayStr = new Date().toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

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
    const width = 1600;
    const height = 1130;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Outer gradient border
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, style.hex1);
    bgGrad.addColorStop(0.5, '#6366f1');
    bgGrad.addColorStop(1, style.hex2);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Inner cream paper
    ctx.fillStyle = '#fffdf9';
    ctx.beginPath();
    ctx.roundRect(42, 42, width - 84, height - 84, 32);
    ctx.fill();

    // Inner double gold hairline frame
    ctx.strokeStyle = style.hex1;
    ctx.lineWidth = 4;
    ctx.strokeRect(72, 72, width - 144, height - 144);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.strokeRect(86, 86, width - 172, height - 172);

    // Soft celebratory corner radial glow
    const glow = ctx.createRadialGradient(width / 2, 230, 10, width / 2, 230, 320);
    glow.addColorStop(0, `${style.hex1}28`);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(100, 100, width - 200, 420);

    // Top school name
    ctx.textAlign = 'center';
    ctx.fillStyle = '#475569';
    ctx.font = '700 28px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(meta.schoolName || 'Handsupclass', width / 2, 165);

    // Award medallion badge
    ctx.fillStyle = style.ribbon;
    ctx.beginPath();
    ctx.roundRect(width / 2 - 210, 200, 420, 60, 30);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(t.certAwardHeading, width / 2, 239);

    // Award title
    ctx.fillStyle = style.hex2;
    ctx.font = '800 40px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(awardLabelMap[award], width / 2, 340);

    // Presented to subtitle
    ctx.fillStyle = '#64748b';
    ctx.font = '700 22px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(t.certPresentedTo, width / 2, 425);

    // Student name
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 84px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(selectedStudent.name, width / 2, 530);

    // Decorative divider under name
    const lineGrad = ctx.createLinearGradient(width / 2 - 260, 0, width / 2 + 260, 0);
    lineGrad.addColorStop(0, 'rgba(99,102,241,0)');
    lineGrad.addColorStop(0.5, style.hex1);
    lineGrad.addColorStop(1, 'rgba(99,102,241,0)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 260, 565);
    ctx.lineTo(width / 2 + 260, 565);
    ctx.stroke();

    // Subtitle & quiz info
    ctx.fillStyle = '#475569';
    ctx.font = '600 28px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(t.certForAchievement, width / 2, 635);

    const quizLine = [activeQuiz?.title, activeClass?.name].filter(Boolean).join(' · ');
    ctx.fillStyle = '#1e293b';
    ctx.font = '800 34px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(quizLine || (lang === 'bn' ? 'শ্রেণিকক্ষ কুইজ' : 'Classroom Quiz'), width / 2, 692);

    // Fun avatar title + score
    const badgeLine = selectedStanding
      ? `${lang === 'bn' ? avatarInfo.titleBn : avatarInfo.titleEn} · ${t.certQuizScoreLine(
          selectedStanding.points,
          selectedStanding.accuracy
        )}`
      : `${lang === 'bn' ? avatarInfo.titleBn : avatarInfo.titleEn} · #${String(
          selectedStudent.cardNumber
        ).padStart(2, '0')}`;
    ctx.fillStyle = '#6366f1';
    ctx.font = '700 26px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(badgeLine, width / 2, 755);

    // Signature & Date row
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(220, 935);
    ctx.lineTo(580, 935);
    ctx.moveTo(width - 580, 935);
    ctx.lineTo(width - 220, 935);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 26px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(meta.teacherName || ' ', 400, 916);
    ctx.fillText(todayStr, width - 400, 916);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 20px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(t.certTeacherSign, 400, 975);
    ctx.fillText(t.certDateLabel, width - 400, 975);

    // Trigger download
    const link = document.createElement('a');
    const safeName = selectedStudent.name.replace(/[^\w\u0980-\u09FF-]+/g, '_');
    link.download = `certificate_${safeName}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  return (
    <div
      className="printable-modal-portal fixed inset-0 z-[82] flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.certTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-white/30 overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header (hidden in print) */}
        <div className="no-print px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shrink-0 icon-orb-3d">
              <Award className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {t.certTitle}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                {t.certSubtitle}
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

        {/* Customization Controls (hidden in print) */}
        <div className="no-print px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            value={selectedCard}
            onChange={(e) => handleSelectStudent(Number(e.target.value))}
            aria-label={t.certSelectStudent}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-slate-100"
          >
            {studentOptions.map((s) => (
              <option key={s.id} value={s.cardNumber}>
                #{String(s.cardNumber).padStart(2, '0')} · {s.name}
              </option>
            ))}
          </select>

          <select
            value={award}
            onChange={(e) => setAward(e.target.value as AwardPreset)}
            aria-label={t.certSelectAward}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-slate-100"
          >
            {(Object.keys(awardLabelMap) as AwardPreset[]).map((k) => (
              <option key={k} value={k}>
                {awardLabelMap[k]}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={meta.schoolName}
            onChange={(e) => handleMetaChange('schoolName', e.target.value)}
            placeholder={t.certSchoolPlaceholder}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-slate-100"
          />

          <input
            type="text"
            value={meta.teacherName}
            onChange={(e) => handleMetaChange('teacherName', e.target.value)}
            placeholder={t.certTeacherPlaceholder}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-slate-100"
          />
        </div>

        {/* Certificate Live Preview */}
        <div className="p-4 sm:p-6 bg-slate-100/80 dark:bg-slate-950/60">
          <div
            className={`printable-modal-card rounded-3xl p-2.5 sm:p-3 bg-gradient-to-br ${style.border} shadow-xl max-w-3xl mx-auto`}
          >
            <div className="rounded-[20px] bg-[#fffdf9] border-2 border-amber-200/80 p-6 sm:p-10 text-center space-y-4 relative overflow-hidden">
              <div className="text-xs sm:text-sm font-bold tracking-wider uppercase text-slate-500">
                {meta.schoolName || 'Handsupclass'}
              </div>

              <div className="flex justify-center">
                <span
                  className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r ${style.border} text-white text-xs sm:text-sm font-extrabold tracking-wide shadow-md`}
                >
                  <Sparkles className="w-4 h-4" />
                  {t.certAwardHeading}
                </span>
              </div>

              <div className={`font-display text-lg sm:text-2xl font-extrabold ${style.accent}`}>
                {awardLabelMap[award]}
              </div>

              <div className="flex justify-center pt-1">
                <StudentAvatarOrb cardNumber={selectedStudent.cardNumber} size="lg" />
              </div>

              <div className="space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  {t.certPresentedTo}
                </div>
                <div className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
                  {selectedStudent.name}
                </div>
              </div>

              <div className="w-48 h-1 mx-auto rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent" />

              <div className="space-y-1">
                <div className="text-xs sm:text-sm font-medium text-slate-500">
                  {t.certForAchievement}
                </div>
                <div className="font-display text-base sm:text-xl font-bold text-slate-800">
                  {[activeQuiz?.title, activeClass?.name].filter(Boolean).join(' · ') || 'Handsupclass Quiz'}
                </div>
                <div className="text-xs sm:text-sm font-bold text-indigo-600">
                  {lang === 'bn' ? avatarInfo.titleBn : avatarInfo.titleEn}
                  {selectedStanding &&
                    ` · ${t.certQuizScoreLine(selectedStanding.points, selectedStanding.accuracy)}`}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-6 max-w-md mx-auto">
                <div>
                  <div className="h-7 flex items-end justify-center font-display text-sm font-bold text-slate-800 border-b border-slate-300 pb-1">
                    {meta.teacherName || ''}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 mt-1">
                    {t.certTeacherSign}
                  </div>
                </div>
                <div>
                  <div className="h-7 flex items-end justify-center font-mono text-xs sm:text-sm font-bold text-slate-800 border-b border-slate-300 pb-1">
                    {todayStr}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 mt-1">
                    {t.certDateLabel}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions (hidden in print) */}
        <div className="no-print px-5 py-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handlePrint}
            className="btn-3d btn-3d-glass inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {t.certPrintBtn}
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="btn-3d btn-3d-amber inline-flex items-center gap-2 min-h-[42px] px-5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {t.certDownloadPng}
          </button>
        </div>
      </div>
    </div>
  );
}
