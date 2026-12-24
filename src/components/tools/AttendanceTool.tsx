import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  Clock,
  Copy,
  Download,
  ScanLine,
  UserCheck,
  X,
} from 'lucide-react';
import type { ClassRoster } from '../../types';
import { playStarPop } from '../../lib/audio';
import { useLanguage } from '../../lib/i18n';

export type AttendanceStatus = 'present' | 'late' | 'absent';

type AttendanceStore = Record<string, Record<string, Record<number, AttendanceStatus>>>;
// shape: { [classId]: { [YYYY-MM-DD]: { [cardNumber]: status } } }

const ATTENDANCE_STORAGE_KEY = 'cardpulse_attendance_v1';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadStore(): AttendanceStore {
  try {
    const raw = localStorage.getItem(ATTENDANCE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as AttendanceStore;
  } catch {
    return {};
  }
}

function saveStore(store: AttendanceStore): void {
  try {
    localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage errors
  }
}

interface AttendanceToolProps {
  activeClass: ClassRoster | null;
  scannedCardNumbers?: number[];
  soundEnabled?: boolean;
}

export function AttendanceTool({
  activeClass,
  scannedCardNumbers = [],
  soundEnabled = true,
}: AttendanceToolProps) {
  const { t } = useLanguage();
  const [date, setDate] = useState<string>(() => getTodayIso());
  const [store, setStore] = useState<AttendanceStore>(() => loadStore());
  const [notice, setNotice] = useState<string | null>(null);

  const classId = activeClass?.id ?? 'default';
  const students = useMemo(
    () => [...(activeClass?.students ?? [])].sort((a, b) => a.cardNumber - b.cardNumber),
    [activeClass]
  );

  const dayMap = store[classId]?.[date] ?? {};

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(id);
  }, [notice]);

  function updateDayMap(nextDay: Record<number, AttendanceStatus>) {
    setStore((prev) => {
      const next: AttendanceStore = {
        ...prev,
        [classId]: {
          ...(prev[classId] ?? {}),
          [date]: nextDay,
        },
      };
      saveStore(next);
      return next;
    });
  }

  function cycleStatus(cardNumber: number) {
    const cur = dayMap[cardNumber];
    const next = { ...dayMap };
    if (!cur) next[cardNumber] = 'present';
    else if (cur === 'present') next[cardNumber] = 'late';
    else if (cur === 'late') next[cardNumber] = 'absent';
    else delete next[cardNumber];
    if (soundEnabled) playStarPop();
    updateDayMap(next);
  }

  function handleMarkAllPresent() {
    const next: Record<number, AttendanceStatus> = {};
    for (const stu of students) {
      next[stu.cardNumber] = 'present';
    }
    if (soundEnabled) playStarPop();
    updateDayMap(next);
  }

  function handleSyncFromScan() {
    if (scannedCardNumbers.length === 0) return;
    const next = { ...dayMap };
    let added = 0;
    for (const cardNum of scannedCardNumbers) {
      if (next[cardNum] !== 'present') {
        next[cardNum] = 'present';
        added++;
      }
    }
    if (soundEnabled) playStarPop();
    updateDayMap(next);
    setNotice(t.attSyncedMsg(added || scannedCardNumbers.length));
  }

  const counts = useMemo(() => {
    let present = 0;
    let late = 0;
    let absent = 0;
    for (const stu of students) {
      const st = dayMap[stu.cardNumber];
      if (st === 'present') present++;
      else if (st === 'late') late++;
      else if (st === 'absent') absent++;
    }
    const unmarked = Math.max(0, students.length - present - late - absent);
    return { present, late, absent, unmarked };
  }, [students, dayMap]);

  function handleCopySummary() {
    const absentNames = students
      .filter((s) => dayMap[s.cardNumber] === 'absent')
      .map((s) => `#${s.cardNumber} ${s.name}`)
      .join(', ');
    const lateNames = students
      .filter((s) => dayMap[s.cardNumber] === 'late')
      .map((s) => `#${s.cardNumber} ${s.name}`)
      .join(', ');

    const lines = [
      `${activeClass?.name ?? 'Class'} — ${date}`,
      `${t.attPresent}: ${counts.present} | ${t.attLate}: ${counts.late} | ${t.attAbsent}: ${counts.absent}`,
    ];
    if (absentNames) lines.push(`${t.attAbsent}: ${absentNames}`);
    if (lateNames) lines.push(`${t.attLate}: ${lateNames}`);

    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    setNotice(t.attCopiedMsg);
  }

  function handleExportCsv() {
    const header = ['Card #', 'Student Name', 'Date', 'Status'];
    const rows = students.map((s) => [
      String(s.cardNumber),
      `"${s.name.replace(/"/g, '""')}"`,
      date,
      dayMap[s.cardNumber] ?? 'unmarked',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_${date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-emerald-500" />
            {t.attTitle}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{t.attSubtitle}</p>
        </div>

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs font-bold text-slate-900 dark:text-slate-100"
        />
      </div>

      {/* Live Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/30 p-3 text-center">
          <div className="font-display text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
            {counts.present}
          </div>
          <div className="text-[11px] font-bold text-emerald-800/80 dark:text-emerald-200">
            {t.attPresent}
          </div>
        </div>
        <div className="rounded-2xl bg-amber-500/12 border border-amber-500/30 p-3 text-center">
          <div className="font-display text-2xl font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
            {counts.late}
          </div>
          <div className="text-[11px] font-bold text-amber-800/80 dark:text-amber-200">
            {t.attLate}
          </div>
        </div>
        <div className="rounded-2xl bg-rose-500/12 border border-rose-500/30 p-3 text-center">
          <div className="font-display text-2xl font-extrabold text-rose-700 dark:text-rose-300 tabular-nums">
            {counts.absent}
          </div>
          <div className="text-[11px] font-bold text-rose-800/80 dark:text-rose-200">
            {t.attAbsent}
          </div>
        </div>
        <div className="rounded-2xl bg-slate-500/10 border border-slate-500/20 p-3 text-center">
          <div className="font-display text-2xl font-extrabold text-slate-700 dark:text-slate-200 tabular-nums">
            {counts.unmarked}
          </div>
          <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {t.attUnmarked}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      {students.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleMarkAllPresent}
            className="btn-3d btn-3d-emerald inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            {t.attMarkAllPresent}
          </button>

          {scannedCardNumbers.length > 0 && (
            <button
              type="button"
              onClick={handleSyncFromScan}
              className="btn-3d btn-3d-primary inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold cursor-pointer"
            >
              <ScanLine className="w-4 h-4" />
              {t.attSyncFromScan} ({scannedCardNumbers.length})
            </button>
          )}

          <button
            type="button"
            onClick={handleCopySummary}
            className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            {t.attCopySummary}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t.attExportCsv}
          </button>
        </div>
      )}

      {notice && (
        <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-700 text-xs font-bold text-emerald-800 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {/* Student Tiles Grid */}
      {students.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-600 dark:text-slate-300">
          {t.attNoStudents}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
          {students.map((stu) => {
            const st = dayMap[stu.cardNumber];
            let cardClass =
              'bg-white/75 dark:bg-white/8 border-slate-200 dark:border-white/15 text-slate-800 dark:text-slate-100';
            if (st === 'present') {
              cardClass =
                'bg-emerald-500/18 border-emerald-500 text-emerald-900 dark:text-emerald-100';
            } else if (st === 'late') {
              cardClass = 'bg-amber-500/18 border-amber-500 text-amber-900 dark:text-amber-100';
            } else if (st === 'absent') {
              cardClass = 'bg-rose-500/18 border-rose-500 text-rose-900 dark:text-rose-100';
            }

            return (
              <button
                key={stu.id}
                type="button"
                onClick={() => cycleStatus(stu.cardNumber)}
                className={`rounded-2xl border-2 p-2.5 text-left flex items-center justify-between gap-2 transition-all active:scale-95 cursor-pointer ${cardClass}`}
              >
                <div className="min-w-0">
                  <div className="font-mono text-[10px] font-extrabold opacity-75">
                    #{String(stu.cardNumber).padStart(2, '0')}
                  </div>
                  <div className="font-display text-xs font-extrabold truncate">{stu.name}</div>
                </div>
                <span className="shrink-0">
                  {st === 'present' && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />}
                  {st === 'late' && <Clock className="w-4 h-4 text-amber-600 dark:text-amber-300" />}
                  {st === 'absent' && <X className="w-4 h-4 text-rose-600 dark:text-rose-300" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
