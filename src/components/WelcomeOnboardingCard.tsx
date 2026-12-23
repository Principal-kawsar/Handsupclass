import { ArrowRight, Printer, ScanLine, Sparkles, Users } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import type { ActiveTab } from '../types';
import { HandsupLogo } from './HandsupLogo';

interface WelcomeOnboardingCardProps {
  onNavigate: (tab: ActiveTab) => void;
  onLoadSample: () => void;
}

export function WelcomeOnboardingCard({
  onNavigate,
  onLoadSample,
}: WelcomeOnboardingCardProps) {
  const { t } = useLanguage();

  const steps: Array<{
    key: string;
    title: string;
    desc: string;
    cta: string;
    tab: ActiveTab;
    icon: typeof Users;
    orbGradient: string;
  }> = [
    {
      key: 'classes',
      title: t.welcomeStep1Title,
      desc: t.welcomeStep1Desc,
      cta: t.welcomeStep1Btn,
      tab: 'classes',
      icon: Users,
      orbGradient: 'from-indigo-500 to-violet-600',
    },
    {
      key: 'cards',
      title: t.welcomeStep2Title,
      desc: t.welcomeStep2Desc,
      cta: t.welcomeStep2Btn,
      tab: 'cards',
      icon: Printer,
      orbGradient: 'from-sky-500 to-cyan-600',
    },
    {
      key: 'scan',
      title: t.welcomeStep3Title,
      desc: t.welcomeStep3Desc,
      cta: t.welcomeStep3Btn,
      tab: 'scan',
      icon: ScanLine,
      orbGradient: 'from-emerald-500 to-teal-600',
    },
  ];

  return (
    <section className="no-print mb-6 glass-surface-strong rounded-3xl p-5 sm:p-7 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-900/8 dark:border-white/10">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="icon-orb-3d w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 via-sky-500 to-fuchsia-500 flex items-center justify-center text-white shrink-0">
            <HandsupLogo className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              {t.welcomeTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed max-w-2xl">
              {t.welcomeSubtitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLoadSample}
          className="btn-3d btn-3d-amber min-h-[40px] px-4 inline-flex items-center justify-center gap-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {t.welcomeLoadSample}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <button
              key={step.key}
              type="button"
              onClick={() => onNavigate(step.tab)}
              className="group glass-card-3d rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-3">
                <span
                  className={`icon-orb-3d w-10 h-10 rounded-xl bg-gradient-to-br ${step.orbGradient} text-white flex items-center justify-center`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {step.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-sky-300 group-hover:translate-x-0.5 transition-transform">
                {step.cta}
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
