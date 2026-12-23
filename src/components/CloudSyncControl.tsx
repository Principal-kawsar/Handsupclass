import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Loader2,
  LogOut,
  UploadCloud,
} from 'lucide-react';
import { useLanguage } from '../lib/i18n';

export type SyncStatus = 'offline' | 'syncing' | 'synced' | 'error';

export function GoogleMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

interface CloudSyncControlProps {
  user: User | null;
  authReady: boolean;
  syncStatus: SyncStatus;
  cloudIsEmpty: boolean;
  hasLocalData: boolean;
  followSession: boolean;
  onToggleFollowSession: (next: boolean) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUploadLocal: () => Promise<{ classes: number; quizzes: number; responses: number } | null>;
}

export function CloudSyncControl({
  user,
  authReady,
  syncStatus,
  cloudIsEmpty,
  hasLocalData,
  followSession,
  onToggleFollowSession,
  onSignIn,
  onSignOut,
  onUploadLocal,
}: CloudSyncControlProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<'signin' | 'upload' | 'signout' | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  async function handleSignIn() {
    setBusy('signin');
    setNotice(null);
    try {
      await onSignIn();
      setOpen(false);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setNotice({ kind: 'err', text: t.cloudPopupClosed });
      } else {
        setNotice({ kind: 'err', text: t.cloudAuthError });
      }
      setOpen(true);
    } finally {
      setBusy(null);
    }
  }

  async function handleUpload() {
    setBusy('upload');
    setNotice(null);
    try {
      const res = await onUploadLocal();
      if (res) {
        setNotice({
          kind: 'ok',
          text: t.cloudUploadDone(res.classes, res.quizzes, res.responses),
        });
      }
    } catch {
      setNotice({ kind: 'err', text: t.cloudErrorShort });
    } finally {
      setBusy(null);
    }
  }

  async function handleSignOut() {
    setBusy('signout');
    setNotice(null);
    try {
      await onSignOut();
      setOpen(false);
    } finally {
      setBusy(null);
    }
  }

  const buttonLabel = !user
    ? t.cloudSyncBtn
    : syncStatus === 'syncing'
      ? t.cloudSyncingShort
      : syncStatus === 'error'
        ? t.cloudErrorShort
        : t.cloudSyncedShort;

  return (
    <div ref={containerRef} className="relative shrink-0">
      {!user ? (
        <button
          type="button"
          disabled={!authReady || busy === 'signin'}
          onClick={handleSignIn}
          aria-label={t.cloudSignInGoogle}
          title={t.cloudSignInGoogle}
          className="btn-3d btn-3d-glass min-h-[38px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:text-indigo-700 dark:hover:text-sky-300 rounded-xl whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
        >
          {!authReady || busy === 'signin' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600 dark:text-sky-300" />
          ) : (
            <GoogleMark className="w-4 h-4 shrink-0" />
          )}
          <span className="hidden sm:inline">
            {busy === 'signin' ? t.cloudSigningIn : t.gmailSignInShort}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            setNotice(null);
          }}
          aria-expanded={open}
          aria-label={t.cloudPanelTitle}
          className={`btn-3d min-h-[38px] px-2 sm:px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-xl border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            syncStatus === 'error'
              ? 'text-rose-700 dark:text-rose-300 bg-rose-50/90 dark:bg-rose-950/70 border-rose-200 dark:border-rose-500/40 hover:bg-rose-100'
              : 'text-emerald-800 dark:text-emerald-200 bg-emerald-50/90 dark:bg-emerald-950/70 border-emerald-300/80 dark:border-emerald-500/40 hover:bg-emerald-100 shadow-sm'
          }`}
        >
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName ?? 'Teacher'}
              referrerPolicy="no-referrer"
              className="w-5 h-5 rounded-full object-cover border border-white shadow-sm shrink-0"
            />
          ) : syncStatus === 'syncing' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-700" />
          ) : syncStatus === 'error' ? (
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
          ) : (
            <Cloud className="w-3.5 h-3.5 text-emerald-700" />
          )}
          <span className="hidden sm:inline">{buttonLabel}</span>
        </button>
      )}

      {open && (
        <div className="glass-surface-strong absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl p-4 z-50">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-900/8 dark:border-white/10">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              {t.cloudPanelTitle}
            </h2>
            {user && (
              <span
                className={`text-[11px] font-semibold ${
                  syncStatus === 'error'
                    ? 'text-rose-600 dark:text-rose-400'
                    : syncStatus === 'syncing'
                      ? 'text-sky-700 dark:text-sky-300'
                      : 'text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {buttonLabel}
              </span>
            )}
          </div>

          {!user ? (
            <div className="pt-3 space-y-3">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {t.cloudSignedOutDesc}
              </p>
              <button
                type="button"
                disabled={busy === 'signin'}
                onClick={handleSignIn}
                className="btn-3d btn-3d-glass w-full min-h-[42px] inline-flex items-center justify-center gap-2 disabled:opacity-60 text-sm font-bold text-slate-900 dark:text-slate-100 rounded-xl cursor-pointer"
              >
                {busy === 'signin' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-sky-300" />
                ) : (
                  <GoogleMark className="w-4 h-4 shrink-0" />
                )}
                {busy === 'signin' ? t.cloudSigningIn : t.cloudSignInGoogle}
              </button>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.cloudLocalOnlyNote}</p>
            </div>
          ) : (
            <div className="pt-3 space-y-3">
              <div className="flex items-center gap-2.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName ?? 'Teacher'}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border-2 border-white dark:border-slate-700 shadow-sm shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-sky-500 text-white font-bold text-sm flex items-center justify-center shrink-0 icon-orb-3d">
                    {(user.displayName || user.email || 'T').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {user.displayName || 'Teacher'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {cloudIsEmpty ? t.cloudEmptyRemoteNote : t.cloudSignedInDesc}
              </p>

              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={followSession}
                  onChange={(e) => onToggleFollowSession(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500"
                />
                <span>{t.cloudFollowSessionLabel}</span>
              </label>

              {hasLocalData && (
                <button
                  type="button"
                  disabled={busy === 'upload'}
                  onClick={handleUpload}
                  className="btn-3d btn-3d-primary w-full min-h-[40px] inline-flex items-center justify-center gap-2 disabled:opacity-60 text-xs font-bold rounded-xl cursor-pointer"
                >
                  {busy === 'upload' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5" />
                  )}
                  {busy === 'upload' ? t.cloudUploadingBtn : t.cloudUploadLocalBtn}
                </button>
              )}

              <button
                type="button"
                disabled={busy === 'signout'}
                onClick={handleSignOut}
                className="btn-3d btn-3d-glass w-full min-h-[38px] inline-flex items-center justify-center gap-2 text-slate-700 dark:text-slate-100 text-xs font-semibold rounded-xl cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t.cloudSignOutBtn}
              </button>
            </div>
          )}

          {notice && (
            <div
              className={`mt-3 p-2.5 rounded-lg text-[11px] flex items-start gap-2 ${
                notice.kind === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-500/40'
                  : 'bg-rose-50 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-500/40'
              }`}
            >
              {notice.kind === 'ok' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              )}
              <span>{notice.text}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
