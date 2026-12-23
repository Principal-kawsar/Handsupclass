import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  FileText,
  Library,
  Plus,
  Presentation,
  ScanLine,
  Search,
  Shuffle,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { ANSWER_OPTIONS, type AnswerOption, type Question, type Quiz } from '../types';
import { uid } from '../lib/storage';
import { useLanguage } from '../lib/i18n';
import { AiQuizGeneratorModal, type GeneratedQuizPayload } from './AiQuizGeneratorModal';

interface QuizzesViewProps {
  quizzes: Quiz[];
  activeQuizId: string | null;
  hasQuizResponses: (quizId: string) => boolean;
  onSelectQuiz: (id: string) => void;
  onCreateQuiz: (title: string, description: string) => void;
  onCreateGeneratedQuiz: (payload: GeneratedQuizPayload) => void;
  onUpdateQuiz: (quiz: Quiz) => void;
  onDuplicateQuiz: (quiz: Quiz) => void;
  onDeleteQuiz: (id: string) => void;
  onStartScan: (questionIndex?: number) => void;
  onPresentQuiz: (questionIndex?: number) => void;
}

function fisherYatesShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleQuestionOptions(q: Question): Question {
  const entries = ANSWER_OPTIONS.map((opt) => ({
    text: q.options[opt],
    isCorrect: opt === q.correctAnswer,
  }));
  const shuffled = fisherYatesShuffle(entries);
  const nextOptions: Record<AnswerOption, string> = { A: '', B: '', C: '', D: '' };
  let nextCorrect: AnswerOption = 'A';
  ANSWER_OPTIONS.forEach((opt, i) => {
    nextOptions[opt] = shuffled[i].text;
    if (shuffled[i].isCorrect) nextCorrect = opt;
  });
  return {
    ...q,
    options: nextOptions,
    correctAnswer: nextCorrect,
  };
}

