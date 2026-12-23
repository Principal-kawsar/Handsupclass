import { useRef, useState } from 'react';
import { Download, Plus, Printer, Search, Trash2, Upload, UserPlus, Users, X } from 'lucide-react';
import type { ClassRoster, Student } from '../types';
import { TOTAL_CARDS } from '../lib/markers';
import { uid } from '../lib/storage';
import { exportRosterCsv, parseRosterCsv } from '../lib/csv';
import { useLanguage } from '../lib/i18n';

interface ClassesViewProps {
  classes: ClassRoster[];
  activeClassId: string | null;
  onSelectClass: (id: string) => void;
  onCreateClass: (name: string, subject: string) => void;
  onUpdateClass: (roster: ClassRoster) => void;
  onDeleteClass: (id: string) => void;
  onPrintCards: () => void;
}

export function ClassesView({
  classes,
  activeClassId,
  onSelectClass,
  onCreateClass,
  onUpdateClass,
  onDeleteClass,
  onPrintCards,
}: ClassesViewProps) {
  const { t } = useLanguage();
  const [newClassName, setNewClassName] = useState('');
  const [newClassSubject, setNewClassSubject] = useState('');
  const [showNewClassForm, setShowNewClassForm] = useState(false);

  const [newStudentName, setNewStudentName] = useState('');
  const [selectedCardNum, setSelectedCardNum] = useState<number>(1);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [rosterSearch, setRosterSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const activeClass = classes.find((c) => c.id === activeClassId) ?? classes[0] ?? null;

  const usedCards = new Set(activeClass?.students.map((s) => s.cardNumber) ?? []);
  const rosterPct = activeClass ? Math.min(100, Math.round((activeClass.students.length / TOTAL_CARDS) * 100)) : 0;
  const trimmedSearch = rosterSearch.trim().toLowerCase();
  const filteredStudents = activeClass
    ? trimmedSearch
      ? activeClass.students.filter(
          (s) =>
            s.name.toLowerCase().includes(trimmedSearch) ||
            String(s.cardNumber).includes(trimmedSearch.replace('#', ''))
        )
      : activeClass.students
    : [];
  const availableCards: number[] = [];
  for (let i = 1; i <= TOTAL_CARDS; i++) {
    if (!usedCards.has(i)) availableCards.push(i);
  }
  const effectiveCardNum = usedCards.has(selectedCardNum)
    ? availableCards[0] ?? 1
    : selectedCardNum;

  function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newClassName.trim();
    if (!trimmed) return;
    onCreateClass(trimmed, newClassSubject.trim());
    setNewClassName('');
    setNewClassSubject('');
    setShowNewClassForm(false);
  }

  function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!activeClass) return;
    const name = newStudentName.trim();
    if (!name) return;
    if (availableCards.length === 0) {
      setErrorMsg(t.errAllCardsUsed);
      return;
    }
    setErrorMsg(null);
    const nextStudent: Student = {
      id: uid('stu'),
      cardNumber: effectiveCardNum,
      name,
    };
    onUpdateClass({
      ...activeClass,
      students: [...activeClass.students, nextStudent].sort((a, b) => a.cardNumber - b.cardNumber),
      updatedAt: new Date().toISOString(),
    });
    setNewStudentName('');
    const nextFree = availableCards.find((n) => n !== effectiveCardNum);
    if (nextFree) setSelectedCardNum(nextFree);
  }

  function handleBulkImport() {
    if (!activeClass) return;
    const names = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (names.length === 0) return;

    const free = [...availableCards];
    const added: Student[] = [];
    for (const name of names) {
      const cardNum = free.shift();
      if (!cardNum) break;
      added.push({ id: uid('stu'), cardNumber: cardNum, name });
    }

    if (added.length < names.length) {
      setErrorMsg(t.errBulkLimit(added.length));
    } else {
      setErrorMsg(null);
    }

    onUpdateClass({
      ...activeClass,
      students: [...activeClass.students, ...added].sort((a, b) => a.cardNumber - b.cardNumber),
      updatedAt: new Date().toISOString(),
    });
    setBulkText('');
    setShowBulkImport(false);
    setSuccessMsg(t.msgAddedStudents(added.length));
  }

  function handleCsvFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !activeClass) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const parsed = parseRosterCsv(text);
      if (parsed.length === 0) {
        setErrorMsg(t.errCsvEmpty);
        return;
      }

      const taken = new Set(activeClass.students.map((s) => s.cardNumber));
      const existing = [...activeClass.students];
      const nextFree = () => {
        for (let n = 1; n <= TOTAL_CARDS; n++) {
          if (!taken.has(n)) return n;
        }
        return null;
      };

      let addedCount = 0;
      let updatedCount = 0;
      let skippedCount = 0;

      for (const entry of parsed) {
        if (entry.cardNumber && entry.cardNumber >= 1 && entry.cardNumber <= TOTAL_CARDS) {
          const matchIdx = existing.findIndex((s) => s.cardNumber === entry.cardNumber);
          if (matchIdx !== -1) {
            existing[matchIdx] = { ...existing[matchIdx], name: entry.name };
            updatedCount++;
          } else {
            existing.push({ id: uid('stu'), cardNumber: entry.cardNumber, name: entry.name });
            taken.add(entry.cardNumber);
            addedCount++;
          }
        } else {
          const slot = nextFree();
          if (slot === null) {
            skippedCount++;
          } else {
            existing.push({ id: uid('stu'), cardNumber: slot, name: entry.name });
            taken.add(slot);
            addedCount++;
          }
        }
      }

      existing.sort((a, b) => a.cardNumber - b.cardNumber);
      onUpdateClass({
        ...activeClass,
        students: existing,
        updatedAt: new Date().toISOString(),
      });

      setSuccessMsg(t.msgCsvComplete(addedCount, updatedCount));
      if (skippedCount > 0) {
        setErrorMsg(t.errCsvSkipped(skippedCount));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handleRenameStudent(studentId: string, name: string) {
    if (!activeClass) return;
    onUpdateClass({
      ...activeClass,
      students: activeClass.students.map((s) => (s.id === studentId ? { ...s, name } : s)),
      updatedAt: new Date().toISOString(),
    });
  }

  function handleReassignCard(studentId: string, newCard: number) {
    if (!activeClass) return;
    const conflict = activeClass.students.find((s) => s.cardNumber === newCard && s.id !== studentId);
    const current = activeClass.students.find((s) => s.id === studentId);
    if (!current) return;

    const updatedStudents = activeClass.students
      .map((s) => {
        if (s.id === studentId) return { ...s, cardNumber: newCard };
        if (conflict && s.id === conflict.id) return { ...s, cardNumber: current.cardNumber };
        return s;
      })
      .sort((a, b) => a.cardNumber - b.cardNumber);

    onUpdateClass({
      ...activeClass,
      students: updatedStudents,
      updatedAt: new Date().toISOString(),
    });
  }

  function handleRemoveStudent(studentId: string) {
    if (!activeClass) return;
    onUpdateClass({
      ...activeClass,
      students: activeClass.students.filter((s) => s.id !== studentId),
      updatedAt: new Date().toISOString(),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-indigo-700 via-sky-700 to-teal-600 dark:from-indigo-300 dark:via-sky-300 dark:to-teal-300 bg-clip-text text-transparent">
            {t.classesTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {t.classesSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewClassForm((v) => !v)}
          className="btn-3d btn-3d-primary inline-flex items-center justify-center gap-2 min-h-[44px] px-4 text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t.newClass}
        </button>
      </div>

      {showNewClassForm && (
        <form
          onSubmit={handleCreateClass}
          className="glass-surface-strong rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">{t.classNameLabel}</label>
            <input
              type="text"
              required
              placeholder={t.classNamePlaceholder}
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              className="glass-input w-full min-h-[42px] px-3 text-sm rounded-xl focus:outline-none"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">{t.subjectOptionalLabel}</label>
            <input
              type="text"
              placeholder={t.subjectPlaceholder}
              value={newClassSubject}
              onChange={(e) => setNewClassSubject(e.target.value)}
              className="glass-input w-full min-h-[42px] px-3 text-sm rounded-xl focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3 flex gap-2">
            <button
              type="submit"
              className="btn-3d btn-3d-emerald flex-1 min-h-[42px] px-4 text-sm font-semibold rounded-xl cursor-pointer"
            >
              {t.create}
            </button>
            <button
              type="button"
              onClick={() => setShowNewClassForm(false)}
              className="btn-3d btn-3d-glass min-h-[42px] px-3 text-sm font-semibold rounded-xl cursor-pointer"
            >
              {t.cancel}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Class list sidebar */}
        <aside className="lg:col-span-4 glass-surface-strong rounded-3xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/70 dark:border-white/12 text-xs font-semibold text-slate-600 dark:text-slate-300">
            {t.yourClasses(classes.length)}
          </div>
          {classes.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.noClassesYet}
            </div>
          ) : (
            <div className="divide-y divide-white/60">
              {classes.map((cls) => {
                const isSelected = cls.id === activeClass?.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => onSelectClass(cls.id)}
                    className={`w-full text-left px-5 py-3.5 transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-indigo-500/15 via-sky-500/12 to-transparent border-l-4 border-indigo-600'
                        : 'hover:bg-white/50 dark:hover:bg-white/10 border-l-4 border-transparent'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-semibold truncate ${
                          isSelected ? 'text-indigo-900' : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {cls.name}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 truncate tabular-nums">
                        {cls.subject ? `${cls.subject} · ` : ''}
                        {t.cardsRatio(cls.students.length, TOTAL_CARDS)}
                      </div>
                    </div>
                    {isSelected && (
                      <span className="text-xs font-bold text-indigo-700 whitespace-nowrap shrink-0">
                        {t.active}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Active class editor */}
        <section className="lg:col-span-8 glass-surface-strong rounded-3xl p-5 sm:p-6 space-y-5">
          {!activeClass ? (
            <div className="py-12 text-center space-y-2">
              <Users className="w-8 h-8 text-indigo-300 mx-auto" />
              <p className="text-sm text-slate-600 dark:text-slate-300">{t.selectOrCreateClass}</p>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-white/70 dark:border-white/12">
                <div className="flex-1 min-w-0 space-y-1.5">
                  <input
                    type="text"
                    value={activeClass.name}
                    onChange={(e) =>
                      onUpdateClass({
                        ...activeClass,
                        name: e.target.value,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    aria-label={t.classNameLabel}
                    className="w-full font-display text-xl font-bold text-slate-900 dark:text-slate-100 bg-transparent border border-transparent hover:border-white/80 focus:border-sky-500 focus:bg-white/80 rounded-lg px-2 py-0.5 -mx-2 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={activeClass.subject ?? ''}
                    placeholder={t.addSubjectPlaceholder}
                    onChange={(e) =>
                      onUpdateClass({
                        ...activeClass,
                        subject: e.target.value,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    aria-label={t.subjectOptionalLabel}
                    className="w-full text-sm text-slate-600 dark:text-slate-300 bg-transparent border border-transparent hover:border-white/80 focus:border-sky-500 focus:bg-white/80 rounded-lg px-2 py-0.5 -mx-2 focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => csvInputRef.current?.click()}
                    className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-indigo-600" />
                    {t.importCsv}
                  </button>
                  <button
                    type="button"
                    onClick={() => exportRosterCsv(activeClass)}
                    disabled={activeClass.students.length === 0}
                    className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-semibold disabled:opacity-40 rounded-xl whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-teal-600" />
                    {t.exportCsv}
                  </button>
                  <button
                    type="button"
                    onClick={onPrintCards}
                    className="btn-3d btn-3d-primary inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    {t.printCards}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteClass(activeClass.id)}
                    aria-label={t.colRemove}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-red-600 hover:bg-red-50/80 rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <input
                    ref={csvInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFileUpload}
                    className="hidden"
                  />
                </div>
              </div>

              {/* 60-card Capacity Meter */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-700 dark:text-slate-200 tabular-nums">
                    {t.cardsRatio(activeClass.students.length, TOTAL_CARDS)}
                  </span>
                  <span className="text-indigo-700 tabular-nums">
                    {t.cardsRemainingLabel(availableCards.length)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/75 dark:bg-slate-800/60 border border-white/90 dark:border-white/12 overflow-hidden shadow-inner">
                  <div
                    className={`h-full rounded-full transition-all duration-500 progress-shimmer ${
                      rosterPct >= 90
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                        : 'bg-gradient-to-r from-indigo-500 via-sky-500 to-teal-400'
                    }`}
                    style={{ width: `${Math.max(rosterPct, activeClass.students.length > 0 ? 4 : 0)}%` }}
                  />
                </div>
              </div>

              {/* Add single student row */}
              <form onSubmit={handleAddStudent} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-6">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    {t.addStudentLabel}
                  </label>
                  <input
                    type="text"
                    placeholder={t.studentNamePlaceholder}
                    value={newStudentName}
                    onChange={(e) => setNewStudentName(e.target.value)}
                    className="glass-input w-full min-h-[42px] px-3 text-sm rounded-xl focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    {t.cardNumberLabel}
                  </label>
                  <select
                    value={effectiveCardNum}
                    onChange={(e) => setSelectedCardNum(Number(e.target.value))}
                    disabled={availableCards.length === 0}
                    className="glass-input w-full min-h-[42px] px-3 text-sm font-mono tabular-nums rounded-xl focus:outline-none"
                  >
                    {availableCards.length === 0 ? (
                      <option value={0}>{t.fullCards}</option>
                    ) : (
                      availableCards.map((num) => (
                        <option key={num} value={num}>
                          #{String(num).padStart(2, '0')}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div className="sm:col-span-3 flex gap-2">
                  <button
                    type="submit"
                    disabled={availableCards.length === 0 || !newStudentName.trim()}
                    className="btn-3d btn-3d-emerald flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 disabled:opacity-45 text-sm font-semibold rounded-xl whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                  >
                    <UserPlus className="w-4 h-4" />
                    {t.addBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBulkImport((v) => !v)}
                    className="btn-3d btn-3d-glass min-h-[42px] px-3 text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer"
                  >
                    {t.bulkBtn}
                  </button>
                </div>
              </form>

              {errorMsg && (
                <p className="text-xs font-medium text-red-700 bg-red-50/90 border border-red-200 px-3 py-2 rounded-xl">
                  {errorMsg}
                </p>
              )}

              {successMsg && (
                <p className="text-xs font-medium text-emerald-800 bg-emerald-50/90 border border-emerald-200 px-3 py-2 rounded-xl">
                  {successMsg}
                </p>
              )}

              {showBulkImport && (
                <div className="glass-surface rounded-2xl p-4 space-y-3">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t.bulkHelper}
                  </label>
                  <textarea
                    rows={4}
                    placeholder={'Samira Hassan\nJordan Lee\nMateo Silva'}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    className="glass-input w-full p-3 text-sm rounded-xl focus:outline-none"
                  />
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setShowBulkImport(false)}
                      className="btn-3d btn-3d-glass min-h-[38px] px-3 text-xs font-semibold rounded-xl cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={handleBulkImport}
                      className="btn-3d btn-3d-primary min-h-[38px] px-4 text-xs font-semibold rounded-xl cursor-pointer"
                    >
                      {t.importNamesBtn}
                    </button>
                  </div>
                </div>
              )}

              {/* Search bar for larger rosters */}
              {activeClass.students.length > 5 && (
                <div className="relative max-w-sm">
                  <Search className="w-4 h-4 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    placeholder={t.rosterSearchPlaceholder}
                    className="glass-input w-full min-h-[38px] pl-9 pr-8 text-xs rounded-xl focus:outline-none"
                  />
                  {rosterSearch && (
                    <button
                      type="button"
                      onClick={() => setRosterSearch('')}
                      aria-label={t.cancel}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Roster table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/80 dark:border-white/12 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <th className="py-2.5 pr-4 w-28">{t.colCardHash}</th>
                      <th className="py-2.5 px-2">{t.colStudentName}</th>
                      <th className="py-2.5 pl-4 w-16 text-right">{t.colRemove}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/60 text-sm">
                    {activeClass.students.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-slate-500 dark:text-slate-400">
                          {t.noStudentsYet}
                        </td>
                      </tr>
                    ) : filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-slate-500 dark:text-slate-400">
                          {t.rosterNoMatch}
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((stu) => (
                        <tr key={stu.id} className="hover:bg-white/45 transition-colors">
                          <td className="py-2 pr-4">
                            <select
                              value={stu.cardNumber}
                              onChange={(e) => handleReassignCard(stu.id, Number(e.target.value))}
                              aria-label={`Card number for ${stu.name}`}
                              className="glass-input min-h-[38px] px-2.5 text-sm font-mono font-semibold tabular-nums rounded-lg focus:outline-none"
                            >
                              {Array.from({ length: TOTAL_CARDS }, (_, i) => i + 1).map((num) => (
                                <option key={num} value={num}>
                                  #{String(num).padStart(2, '0')}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={stu.name}
                              onChange={(e) => handleRenameStudent(stu.id, e.target.value)}
                              aria-label={`Student name for card ${stu.cardNumber}`}
                              className="w-full min-h-[38px] px-2.5 text-sm text-slate-900 dark:text-slate-100 bg-transparent border border-transparent hover:border-white/80 focus:border-sky-500 focus:bg-white/80 rounded-lg focus:outline-none"
                            />
                          </td>
                          <td className="py-2 pl-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveStudent(stu.id)}
                              aria-label={`Remove ${stu.name}`}
                              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50/80 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
