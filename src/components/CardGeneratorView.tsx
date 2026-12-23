import { useMemo, useState } from 'react';
import { Download, Printer, RotateCw, X } from 'lucide-react';
import type { AnswerOption, ClassRoster } from '../types';
import { drawCardToCanvas, TOTAL_CARDS } from '../lib/markers';
import { MarkerCardSvg } from './MarkerCardSvg';
import { useLanguage } from '../lib/i18n';

interface CardGeneratorViewProps {
  activeClass: ClassRoster | null;
}

const ROTATION_BY_ANSWER: Record<AnswerOption, number> = {
  A: 0,
  D: 90,
  C: 180,
  B: 270,
};

export function CardGeneratorView({ activeClass }: CardGeneratorViewProps) {
  const { t } = useLanguage();
  const [cardsPerPage, setCardsPerPage] = useState<2 | 4>(4);
  const [fromCard, setFromCard] = useState<number>(1);
  const [toCard, setToCard] = useState<number>(
    activeClass && activeClass.students.length > 0
      ? Math.max(4, Math.min(TOTAL_CARDS, activeClass.students.length))
      : 12
  );
  const [showStudentNames, setShowStudentNames] = useState<boolean>(true);
  const [showCutLines, setShowCutLines] = useState<boolean>(true);

  const [inspectedCard, setInspectedCard] = useState<number | null>(null);
  const [inspectAnswer, setInspectAnswer] = useState<AnswerOption>('A');

  const studentByCard = useMemo(() => {
    const map = new Map<number, string>();
    activeClass?.students.forEach((s) => map.set(s.cardNumber, s.name));
    return map;
  }, [activeClass]);

  const cardNumbers = useMemo(() => {
    const start = Math.max(1, Math.min(TOTAL_CARDS, fromCard));
    const end = Math.max(start, Math.min(TOTAL_CARDS, toCard));
    const list: number[] = [];
    for (let i = start; i <= end; i++) list.push(i);
    return list;
  }, [fromCard, toCard]);

  const pages = useMemo(() => {
    const chunks: number[][] = [];
    for (let i = 0; i < cardNumbers.length; i += cardsPerPage) {
      chunks.push(cardNumbers.slice(i, i + cardsPerPage));
    }
    return chunks;
  }, [cardNumbers, cardsPerPage]);

  function handleDownloadPng(cardNum: number) {
    const canvas = document.createElement('canvas');
    const size = 1000;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawCardToCanvas(ctx, cardNum, size, {
      studentName: showStudentNames ? studentByCard.get(cardNum) : undefined,
      showCutBorder: showCutLines,
      rotationDeg: 0,
    });
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `cardpulse-card-${String(cardNum).padStart(2, '0')}.png`;
    link.click();
  }

  function applyPreset(preset: 'class' | 'b1' | 'b2' | 'b3' | 'all') {
    if (preset === 'class' && activeClass && activeClass.students.length > 0) {
      const maxCard = Math.max(...activeClass.students.map((s) => s.cardNumber));
      setFromCard(1);
      setToCard(Math.min(TOTAL_CARDS, maxCard));
    } else if (preset === 'b1') {
      setFromCard(1);
      setToCard(20);
    } else if (preset === 'b2') {
      setFromCard(21);
      setToCard(40);
    } else if (preset === 'b3') {
      setFromCard(41);
      setToCard(TOTAL_CARDS);
    } else {
      setFromCard(1);
      setToCard(TOTAL_CARDS);
    }
  }

  function scrollToSheet(idx: number) {
    const el = document.getElementById(`card-sheet-${idx}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="space-y-6">
      {/* Control Toolbar (hidden on print) */}
      <div className="no-print glass-surface-strong rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight bg-gradient-to-r from-indigo-700 via-sky-700 to-teal-600 dark:from-indigo-300 dark:via-sky-300 dark:to-teal-300 bg-clip-text text-transparent">
              {t.cardGenTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
              {t.cardGenSubtitle(cardNumbers.length, pages.length)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-3d btn-3d-primary inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {t.printA4Cards}
          </button>
        </div>

        <div className="pt-4 border-t border-white/70 dark:border-white/12 grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
          {/* Card Range */}
          <div className="md:col-span-5 space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t.cardRangeLabel}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={TOTAL_CARDS}
                  value={fromCard}
                  onChange={(e) => {
                    const val = Math.max(1, Math.min(TOTAL_CARDS, Number(e.target.value) || 1));
                    setFromCard(val);
                    if (val > toCard) setToCard(val);
                  }}
                  aria-label="From card number"
                  className="glass-input w-20 min-h-[42px] px-3 text-sm font-mono tabular-nums rounded-xl focus:outline-none"
                />
                <span className="text-sm text-slate-500 dark:text-slate-400">{t.to}</span>
                <input
                  type="number"
                  min={fromCard}
                  max={TOTAL_CARDS}
                  value={toCard}
                  onChange={(e) => {
                    const val = Math.max(fromCard, Math.min(TOTAL_CARDS, Number(e.target.value) || fromCard));
                    setToCard(val);
                  }}
                  aria-label="To card number"
                  className="glass-input w-20 min-h-[42px] px-3 text-sm font-mono tabular-nums rounded-xl focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-white/55 dark:bg-slate-800/60 border border-white/80 dark:border-white/12 rounded-xl shadow-inner">
                {activeClass && activeClass.students.length > 0 && (
                  <button
                    type="button"
                    onClick={() => applyPreset('class')}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      fromCard === 1 &&
                      toCard === Math.min(TOTAL_CARDS, Math.max(...activeClass.students.map((s) => s.cardNumber)))
                        ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/10'
                    }`}
                  >
                    {t.presetActiveClass}
                  </button>
                )}
                {(
                  [
                    { key: 'b1', label: '1–20', f: 1, to: 20 },
                    { key: 'b2', label: '21–40', f: 21, to: 40 },
                    { key: 'b3', label: '41–60', f: 41, to: TOTAL_CARDS },
                    { key: 'all', label: t.presetAll60, f: 1, to: TOTAL_CARDS },
                  ] as const
                ).map((p) => {
                  const isActive = fromCard === p.f && toCard === p.to;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => applyPreset(p.key)}
                      className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/10'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Layout per page */}
          <div className="md:col-span-3 space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t.a4LayoutLabel}
            </label>
            <div className="flex items-center gap-1 p-1 bg-white/55 dark:bg-slate-800/60 border border-white/80 dark:border-white/12 rounded-xl shadow-inner">
              <button
                type="button"
                onClick={() => setCardsPerPage(2)}
                className={`flex-1 min-h-[34px] px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  cardsPerPage === 2
                    ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100 hover:bg-white/60 dark:hover:bg-white/10'
                }`}
              >
                {t.twoPerPage}
              </button>
              <button
                type="button"
                onClick={() => setCardsPerPage(4)}
                className={`flex-1 min-h-[34px] px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  cardsPerPage === 4
                    ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100 hover:bg-white/60 dark:hover:bg-white/10'
                }`}
              >
                {t.fourPerPage}
              </button>
            </div>
          </div>

          {/* Display options */}
          <div className="md:col-span-4 flex flex-wrap items-center gap-x-5 gap-y-2 pb-2">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showStudentNames}
                onChange={(e) => setShowStudentNames(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              {t.showStudentNames}
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showCutLines}
                onChange={(e) => setShowCutLines(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              {t.cutGuides}
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {t.printingTip}
          </p>
          {pages.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 shrink-0 max-w-full">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap mr-0.5">
                {t.jumpToSheetLabel}
              </span>
              {pages.map((_, idx) => (
                <button
                  key={`jump-${idx}`}
                  type="button"
                  onClick={() => scrollToSheet(idx)}
                  className="min-w-[30px] h-7 px-2 text-xs font-mono font-bold tabular-nums rounded-lg bg-white/75 dark:bg-slate-800/60 hover:bg-indigo-600 hover:text-white text-indigo-700 border border-white/90 dark:border-white/12 shadow-xs transition-colors cursor-pointer shrink-0"
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* A4 Sheet Preview & Print Output */}
      <div className="space-y-8 print:space-y-0">
        {pages.map((sheetCards, sheetIdx) => (
          <section
            id={`card-sheet-${sheetIdx}`}
            key={`sheet-${sheetIdx}`}
            className="print-sheet scroll-mt-24 mx-auto bg-white border border-white/90 shadow-xl shadow-indigo-900/10 rounded-2xl print:rounded-none p-5 sm:p-8 w-full max-w-[794px]"
          >
            {/* Subtle page header visible only in screen preview */}
            <div className="no-print flex items-center justify-between mb-4 pb-3 border-b border-slate-100 text-xs text-slate-500 dark:text-slate-400">
              <span className="tabular-nums">
                {t.sheetHeader(sheetIdx + 1, pages.length)}
              </span>
              <span className="font-mono tabular-nums">
                #{String(sheetCards[0]).padStart(2, '0')}–#{String(sheetCards[sheetCards.length - 1]).padStart(2, '0')}
              </span>
            </div>

            <div
              className={
                cardsPerPage === 2
                  ? 'grid grid-cols-1 gap-6 print:gap-8 h-full content-center justify-items-center'
                  : 'grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-6 print:gap-6 h-full content-center'
              }
            >
              {sheetCards.map((cardNum) => {
                const studentName = showStudentNames ? studentByCard.get(cardNum) : undefined;
                return (
                  <button
                    key={cardNum}
                    type="button"
                    onClick={() => {
                      setInspectedCard(cardNum);
                      setInspectAnswer('A');
                    }}
                    className={`card-preview-tile group relative block text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl print:rounded-none cursor-pointer print:pointer-events-none ${
                      cardsPerPage === 2 ? 'w-full max-w-[440px] print:max-w-[128mm]' : 'w-full'
                    }`}
                  >
                    <MarkerCardSvg
                      cardNumber={cardNum}
                      studentName={studentName}
                      showCutBorder={showCutLines}
                    />
                    <span className="no-print mt-1.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 group-hover:text-sky-700 transition-colors">
                      <span className="font-mono tabular-nums">
                        {t.card} #{String(cardNum).padStart(2, '0')}
                        {studentName ? ` · ${studentName}` : ''}
                      </span>
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity font-medium">
                        {t.inspect}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Card Orientation Inspector Modal */}
      {inspectedCard !== null && (
        <div
          className="no-print fixed inset-0 z-50 bg-indigo-950/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setInspectedCard(null)}
        >
          <div
            className="glass-surface-strong rounded-3xl max-w-md w-full p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  {t.card} #{String(inspectedCard).padStart(2, '0')}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {studentByCard.get(inspectedCard) ?? t.unassignedCard}
                  <span className="mx-1.5 text-slate-400" aria-hidden="true">·</span>
                  {t.answerPointingUp} <strong className="text-indigo-700 font-mono">{inspectAnswer}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedCard(null)}
                aria-label={t.done}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-white/70 dark:hover:bg-white/10 hover:text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-w-[300px] mx-auto p-3 bg-white border border-white/90 shadow-md rounded-2xl">
              <div className="text-center text-[11px] font-semibold text-indigo-700 mb-2 flex items-center justify-center gap-1">
                <span>{t.topEdgeFacing(inspectAnswer)}</span>
              </div>
              <MarkerCardSvg
                cardNumber={inspectedCard}
                studentName={showStudentNames ? studentByCard.get(inspectedCard) : undefined}
                showCutBorder={true}
                rotationDeg={ROTATION_BY_ANSWER[inspectAnswer]}
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <RotateCw className="w-3.5 h-3.5 text-indigo-600" />
                {t.previewHoldUp}
              </div>
              <div className="grid grid-cols-4 gap-2 p-1 bg-white/55 dark:bg-slate-800/60 border border-white/80 dark:border-white/12 rounded-xl shadow-inner">
                {(['A', 'B', 'C', 'D'] as AnswerOption[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setInspectAnswer(opt)}
                    className={`min-h-[42px] rounded-lg text-sm font-bold font-mono transition-all cursor-pointer ${
                      inspectAnswer === opt
                        ? 'btn-3d btn-3d-primary'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleDownloadPng(inspectedCard)}
                className="btn-3d btn-3d-primary flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 text-sm font-semibold rounded-xl cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {t.downloadPng}
              </button>
              <button
                type="button"
                onClick={() => setInspectedCard(null)}
                className="btn-3d btn-3d-glass min-h-[44px] px-4 text-sm font-semibold rounded-xl cursor-pointer"
              >
                {t.done}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
