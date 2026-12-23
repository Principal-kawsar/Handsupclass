import { useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import type { AnswerOption } from '../types';
import { useLanguage } from '../lib/i18n';

export interface GeneratedQuizPayload {
  title: string;
  description: string;
  topic?: string;
  classTag?: string;
  questions: Array<{
    prompt: string;
    options: Record<AnswerOption, string>;
    correctAnswer: AnswerOption;
    topic?: string;
  }>;
}

interface AiQuizGeneratorModalProps {
  hasActiveQuiz: boolean;
  classNames?: string[];
  defaultClassTag?: string;
  onClose: () => void;
  onGenerated: (payload: GeneratedQuizPayload, target: 'new' | 'append') => void;
}

export function AiQuizGeneratorModal({
  hasActiveQuiz,
  classNames = [],
  defaultClassTag = '',
  onClose,
  onGenerated,
}: AiQuizGeneratorModalProps) {
  const { lang, t } = useLanguage();
  const [topic, setTopic] = useState('');
  const [gradeLevel, setGradeLevel] = useState(defaultClassTag);
  const [count, setCount] = useState<number>(5);
  const [language, setLanguage] = useState<'en' | 'bn'>(lang);
  const [target, setTarget] = useState<'new' | 'append'>('new');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = topic.trim();
    if (!trimmed) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: trimmed,
          gradeLevel: gradeLevel.trim() || undefined,
          count,
          language,
        }),
      });
      const data = (await response.json()) as GeneratedQuizPayload & { error?: string };
      if (!response.ok) {
        setErrorMsg(data.error || t.aiErrorGeneric);
        return;
      }
      onGenerated(
        {
          ...data,
          classTag: gradeLevel.trim() || undefined,
        },
        target
      );
      onClose();
    } catch {
      setErrorMsg(t.aiErrorNetwork);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-indigo-950/45 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !loading && onClose()}
    >
      <div
        className="glass-surface-strong rounded-3xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t.aiModalTitle}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="icon-orb-3d w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                {t.aiModalTitle}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {t.aiModalSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label={t.cancel}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-white/70 dark:hover:bg-white/10 hover:text-slate-900 dark:text-slate-100 disabled:opacity-40 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="ai-topic" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.aiTopicLabel}
            </label>
            <textarea
              id="ai-topic"
              required
              rows={4}
              placeholder={t.aiTopicPlaceholder}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={loading}
              className="glass-input w-full p-3 text-sm text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ai-language" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.aiLanguageLabel}
              </label>
              <select
                id="ai-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value === 'bn' ? 'bn' : 'en')}
                disabled={loading}
                className="glass-input w-full min-h-[42px] px-3 text-sm text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none"
              >
                <option value="bn">বাংলা (Bengali)</option>
                <option value="en">English</option>
              </select>
            </div>

            <div>
              <label htmlFor="ai-count" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.aiCountLabel}
              </label>
              <select
                id="ai-count"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                disabled={loading}
                className="glass-input w-full min-h-[42px] px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none"
              >
                <option value={3}>{t.aiCountOption(3)}</option>
                <option value={5}>{t.aiCountOption(5)}</option>
                <option value={8}>{t.aiCountOption(8)}</option>
                <option value={10}>{t.aiCountOption(10)}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ai-grade" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.classTagLabel} / {t.aiGradeLabel}
              </label>
              <input
                id="ai-grade"
                type="text"
                list="handsupclass-ai-classes-list"
                placeholder={t.classTagPlaceholder}
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                disabled={loading}
                className="glass-input w-full min-h-[42px] px-3 text-sm text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none"
              />
              <datalist id="handsupclass-ai-classes-list">
                {classNames.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.aiTargetLabel}
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-white/55 dark:bg-slate-800/60 border border-white/80 dark:border-white/12 rounded-xl shadow-inner">
                <button
                  type="button"
                  onClick={() => setTarget('new')}
                  disabled={loading}
                  className={`min-h-[34px] text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    target === 'new'
                      ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100 hover:bg-white/60 dark:hover:bg-white/10'
                  }`}
                >
                  {t.aiTargetNew}
                </button>
                <button
                  type="button"
                  onClick={() => setTarget('append')}
                  disabled={loading || !hasActiveQuiz}
                  className={`min-h-[34px] text-xs font-semibold rounded-lg transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    target === 'append'
                      ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100 hover:bg-white/60 dark:hover:bg-white/10'
                  }`}
                >
                  {t.aiTargetAppend}
                </button>
              </div>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-red-700 bg-red-50/90 border border-red-200 px-3 py-2 rounded-xl">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="btn-3d btn-3d-glass min-h-[42px] px-4 text-sm font-semibold rounded-xl cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={loading || !topic.trim()}
              className="btn-3d btn-3d-primary inline-flex items-center justify-center gap-2 min-h-[42px] px-5 disabled:opacity-50 text-sm font-semibold rounded-xl cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t.aiGenerating}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {t.aiGenerateBtn}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