export function QuizzesView({
  quizzes,
  activeQuizId,
  hasQuizResponses,
  onSelectQuiz,
  onCreateQuiz,
  onCreateGeneratedQuiz,
  onUpdateQuiz,
  onDuplicateQuiz,
  onDeleteQuiz,
  onStartScan,
  onPresentQuiz,
}: QuizzesViewProps) {
  const { t } = useLanguage();
  const [viewMode, setViewMode] = useState<'builder' | 'bank'>('builder');
  const [showNewQuizForm, setShowNewQuizForm] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  // Search, filter & shuffle feedback state
  const [quizSearch, setQuizSearch] = useState('');
  const [bankSearch, setBankSearch] = useState('');
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('__ALL__');
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmShuffleOpts, setConfirmShuffleOpts] = useState(false);

  const activeQuiz = quizzes.find((q) => q.id === activeQuizId) ?? quizzes[0] ?? null;

  // Unique topics across all quizzes and questions for autocomplete & bank filters
  const allTopics = useMemo(() => {
    const set = new Set<string>();
    for (const quiz of quizzes) {
      if (quiz.topic?.trim()) set.add(quiz.topic.trim());
      for (const q of quiz.questions) {
        if (q.topic?.trim()) set.add(q.topic.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [quizzes]);

  // Filtered quizzes for sidebar
  const filteredQuizzes = useMemo(() => {
    const q = quizSearch.trim().toLowerCase();
    if (!q) return quizzes;
    return quizzes.filter((quiz) => {
      if (quiz.title.toLowerCase().includes(q)) return true;
      if (quiz.description?.toLowerCase().includes(q)) return true;
      if (quiz.topic?.toLowerCase().includes(q)) return true;
      return quiz.questions.some((item) => item.topic?.toLowerCase().includes(q));
    });
  }, [quizzes, quizSearch]);

  // Flattened Question Bank across all quizzes
  const bankItems = useMemo(() => {
    const items: Array<{ quiz: Quiz; question: Question; index: number; effectiveTopic: string }> = [];
    for (const quiz of quizzes) {
      quiz.questions.forEach((question, index) => {
        const effectiveTopic = (question.topic?.trim() || quiz.topic?.trim() || '');
        items.push({ quiz, question, index, effectiveTopic });
      });
    }
    return items;
  }, [quizzes]);

  const filteredBankItems = useMemo(() => {
    const term = bankSearch.trim().toLowerCase();
    return bankItems.filter((item) => {
      if (selectedTopicFilter === '__UNTAGGED__') {
        if (item.effectiveTopic) return false;
      } else if (selectedTopicFilter !== '__ALL__') {
        if (item.effectiveTopic !== selectedTopicFilter) return false;
      }
      if (!term) return true;
      if (item.question.prompt.toLowerCase().includes(term)) return true;
      if (item.effectiveTopic.toLowerCase().includes(term)) return true;
      if (item.quiz.title.toLowerCase().includes(term)) return true;
      return ANSWER_OPTIONS.some((opt) =>
        item.question.options[opt].toLowerCase().includes(term)
      );
    });
  }, [bankItems, bankSearch, selectedTopicFilter]);

  function flashNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((cur) => (cur === message ? null : cur));
    }, 3200);
  }

  function handleCreateQuiz(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onCreateQuiz(trimmed, newDesc.trim());
    setNewTitle('');
    setNewDesc('');
    setShowNewQuizForm(false);
    setViewMode('builder');
  }

  function handleAddQuestion() {
    if (!activeQuiz) return;
    const newQ: Question = {
      id: uid('q'),
      prompt: '',
      options: { A: '', B: '', C: '', D: '' },
      correctAnswer: 'A',
      topic: activeQuiz.topic || undefined,
    };
    onUpdateQuiz({
      ...activeQuiz,
      questions: [...activeQuiz.questions, newQ],
      updatedAt: new Date().toISOString(),
    });
  }

  function handleUpdateQuestion(qId: string, updater: (q: Question) => Question) {
    if (!activeQuiz) return;
    onUpdateQuiz({
      ...activeQuiz,
      questions: activeQuiz.questions.map((q) => (q.id === qId ? updater(q) : q)),
      updatedAt: new Date().toISOString(),
    });
  }

  function handleDeleteQuestion(qId: string) {
    if (!activeQuiz) return;
    onUpdateQuiz({
      ...activeQuiz,
      questions: activeQuiz.questions.filter((q) => q.id !== qId),
      updatedAt: new Date().toISOString(),
    });
  }

  function handleMoveQuestion(index: number, delta: -1 | 1) {
    if (!activeQuiz) return;
    const target = index + delta;
    if (target < 0 || target >= activeQuiz.questions.length) return;
    const copy = [...activeQuiz.questions];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onUpdateQuiz({
      ...activeQuiz,
      questions: copy,
      updatedAt: new Date().toISOString(),
    });
  }

  function handleShuffleOrder() {
    if (!activeQuiz || activeQuiz.questions.length < 2) return;
    onUpdateQuiz({
      ...activeQuiz,
      questions: fisherYatesShuffle(activeQuiz.questions),
      updatedAt: new Date().toISOString(),
    });
    flashNotice(t.shuffledOrderNotice);
  }

  function executeShuffleOptions() {
    if (!activeQuiz || activeQuiz.questions.length === 0) return;
    onUpdateQuiz({
      ...activeQuiz,
      questions: activeQuiz.questions.map(shuffleQuestionOptions),
      updatedAt: new Date().toISOString(),
    });
    setConfirmShuffleOpts(false);
    flashNotice(t.shuffledOptionsNotice);
  }

  function handleShuffleOptionsClick() {
    if (!activeQuiz || activeQuiz.questions.length === 0) return;
    if (hasQuizResponses(activeQuiz.id)) {
      setConfirmShuffleOpts(true);
    } else {
      executeShuffleOptions();
    }
  }

  function handleCloneBankQuestion(source: Question, effectiveTopic: string) {
    if (!activeQuiz) return;
    const clone: Question = {
      id: uid('q'),
      prompt: source.prompt,
      options: { ...source.options },
      correctAnswer: source.correctAnswer,
      topic: effectiveTopic || undefined,
    };
    onUpdateQuiz({
      ...activeQuiz,
      questions: [...activeQuiz.questions, clone],
      updatedAt: new Date().toISOString(),
    });
    flashNotice(t.bankAddedNotice);
  }

  const hasUntaggedInBank = bankItems.some((item) => !item.effectiveTopic);

  return (
    <div className="space-y-6">
      <datalist id="cardpulse-topics-list">
        {allTopics.map((topic) => (
          <option key={topic} value={topic} />
        ))}
      </datalist>

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-indigo-700 via-sky-700 to-teal-600 bg-clip-text text-transparent">
            {t.quizzesTitle}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {t.quizzesSubtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="glass-surface inline-flex items-center gap-1 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('builder')}
              className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                viewMode === 'builder'
                  ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white/60'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              {t.modeQuizBuilder}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('bank')}
              className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                viewMode === 'bank'
                  ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white/60'
              }`}
            >
              <Library className="w-3.5 h-3.5" />
              {t.modeQuestionBank}
              <span className="font-mono text-[11px] opacity-80 tabular-nums">
                ({bankItems.length})
              </span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowAiModal(true)}
            className="btn-3d btn-3d-amber inline-flex items-center justify-center gap-2 min-h-[44px] px-4 text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {t.generateWithAi}
          </button>
          <button
            type="button"
            onClick={() => setShowNewQuizForm((v) => !v)}
            className="btn-3d btn-3d-primary inline-flex items-center justify-center gap-2 min-h-[44px] px-4 text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.newQuiz}
          </button>
        </div>
      </div>

      {notice && (
        <div className="glass-surface border border-emerald-300/80 text-emerald-900 text-xs font-semibold px-4 py-2.5 rounded-2xl flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label={t.done}
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {showNewQuizForm && (
        <form
          onSubmit={handleCreateQuiz}
          className="glass-surface-strong rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.quizTitleLabel}</label>
            <input
              type="text"
              required
              placeholder={t.quizTitlePlaceholder}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="glass-input w-full min-h-[42px] px-3 text-sm rounded-xl focus:outline-none"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.notesOptionalLabel}</label>
            <input
              type="text"
              placeholder={t.notesPlaceholder}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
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
              onClick={() => setShowNewQuizForm(false)}
              className="btn-3d btn-3d-glass min-h-[42px] px-3 text-sm font-semibold rounded-xl cursor-pointer"
            >
              {t.cancel}
            </button>
          </div>
        </form>
      )}

      {/* Question Bank Library Mode */}
      {viewMode === 'bank' && (
        <section className="space-y-4">
          <div className="glass-surface-strong rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  placeholder={t.searchBankPlaceholder}
                  className="glass-input w-full min-h-[40px] pl-9 pr-3 text-sm rounded-xl focus:outline-none"
                />
              </div>
              <span className="text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
                {t.bankCountLabel(filteredBankItems.length, bankItems.length)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedTopicFilter('__ALL__')}
                className={`min-h-[32px] px-3 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                  selectedTopicFilter === '__ALL__'
                    ? 'btn-3d btn-3d-primary'
                    : 'btn-3d btn-3d-glass'
                }`}
              >
                {t.allTopicsFilter}
              </button>
              {allTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setSelectedTopicFilter(topic)}
                  className={`min-h-[32px] px-3 text-xs font-semibold rounded-xl transition-all cursor-pointer inline-flex items-center gap-1 ${
                    selectedTopicFilter === topic
                      ? 'btn-3d btn-3d-primary'
                      : 'btn-3d btn-3d-glass'
                  }`}
                >
                  <Tag className="w-3 h-3 opacity-75" />
                  {topic}
                </button>
              ))}
              {hasUntaggedInBank && (
                <button
                  type="button"
                  onClick={() => setSelectedTopicFilter('__UNTAGGED__')}
                  className={`min-h-[32px] px-3 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                    selectedTopicFilter === '__UNTAGGED__'
                      ? 'btn-3d btn-3d-primary'
                      : 'btn-3d btn-3d-glass text-slate-600'
                  }`}
                >
                  {t.untaggedFilter}
                </button>
              )}
            </div>
          </div>

          {filteredBankItems.length === 0 ? (
            <div className="glass-surface-strong rounded-3xl py-12 px-6 text-center space-y-2">
              <Library className="w-8 h-8 text-indigo-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">{t.bankEmptyTitle}</p>
              <p className="text-xs text-slate-500">{t.bankEmptySub}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredBankItems.map(({ quiz, question, index, effectiveTopic }) => (
                <article
                  key={`${quiz.id}_${question.id}`}
                  className="glass-card-3d rounded-3xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <span className="font-medium truncate max-w-[220px]">
                        {quiz.title} · Q{index + 1}
                      </span>
                      {effectiveTopic && (
                        <span className="inline-flex items-center gap-1 text-indigo-700 font-semibold">
                          <Tag className="w-3 h-3" />
                          {effectiveTopic}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-sm font-bold text-slate-900 leading-snug">
                      {question.prompt || t.untitledQuestion}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                      {ANSWER_OPTIONS.map((opt) => {
                        const isKey = question.correctAnswer === opt;
                        return (
                          <div
                            key={opt}
                            className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 ${
                              isKey
                                ? 'bg-emerald-50/90 border-emerald-300 text-emerald-900 font-semibold'
                                : 'bg-white/60 border-white/80 text-slate-700'
                            }`}
                          >
                            <span className="font-mono font-bold shrink-0">{opt}.</span>
                            <span className="truncate">{question.options[opt] || '—'}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/70">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectQuiz(quiz.id);
                        setViewMode('builder');
                      }}
                      className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer"
                    >
                      {t.bankEditSource}
                    </button>
                    <button
                      type="button"
                      disabled={!activeQuiz}
                      onClick={() => handleCloneBankQuestion(question, effectiveTopic)}
                      className="btn-3d btn-3d-primary inline-flex items-center gap-1.5 min-h-[36px] px-3 disabled:opacity-40 text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {t.bankAddToActive}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Quiz Builder Mode */}
      {viewMode === 'builder' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Quiz list sidebar */}
          <aside className="lg:col-span-4 glass-surface-strong rounded-3xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/70 space-y-2.5">
              <div className="text-xs font-semibold text-slate-600">
                {t.savedQuizzes(quizzes.length)}
              </div>
              {quizzes.length > 1 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-indigo-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={quizSearch}
                    onChange={(e) => setQuizSearch(e.target.value)}
                    placeholder={t.searchQuizzesPlaceholder}
                    className="glass-input w-full min-h-[36px] pl-8 pr-2.5 text-xs rounded-xl focus:outline-none"
                  />
                </div>
              )}
            </div>
            {filteredQuizzes.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                {quizzes.length === 0 ? t.noQuizzesYet : t.bankEmptyTitle}
              </div>
            ) : (
              <div className="divide-y divide-white/60">
                {filteredQuizzes.map((quiz) => {
                  const isSelected = quiz.id === activeQuiz?.id;
                  return (
                    <button
                      key={quiz.id}
                      type="button"
                      onClick={() => {
                        onSelectQuiz(quiz.id);
                        setConfirmShuffleOpts(false);
                      }}
                      className={`w-full text-left px-5 py-3.5 transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-r from-indigo-500/15 via-sky-500/12 to-transparent border-l-4 border-indigo-600'
                          : 'hover:bg-white/50 border-l-4 border-transparent'
                      }`}
                    >
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-semibold truncate ${
                            isSelected ? 'text-indigo-900' : 'text-slate-900'
                          }`}
                        >
                          {quiz.title}
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5 tabular-nums truncate">
                          {t.questionsCount(quiz.questions.length)}
                          {quiz.topic ? ` · ${quiz.topic}` : ''}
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

          {/* Active quiz builder */}
          <section className="lg:col-span-8 space-y-5">
            {!activeQuiz ? (
              <div className="glass-surface-strong rounded-3xl py-12 text-center space-y-2">
                <FileText className="w-8 h-8 text-indigo-300 mx-auto" />
                <p className="text-sm text-slate-600">{t.selectOrCreateQuiz}</p>
              </div>
            ) : (
              <>
                <div className="glass-surface-strong rounded-3xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <input
                        type="text"
                        value={activeQuiz.title}
                        onChange={(e) =>
                          onUpdateQuiz({
                            ...activeQuiz,
                            title: e.target.value,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        aria-label={t.quizTitleLabel}
                        className="w-full font-display text-xl font-bold text-slate-900 bg-transparent border border-transparent hover:border-white/80 focus:border-sky-500 focus:bg-white/80 rounded-lg px-2 py-0.5 -mx-2 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={activeQuiz.description ?? ''}
                        placeholder={t.optionalQuizNotesPlaceholder}
                        onChange={(e) =>
                          onUpdateQuiz({
                            ...activeQuiz,
                            description: e.target.value,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        aria-label={t.notesOptionalLabel}
                        className="w-full text-sm text-slate-600 bg-transparent border border-transparent hover:border-white/80 focus:border-sky-500 focus:bg-white/80 rounded-lg px-2 py-0.5 -mx-2 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPresentQuiz(0)}
                        disabled={activeQuiz.questions.length === 0}
                        className="btn-3d btn-3d-glass inline-flex items-center gap-2 min-h-[42px] px-3.5 disabled:opacity-40 text-sm font-semibold rounded-xl whitespace-nowrap cursor-pointer"
                      >
                        <Presentation className="w-4 h-4 text-indigo-600" />
                        {t.present}
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartScan(0)}
                        disabled={activeQuiz.questions.length === 0}
                        className="btn-3d btn-3d-primary inline-flex items-center gap-2 min-h-[42px] px-4 disabled:opacity-45 text-sm font-semibold rounded-xl whitespace-nowrap cursor-pointer"
                      >
                        <ScanLine className="w-4 h-4" />
                        {t.scanQuiz}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateQuiz(activeQuiz)}
                        title={t.duplicateQuiz}
                        aria-label={t.duplicateQuiz}
                        className="btn-3d btn-3d-glass min-h-[42px] min-w-[42px] flex items-center justify-center text-slate-600 rounded-xl cursor-pointer"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteQuiz(activeQuiz.id)}
                        title={t.deleteQuiz}
                        aria-label={t.deleteQuiz}
                        className="btn-3d btn-3d-glass min-h-[42px] min-w-[42px] flex items-center justify-center text-slate-500 hover:text-red-600 rounded-xl cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Topic tag & Shuffle toolbar */}
                  <div className="pt-3 border-t border-white/70 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Tag className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <input
                        type="text"
                        list="cardpulse-topics-list"
                        value={activeQuiz.topic ?? ''}
                        onChange={(e) =>
                          onUpdateQuiz({
                            ...activeQuiz,
                            topic: e.target.value,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        placeholder={t.topicTagPlaceholder}
                        aria-label={t.topicTagLabel}
                        className="glass-input min-h-[34px] w-48 px-2.5 text-xs rounded-lg focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleShuffleOrder}
                        disabled={activeQuiz.questions.length < 2}
                        className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-semibold disabled:opacity-40 rounded-xl whitespace-nowrap cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-indigo-600" />
                        {t.shuffleOrderBtn}
                      </button>
                      <button
                        type="button"
                        onClick={handleShuffleOptionsClick}
                        disabled={activeQuiz.questions.length === 0}
                        className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-semibold disabled:opacity-40 rounded-xl whitespace-nowrap cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-sky-600" />
                        {t.shuffleOptionsBtn}
                      </button>
                    </div>
                  </div>

                  {confirmShuffleOpts && (
                    <div className="p-3 bg-amber-50/90 border border-amber-300 rounded-2xl flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-amber-950 font-medium">
                        {t.confirmShuffleOptionsText}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={executeShuffleOptions}
                          className="btn-3d btn-3d-amber min-h-[32px] px-3 text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          {t.shuffleNowBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmShuffleOpts(false)}
                          className="min-h-[32px] px-2 text-xs font-semibold text-amber-900 hover:underline cursor-pointer"
                        >
                          {t.cancel}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Questions list */}
                <div className="space-y-4">
                  {activeQuiz.questions.map((question, idx) => (
                    <article
                      key={question.id}
                      className="glass-card-3d rounded-3xl p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-sm font-bold text-indigo-900 font-display tabular-nums">
                            {t.questionN(idx + 1)}
                          </span>
                          <div className="inline-flex items-center gap-1 border border-white/80 rounded-lg px-2 bg-white/60">
                            <Tag className="w-3 h-3 text-indigo-500 shrink-0" />
                            <input
                              type="text"
                              list="cardpulse-topics-list"
                              value={question.topic ?? ''}
                              placeholder={t.topicTagLabel}
                              onChange={(e) =>
                                handleUpdateQuestion(question.id, (q) => ({
                                  ...q,
                                  topic: e.target.value,
                                }))
                              }
                              aria-label={`${t.topicTagLabel} ${idx + 1}`}
                              className="w-32 min-h-[28px] text-[11px] text-slate-700 bg-transparent focus:outline-none"
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onStartScan(idx)}
                            className="min-h-[36px] px-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50/80 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {t.scanThis}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveQuestion(idx, -1)}
                            disabled={idx === 0}
                            aria-label={`Move question ${idx + 1} up`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-white/70 disabled:opacity-30 rounded-xl cursor-pointer"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveQuestion(idx, 1)}
                            disabled={idx === activeQuiz.questions.length - 1}
                            aria-label={`Move question ${idx + 1} down`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-white/70 disabled:opacity-30 rounded-xl cursor-pointer"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(question.id)}
                            aria-label={`Delete question ${idx + 1}`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50/80 rounded-xl cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        placeholder={t.questionPromptPlaceholder}
                        value={question.prompt}
                        onChange={(e) =>
                          handleUpdateQuestion(question.id, (q) => ({
                            ...q,
                            prompt: e.target.value,
                          }))
                        }
                        className="glass-input w-full p-3 text-sm text-slate-900 rounded-xl focus:outline-none resize-y"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {ANSWER_OPTIONS.map((opt: AnswerOption) => {
                          const isCorrect = question.correctAnswer === opt;
                          return (
                            <div
                              key={opt}
                              className={`flex items-center gap-2 p-1.5 rounded-2xl border transition-all ${
                                isCorrect
                                  ? 'border-emerald-400 bg-emerald-50/75 shadow-sm'
                                  : 'border-white/80 bg-white/60'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateQuestion(question.id, (q) => ({
                                    ...q,
                                    correctAnswer: opt,
                                  }))
                                }
                                title={isCorrect ? t.correct : opt}
                                aria-label={`${t.correct}: ${opt}`}
                                aria-pressed={isCorrect}
                                className={`min-h-[38px] min-w-[38px] rounded-xl font-mono font-bold text-sm flex items-center justify-center gap-0.5 transition-all shrink-0 cursor-pointer ${
                                  isCorrect
                                    ? 'btn-3d btn-3d-emerald'
                                    : 'bg-white/80 text-slate-700 hover:bg-white shadow-xs'
                                }`}
                              >
                                {isCorrect ? <Check className="w-4 h-4" /> : opt}
                              </button>
                              <input
                                type="text"
                                placeholder={t.optionPlaceholder(opt)}
                                value={question.options[opt]}
                                onChange={(e) =>
                                  handleUpdateQuestion(question.id, (q) => ({
                                    ...q,
                                    options: { ...q.options, [opt]: e.target.value },
                                  }))
                                }
                                className="flex-1 min-w-0 min-h-[38px] px-2 text-sm text-slate-900 bg-transparent focus:outline-none"
                              />
                              {isCorrect && (
                                <span className="text-[11px] font-bold text-emerald-700 pr-2 whitespace-nowrap shrink-0">
                                  {t.correctKeyBadge(opt)}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="glass-card-3d w-full min-h-[52px] border-dashed border-2 border-indigo-300/80 hover:border-indigo-500 hover:text-indigo-700 rounded-3xl text-sm font-bold text-slate-700 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {t.addQuestion}
                </button>
              </>
            )}
          </section>
        </div>
      )}

      {showAiModal && (
        <AiQuizGeneratorModal
          hasActiveQuiz={Boolean(activeQuiz)}
          onClose={() => setShowAiModal(false)}
          onGenerated={(payload, target) => {
            if (target === 'append' && activeQuiz) {
              const newQuestions: Question[] = payload.questions.map((q) => ({
                id: uid('q'),
                prompt: q.prompt,
                options: q.options,
                correctAnswer: q.correctAnswer,
                topic: q.topic || payload.topic || activeQuiz.topic || undefined,
              }));
              onUpdateQuiz({
                ...activeQuiz,
                questions: [...activeQuiz.questions, ...newQuestions],
                updatedAt: new Date().toISOString(),
              });
            } else {
              onCreateGeneratedQuiz(payload);
            }
            setViewMode('builder');
          }}
        />
      )}
    </div>
  );
}
