import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../lib/i18n';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { t } = useLanguage();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`btn-3d btn-3d-primary inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'min-h-[38px] px-3 text-xs' : 'min-h-[40px] px-3.5 text-xs'
        }`}
      >
        <Download className="w-3.5 h-3.5" />
        {t.installApp}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`btn-3d btn-3d-glass inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'min-h-[38px] px-3 text-xs' : 'min-h-[40px] px-3.5 text-xs'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 text-indigo-600" />
          {t.installIOS}
        </button>

        {showIOSGuide && (
          <div
            className="no-print fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/45 backdrop-blur-sm p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="glass-surface-strong w-full max-w-sm rounded-3xl p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  {t.iosGuideTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-white/70 dark:hover:bg-white/10 hover:text-slate-900 dark:text-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-slate-700 dark:text-slate-200 space-y-2 list-decimal pl-5 leading-relaxed">
                <li>
                  {t.iosStep1Pre}
                  <strong className="text-slate-900 dark:text-slate-100">{t.iosStep1Bold}</strong>
                  {t.iosStep1Post}
                </li>
                <li>
                  {t.iosStep2Pre}
                  <strong className="text-slate-900 dark:text-slate-100">{t.iosStep2Bold}</strong>
                  {t.iosStep2Post}
                </li>
                <li>
                  {t.iosStep3Pre}
                  <strong className="text-slate-900 dark:text-slate-100">{t.iosStep3Bold}</strong>
                  {t.iosStep3Post}
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-3d btn-3d-primary w-full min-h-[42px] rounded-xl text-sm font-semibold cursor-pointer"
              >
                {t.gotIt}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
