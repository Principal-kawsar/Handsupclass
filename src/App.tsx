import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  Languages,
  LayoutGrid,
  Moon,
  Loader2,
  ScanLine,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from './lib/i18n';
import type {
  ActiveTab,
  AnswerOption,
  AppState,
  ClassRoster,
  Quiz,
} from './types';
import {
  clearLocalState,
  getLastSyncedUid,
  loadState,
  resetToSampleData,
  saveState,
  setLastSyncedUid,
  uid,
} from './lib/storage';
import { auth } from './lib/firebase';
import {
  deleteClassCloud,
  deleteQuizCloud,
  deleteResponseCloud,
  deleteResponsesListCloud,
  makeResponseDocId,
  pushLocalStateToCloud,
  sanitizeId,
  saveClassCloud,
  saveQuizCloud,
  saveResponseCloud,
  saveSessionCloud,
  signInWithGoogle,
  signOutCloud,
  subscribeToCloudSync,
  type CloudKnownIds,
} from './lib/cloudSync';
import { QuizzesView } from './components/QuizzesView';
import type { GeneratedQuizPayload } from './components/AiQuizGeneratorModal';
import { ClassesView } from './components/ClassesView';
import { CardGeneratorView } from './components/CardGeneratorView';
import { LiveScannerView } from './components/LiveScannerView';
import { ReportsView } from './components/ReportsView';
import { PresentModeView } from './components/PresentModeView';
import { OfflineBanner } from './components/OfflineBanner';
import { PWAInstallButton } from './components/PWAInstallButton';
import { CloudSyncControl, GoogleMark, type SyncStatus } from './components/CloudSyncControl';
import { HandsupLogo } from './components/HandsupLogo';
import { WelcomeOnboardingCard } from './components/WelcomeOnboardingCard';
import { computeClassGamification } from './lib/gamification';
import { ClassroomToolsModal } from './components/ClassroomToolsModal';

const FOLLOW_SESSION_KEY = 'cardpulse_follow_session_v1';
const THEME_KEY = 'handsupclass_theme_v1';

export default function App() {
  const { t, toggleLang } = useLanguage();
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('quizzes');
  const [isPresenting, setIsPresenting] = useState(false);
  const [showTools, setShowTools] = useState(false);

  // Firebase Cloud Sync state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('offline');
  const [cloudIsEmpty, setCloudIsEmpty] = useState(false);
  const [followSession, setFollowSession] = useState<boolean>(() => {
    try {
      const raw = window.localStorage.getItem(FOLLOW_SESSION_KEY);
      return raw === null ? true : raw === '1';
    } catch {
      return true;
    }
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#0f172a' : '#4f46e5');
    }
    try {
      window.localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);
  const [gmailBannerDismissed, setGmailBannerDismissed] = useState(false);
  const [gmailSigningIn, setGmailSigningIn] = useState(false);
  const [gmailBannerError, setGmailBannerError] = useState<string | null>(null);

  async function handleQuickGmailSignIn() {
    setGmailSigningIn(true);
    setGmailBannerError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setGmailBannerError(t.cloudPopupClosed);
      } else {
        setGmailBannerError(t.cloudAuthError);
      }
    } finally {
      setGmailSigningIn(false);
    }
  }

  const knownIdsRef = useRef<CloudKnownIds>({
    sessionExists: false,
    classes: new Set(),
    quizzes: new Set(),
    responses: new Set(),
  });
  const hadRemoteRef = useRef({ classes: false, quizzes: false, responses: false });
  const followSessionRef = useRef(followSession);
  const stateRef = useRef(state);
  const classTimersRef = useRef<Map<string, number>>(new Map());
  const quizTimersRef = useRef<Map<string, number>>(new Map());
  const sessionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    followSessionRef.current = followSession;
    try {
      window.localStorage.setItem(FOLLOW_SESSION_KEY, followSession ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, [followSession]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  function clearPendingSyncTimers() {
    classTimersRef.current.forEach((id) => window.clearTimeout(id));
    classTimersRef.current.clear();
    quizTimersRef.current.forEach((id) => window.clearTimeout(id));
    quizTimersRef.current.clear();
    if (sessionTimerRef.current !== null) {
      window.clearTimeout(sessionTimerRef.current);
      sessionTimerRef.current = null;
    }
  }

  function resetSyncCaches() {
    knownIdsRef.current = {
      sessionExists: false,
      classes: new Set(),
      quizzes: new Set(),
      responses: new Set(),
    };
    hadRemoteRef.current = { classes: false, quizzes: false, responses: false };
  }

  // Listen to Firebase Auth state — isolate local data per account
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setAuthReady(true);

      if (!nextUser) {
        clearPendingSyncTimers();
        resetSyncCaches();
        setSyncStatus('offline');
        setCloudIsEmpty(false);
        const hadSignedInUser = getLastSyncedUid() !== null;
        setUser(null);
        if (hadSignedInUser) {
          setLastSyncedUid(null);
          setState(clearLocalState());
          setIsPresenting(false);
          setActiveTab('quizzes');
        }
        return;
      }

      const prevUid = getLastSyncedUid();
      if (prevUid !== nextUser.uid) {
        // Fresh login or switched account on a shared browser: wipe cached local data
        clearPendingSyncTimers();
        resetSyncCaches();
        setState(clearLocalState());
        setIsPresenting(false);
        setActiveTab('quizzes');
        setLastSyncedUid(nextUser.uid);
      }

      setUser(nextUser);
    });
    return unsub;
  }, []);

  // Real-time Firestore subscriptions (never writes inside onSnapshot)
  useEffect(() => {
    if (!authReady || !user) return;

    const uidNow = user.uid;
    setSyncStatus('syncing');
    const loaded = { session: false, classes: false, quizzes: false, responses: false };
    let emptyFlags = { classes: true, quizzes: true };

    const updateReadyStatus = () => {
      if (loaded.session && loaded.classes && loaded.quizzes && loaded.responses) {
        setSyncStatus('synced');
        setCloudIsEmpty(emptyFlags.classes && emptyFlags.quizzes);
      }
    };

    const unsub = subscribeToCloudSync(uidNow, knownIdsRef.current, {
      onSession: (session) => {
        loaded.session = true;
        if (session && followSessionRef.current) {
          setState((prev) => {
            const nextClassId =
              session.activeClassId && prev.classes.some((c) => c.id === session.activeClassId)
                ? session.activeClassId
                : prev.activeClassId;
            const nextQuizId =
              session.activeQuizId && prev.quizzes.some((q) => q.id === session.activeQuizId)
                ? session.activeQuizId
                : prev.activeQuizId;
            if (
              nextClassId === prev.activeClassId &&
              nextQuizId === prev.activeQuizId &&
              session.activeQuestionIndex === prev.activeQuestionIndex
            ) {
              return prev;
            }
            return {
              ...prev,
              activeClassId: nextClassId,
              activeQuizId: nextQuizId,
              activeQuestionIndex: session.activeQuestionIndex,
            };
          });
        }
        updateReadyStatus();
      },
      onClasses: (remoteClasses) => {
        loaded.classes = true;
        emptyFlags.classes = remoteClasses.length === 0;
        if (remoteClasses.length > 0) {
          hadRemoteRef.current.classes = true;
        }
        setState((prev) => ({
          ...prev,
          classes: remoteClasses,
          activeClassId:
            prev.activeClassId && remoteClasses.some((c) => c.id === prev.activeClassId)
              ? prev.activeClassId
              : remoteClasses[0]?.id ?? null,
        }));
        updateReadyStatus();
      },
      onQuizzes: (remoteQuizzes) => {
        loaded.quizzes = true;
        emptyFlags.quizzes = remoteQuizzes.length === 0;
        if (remoteQuizzes.length > 0) {
          hadRemoteRef.current.quizzes = true;
        }
        setState((prev) => ({
          ...prev,
          quizzes: remoteQuizzes,
          activeQuizId:
            prev.activeQuizId && remoteQuizzes.some((q) => q.id === prev.activeQuizId)
              ? prev.activeQuizId
              : remoteQuizzes[0]?.id ?? null,
        }));
        updateReadyStatus();
      },
      onResponses: (remoteResponses, docIds) => {
        loaded.responses = true;
        if (docIds.size > 0) {
          hadRemoteRef.current.responses = true;
        }
        setState((prev) => ({
          ...prev,
          responses: remoteResponses,
        }));
        updateReadyStatus();
      },
      onError: () => {
        setSyncStatus('error');
      },
    });

    return () => {
      unsub();
      clearPendingSyncTimers();
    };
  }, [authReady, user]);

  async function handleSignOut() {
    clearPendingSyncTimers();
    await signOutCloud();
    resetSyncCaches();
    setLastSyncedUid(null);
    setState(clearLocalState());
    setIsPresenting(false);
    setActiveTab('quizzes');
  }

  function scheduleSessionSync(next: {
    activeClassId: string | null;
    activeQuizId: string | null;
    activeQuestionIndex: number;
  }) {
    if (!user || !followSessionRef.current) return;
    if (sessionTimerRef.current !== null) {
      window.clearTimeout(sessionTimerRef.current);
    }
    const uidNow = user.uid;
    sessionTimerRef.current = window.setTimeout(() => {
      sessionTimerRef.current = null;
      void saveSessionCloud(uidNow, next, knownIdsRef.current);
    }, 180);
  }

  function scheduleClassSync(updated: ClassRoster) {
    if (!user) return;
    const prevTimer = classTimersRef.current.get(updated.id);
    if (prevTimer !== undefined) window.clearTimeout(prevTimer);
    const uidNow = user.uid;
    const timer = window.setTimeout(() => {
      classTimersRef.current.delete(updated.id);
      void saveClassCloud(uidNow, updated, knownIdsRef.current);
    }, 700);
    classTimersRef.current.set(updated.id, timer);
  }

  function scheduleQuizSync(updated: Quiz) {
    if (!user) return;
    const prevTimer = quizTimersRef.current.get(updated.id);
    if (prevTimer !== undefined) window.clearTimeout(prevTimer);
    const uidNow = user.uid;
    const timer = window.setTimeout(() => {
      quizTimersRef.current.delete(updated.id);
      void saveQuizCloud(uidNow, updated, knownIdsRef.current);
    }, 700);
    quizTimersRef.current.set(updated.id, timer);
  }

  async function handleUploadLocalToCloud() {
    if (!user) return null;
    setSyncStatus('syncing');
    const summary = await pushLocalStateToCloud(user.uid, stateRef.current, knownIdsRef.current);
    hadRemoteRef.current.classes = hadRemoteRef.current.classes || summary.classes > 0;
    hadRemoteRef.current.quizzes = hadRemoteRef.current.quizzes || summary.quizzes > 0;
    hadRemoteRef.current.responses = hadRemoteRef.current.responses || summary.responses > 0;
    setCloudIsEmpty(summary.classes === 0 && summary.quizzes === 0);
    setSyncStatus('synced');
    return summary;
  }

  // Persist every change cleanly to localStorage and sync across tabs (for dual-screen projector)
  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'cardpulse_state_v1' && e.newValue) {
        setState(loadState());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const activeClass =
    state.classes.find((c) => c.id === state.activeClassId) ?? state.classes[0] ?? null;
  const activeQuiz =
    state.quizzes.find((q) => q.id === state.activeQuizId) ?? state.quizzes[0] ?? null;
  const clampedQIndex =
    activeQuiz && activeQuiz.questions.length > 0
      ? Math.min(state.activeQuestionIndex, activeQuiz.questions.length - 1)
      : 0;
  const currentQuestion =
    activeQuiz && activeQuiz.questions.length > 0
      ? activeQuiz.questions[clampedQIndex]
      : null;

  const quizResponses =
    activeQuiz && activeClass
      ? state.responses[activeQuiz.id]?.[activeClass.id] ?? {}
      : {};
  const questionResponses =
    currentQuestion ? quizResponses[currentQuestion.id] ?? {} : {};

  // Class handlers
  function handleCreateClass(name: string, subject: string) {
    const now = new Date().toISOString();
    const newClass: ClassRoster = {
      id: uid('class'),
      name,
      subject: subject || undefined,
      students: [],
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      classes: [...prev.classes, newClass],
      activeClassId: newClass.id,
    }));
    if (user) {
      hadRemoteRef.current.classes = true;
      setCloudIsEmpty(false);
      void saveClassCloud(user.uid, newClass, knownIdsRef.current);
      scheduleSessionSync({
        activeClassId: newClass.id,
        activeQuizId: stateRef.current.activeQuizId,
        activeQuestionIndex: stateRef.current.activeQuestionIndex,
      });
    }
  }

  function handleUpdateClass(updated: ClassRoster) {
    setState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === updated.id ? updated : c)),
    }));
    scheduleClassSync(updated);
  }

  function handleDeleteClass(id: string) {
    const prevTimer = classTimersRef.current.get(id);
    if (prevTimer !== undefined) {
      window.clearTimeout(prevTimer);
      classTimersRef.current.delete(id);
    }
    setState((prev) => {
      const nextClasses = prev.classes.filter((c) => c.id !== id);
      const nextActive =
        prev.activeClassId === id ? nextClasses[0]?.id ?? null : prev.activeClassId;
      return {
        ...prev,
        classes: nextClasses,
        activeClassId: nextActive,
      };
    });
    if (user) {
      void deleteClassCloud(user.uid, id, knownIdsRef.current);
    }
  }

  // Quiz handlers
  function handleCreateQuiz(title: string, description: string, classTag?: string) {
    const now = new Date().toISOString();
    const newQuiz: Quiz = {
      id: uid('quiz'),
      title,
      description: description || undefined,
      classTag: classTag?.trim() || undefined,
      questions: [
        {
          id: uid('q'),
          prompt: '',
          options: { A: '', B: '', C: '', D: '' },
          correctAnswer: 'A',
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      quizzes: [...prev.quizzes, newQuiz],
      activeQuizId: newQuiz.id,
      activeQuestionIndex: 0,
    }));
    if (user) {
      hadRemoteRef.current.quizzes = true;
      setCloudIsEmpty(false);
      void saveQuizCloud(user.uid, newQuiz, knownIdsRef.current);
      scheduleSessionSync({
        activeClassId: stateRef.current.activeClassId,
        activeQuizId: newQuiz.id,
        activeQuestionIndex: 0,
      });
    }
  }

  function handleCreateGeneratedQuiz(payload: GeneratedQuizPayload) {
    const now = new Date().toISOString();
    const newQuiz: Quiz = {
      id: uid('quiz'),
      title: payload.title,
      description: payload.description || undefined,
      topic: payload.topic || undefined,
      classTag: payload.classTag?.trim() || undefined,
      questions: payload.questions.map((q) => ({
        id: uid('q'),
        prompt: q.prompt,
        options: q.options,
        correctAnswer: q.correctAnswer,
        topic: q.topic || payload.topic || undefined,
      })),
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      quizzes: [...prev.quizzes, newQuiz],
      activeQuizId: newQuiz.id,
      activeQuestionIndex: 0,
    }));
    if (user) {
      hadRemoteRef.current.quizzes = true;
      setCloudIsEmpty(false);
      void saveQuizCloud(user.uid, newQuiz, knownIdsRef.current);
      scheduleSessionSync({
        activeClassId: stateRef.current.activeClassId,
        activeQuizId: newQuiz.id,
        activeQuestionIndex: 0,
      });
    }
  }

  function handleUpdateQuiz(updated: Quiz) {
    setState((prev) => ({
      ...prev,
      quizzes: prev.quizzes.map((q) => (q.id === updated.id ? updated : q)),
    }));
    scheduleQuizSync(updated);
  }

  function handleDuplicateQuiz(source: Quiz) {
    const now = new Date().toISOString();
    const copy: Quiz = {
      ...source,
      id: uid('quiz'),
      title: `${source.title} (Copy)`,
      questions: source.questions.map((q) => ({ ...q, id: uid('q') })),
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      quizzes: [...prev.quizzes, copy],
      activeQuizId: copy.id,
      activeQuestionIndex: 0,
    }));
    if (user) {
      hadRemoteRef.current.quizzes = true;
      setCloudIsEmpty(false);
      void saveQuizCloud(user.uid, copy, knownIdsRef.current);
      scheduleSessionSync({
        activeClassId: stateRef.current.activeClassId,
        activeQuizId: copy.id,
        activeQuestionIndex: 0,
      });
    }
  }

  function handleDeleteQuiz(id: string) {
    const prevTimer = quizTimersRef.current.get(id);
    if (prevTimer !== undefined) {
      window.clearTimeout(prevTimer);
      quizTimersRef.current.delete(id);
    }
    setState((prev) => {
      const nextQuizzes = prev.quizzes.filter((q) => q.id !== id);
      const nextActive =
        prev.activeQuizId === id ? nextQuizzes[0]?.id ?? null : prev.activeQuizId;
      return {
        ...prev,
        quizzes: nextQuizzes,
        activeQuizId: nextActive,
        activeQuestionIndex: 0,
      };
    });
    if (user) {
      void deleteQuizCloud(user.uid, id, knownIdsRef.current);
    }
  }

  // Response handlers
  function handleRecordResponse(
    cardNumber: number,
    answer: AnswerOption,
    source: 'camera' | 'manual' | 'photo' | 'simulator'
  ) {
    if (!activeQuiz || !activeClass || !currentQuestion) return;
    const now = new Date().toISOString();
    setState((prev) => {
      const qId = currentQuestion.id;
      const byQuiz = prev.responses[activeQuiz.id] ?? {};
      const byClass = byQuiz[activeClass.id] ?? {};
      const byQuestion = byClass[qId] ?? {};
      return {
        ...prev,
        responses: {
          ...prev.responses,
          [activeQuiz.id]: {
            ...byQuiz,
            [activeClass.id]: {
              ...byClass,
              [qId]: {
                ...byQuestion,
                [cardNumber]: { cardNumber, answer, scannedAt: now, source },
              },
            },
          },
        },
      };
    });
    if (user) {
      hadRemoteRef.current.classes = true;
      hadRemoteRef.current.quizzes = true;
      hadRemoteRef.current.responses = true;
      setCloudIsEmpty(false);
      void saveResponseCloud(
        user.uid,
        activeQuiz,
        activeClass,
        currentQuestion.id,
        cardNumber,
        answer,
        source,
        knownIdsRef.current
      );
    }
  }

  function handleClearResponse(cardNumber: number) {
    if (!activeQuiz || !activeClass || !currentQuestion) return;
    setState((prev) => {
      const qId = currentQuestion.id;
      const byQuiz = prev.responses[activeQuiz.id];
      const byClass = byQuiz?.[activeClass.id];
      const byQuestion = byClass?.[qId];
      if (!byQuestion || !(cardNumber in byQuestion)) return prev;
      const nextQuestion = { ...byQuestion };
      delete nextQuestion[cardNumber];
      return {
        ...prev,
        responses: {
          ...prev.responses,
          [activeQuiz.id]: {
            ...byQuiz,
            [activeClass.id]: {
              ...byClass,
              [qId]: nextQuestion,
            },
          },
        },
      };
    });
    if (user) {
      void deleteResponseCloud(
        user.uid,
        activeQuiz.id,
        activeClass.id,
        currentQuestion.id,
        cardNumber,
        knownIdsRef.current
      );
    }
  }

  function handleClearQuestionResponses() {
    if (!activeQuiz || !activeClass || !currentQuestion) return;
    const existingCards = Object.keys(
      state.responses[activeQuiz.id]?.[activeClass.id]?.[currentQuestion.id] ?? {}
    ).map(Number);
    setState((prev) => {
      const byQuiz = prev.responses[activeQuiz.id];
      const byClass = byQuiz?.[activeClass.id];
      if (!byClass) return prev;
      const nextClass = { ...byClass };
      delete nextClass[currentQuestion.id];
      return {
        ...prev,
        responses: {
          ...prev.responses,
          [activeQuiz.id]: {
            ...byQuiz,
            [activeClass.id]: nextClass,
          },
        },
      };
    });
    if (user && existingCards.length > 0) {
      const docIds = existingCards.map((c) =>
        makeResponseDocId(
          sanitizeId(activeQuiz.id),
          sanitizeId(activeClass.id),
          sanitizeId(currentQuestion.id),
          c
        )
      );
      void deleteResponsesListCloud(user.uid, docIds, knownIdsRef.current);
    }
  }

  function handleClearQuizResults() {
    if (!activeQuiz || !activeClass) return;
    const byClass = state.responses[activeQuiz.id]?.[activeClass.id] ?? {};
    const docIds: string[] = [];
    for (const [qId, byCard] of Object.entries(byClass)) {
      for (const cardKey of Object.keys(byCard)) {
        docIds.push(
          makeResponseDocId(
            sanitizeId(activeQuiz.id),
            sanitizeId(activeClass.id),
            sanitizeId(qId),
            Number(cardKey)
          )
        );
      }
    }
    setState((prev) => {
      const byQuiz = prev.responses[activeQuiz.id];
      if (!byQuiz) return prev;
      const nextQuiz = { ...byQuiz };
      delete nextQuiz[activeClass.id];
      return {
        ...prev,
        responses: {
          ...prev.responses,
          [activeQuiz.id]: nextQuiz,
        },
      };
    });
    if (user && docIds.length > 0) {
      void deleteResponsesListCloud(user.uid, docIds, knownIdsRef.current);
    }
  }

  function selectActiveClass(id: string) {
    setState((prev) => ({ ...prev, activeClassId: id }));
    scheduleSessionSync({
      activeClassId: id,
      activeQuizId: stateRef.current.activeQuizId,
      activeQuestionIndex: stateRef.current.activeQuestionIndex,
    });
  }

  function selectActiveQuiz(id: string) {
    setState((prev) => ({ ...prev, activeQuizId: id, activeQuestionIndex: 0 }));
    scheduleSessionSync({
      activeClassId: stateRef.current.activeClassId,
      activeQuizId: id,
      activeQuestionIndex: 0,
    });
  }

  function changeActiveQuestionIndex(idx: number) {
    setState((prev) => ({ ...prev, activeQuestionIndex: idx }));
    scheduleSessionSync({
      activeClassId: stateRef.current.activeClassId,
      activeQuizId: stateRef.current.activeQuizId,
      activeQuestionIndex: idx,
    });
  }

  function goToScan(questionIndex?: number) {
    if (typeof questionIndex === 'number') {
      changeActiveQuestionIndex(questionIndex);
    }
    setActiveTab('scan');
  }

  function openPresent(questionIndex?: number) {
    if (typeof questionIndex === 'number') {
      setState((prev) => ({ ...prev, activeQuestionIndex: questionIndex }));
    }
    setIsPresenting(true);
  }

  return (
    <div className="min-h-screen flex flex-col text-slate-900 dark:text-slate-100 relative">
      {/* Sleek Blackish Gradient Backdrop */}
      <div className="aurora-canvas no-print" aria-hidden="true">
        <div className="nature-bg-scrim" />
      </div>

      {/* Top Navigation Bar — clean 3-zone 3D glass contract */}
      <header className="no-print sticky top-0 z-30 glass-surface-strong border-b border-white/80 dark:border-white/10 h-14 md:h-16 shadow-[0_6px_28px_-14px_rgba(79,70,229,0.28)] dark:shadow-[0_8px_30px_-14px_rgba(2,6,23,0.75)]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Brand icon orb + wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('quizzes')}
            className="inline-flex items-center gap-2.5 group whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="icon-orb-3d w-8 h-8 md:w-9 md:h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-sky-500 to-fuchsia-500 flex items-center justify-center text-white transition-transform duration-200 group-hover:scale-105">
              <HandsupLogo className="w-[19px] h-[19px] md:w-[21px] md:h-[21px]" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight bg-gradient-to-r from-indigo-700 via-sky-600 to-fuchsia-600 dark:from-indigo-300 dark:via-sky-300 dark:to-fuchsia-300 bg-clip-text text-transparent">
              Handsupclass
            </span>
          </button>

          {/* Zone 2: Desktop concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1.5 text-sm font-medium bg-white/45 dark:bg-slate-900/55 border border-white/75 dark:border-white/10 rounded-2xl p-1 shadow-inner"
          >
            {(
              [
                { id: 'quizzes', label: t.navQuizzes },
                { id: 'classes', label: t.navClasses },
                { id: 'cards', label: t.navCards },
                { id: 'reports', label: t.navReports },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white font-bold shadow-[0_4px_12px_-3px_rgba(79,70,229,0.5)]'
                      : 'text-slate-700 dark:text-slate-300 hover:text-indigo-800 dark:hover:text-white hover:bg-white/70 dark:hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Cloud Sync + Theme + Language + Live Scan */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <CloudSyncControl
              user={user}
              authReady={authReady}
              syncStatus={syncStatus}
              cloudIsEmpty={cloudIsEmpty}
              hasLocalData={state.classes.length > 0 || state.quizzes.length > 0}
              followSession={followSession}
              onToggleFollowSession={setFollowSession}
              onSignIn={async () => {
                await signInWithGoogle();
              }}
              onSignOut={handleSignOut}
              onUploadLocal={handleUploadLocalToCloud}
            />
            <button
              type="button"
              onClick={() => setShowTools(true)}
              aria-label={t.toolsModalTitle}
              title={t.toolsModalTitle}
              className="btn-3d btn-3d-glass min-h-[38px] px-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-100 hover:text-indigo-700 dark:hover:text-sky-300 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-300" />
              <span className="hidden lg:inline">{t.toolsBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsDark((v) => !v)}
              aria-label={isDark ? t.themeToLight : t.themeToDark}
              title={isDark ? t.themeToLight : t.themeToDark}
              className="btn-3d btn-3d-glass min-h-[38px] w-[38px] inline-flex items-center justify-center text-slate-700 dark:text-amber-300 hover:text-indigo-700 dark:hover:text-amber-200 rounded-xl shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t.switchLangAria}
              title={t.switchLangAria}
              className="btn-3d btn-3d-glass min-h-[38px] px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:text-slate-900 dark:hover:text-white rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-indigo-600 dark:text-sky-300" />
              <span>{t.switchLangLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'reports' ? 'scan' : 'reports')}
              aria-label={t.navReports}
              className="md:hidden btn-3d btn-3d-glass min-h-[38px] px-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 rounded-xl whitespace-nowrap cursor-pointer"
            >
              <BarChart3 className="w-4 h-4 text-amber-600" />
              <span className="hidden sm:inline">{t.navReports}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('scan')}
              className={`btn-3d hidden md:inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'scan' ? 'btn-3d-emerald' : 'btn-3d-primary'
              }`}
            >
              <ScanLine className="w-4 h-4" />
              {t.navLiveScan}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-24 md:pb-12 print:p-0 print:max-w-none">
        <div className="no-print flex justify-end mb-3 empty:hidden">
          <PWAInstallButton compact />
        </div>
        {authReady && !user && !gmailBannerDismissed && (
          <div className="no-print mb-5 glass-surface rounded-2xl p-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-white/80 dark:border-white/10">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/95 dark:bg-slate-800/90 border border-slate-200/80 dark:border-white/15 shadow-sm flex items-center justify-center shrink-0">
                <GoogleMark className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t.gmailBannerTitle}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                  {t.gmailBannerDesc}
                </p>
                {gmailBannerError && (
                  <p className="text-[11px] font-medium text-rose-700 dark:text-rose-400 mt-1.5 inline-flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{gmailBannerError}</span>
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                type="button"
                disabled={gmailSigningIn}
                onClick={handleQuickGmailSignIn}
                className="btn-3d btn-3d-glass min-h-[40px] px-4 inline-flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100 hover:text-indigo-700 dark:hover:text-sky-300 rounded-xl whitespace-nowrap disabled:opacity-60 cursor-pointer"
              >
                {gmailSigningIn ? (
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-sky-300" />
                ) : (
                  <GoogleMark className="w-4 h-4 shrink-0" />
                )}
                <span>{gmailSigningIn ? t.cloudSigningIn : t.cloudSignInGoogle}</span>
              </button>
              <button
                type="button"
                onClick={() => setGmailBannerDismissed(true)}
                aria-label={t.gmailDismissAria}
                className="w-9 h-9 inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-white/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        {state.classes.length === 0 && state.quizzes.length === 0 && activeTab === 'quizzes' && (
          <WelcomeOnboardingCard
            onNavigate={(tab) => setActiveTab(tab)}
            onLoadSample={() => setState(resetToSampleData())}
          />
        )}
        <div key={activeTab} className="animate-view-in">
        {activeTab === 'quizzes' && (
          <QuizzesView
            quizzes={state.quizzes}
            classes={state.classes}
            activeClassName={activeClass?.name ?? ''}
            activeQuizId={activeQuiz?.id ?? null}
            hasQuizResponses={(quizId) => {
              const byQuiz = state.responses[quizId];
              if (!byQuiz) return false;
              return Object.values(byQuiz).some((byClass) =>
                Object.values(byClass).some((byQ) => Object.keys(byQ).length > 0)
              );
            }}
            onSelectQuiz={selectActiveQuiz}
            onCreateQuiz={handleCreateQuiz}
            onCreateGeneratedQuiz={handleCreateGeneratedQuiz}
            onUpdateQuiz={handleUpdateQuiz}
            onDuplicateQuiz={handleDuplicateQuiz}
            onDeleteQuiz={handleDeleteQuiz}
            onStartScan={goToScan}
            onPresentQuiz={openPresent}
          />
        )}

        {activeTab === 'classes' && (
          <ClassesView
            classes={state.classes}
            activeClassId={activeClass?.id ?? null}
            onSelectClass={selectActiveClass}
            onCreateClass={handleCreateClass}
            onUpdateClass={handleUpdateClass}
            onDeleteClass={handleDeleteClass}
            onPrintCards={() => setActiveTab('cards')}
          />
        )}

        {activeTab === 'cards' && <CardGeneratorView activeClass={activeClass} />}

        {activeTab === 'scan' && (
          <LiveScannerView
            classes={state.classes}
            quizzes={state.quizzes}
            activeClass={activeClass}
            activeQuiz={activeQuiz}
            activeQuestionIndex={clampedQIndex}
            questionResponses={questionResponses}
            quizResponses={quizResponses}
            onSelectClass={selectActiveClass}
            onSelectQuiz={selectActiveQuiz}
            onChangeQuestionIndex={changeActiveQuestionIndex}
            onRecordResponse={handleRecordResponse}
            onClearResponse={handleClearResponse}
            onClearQuestionResponses={handleClearQuestionResponses}
            onOpenReports={() => setActiveTab('reports')}
            onOpenPresent={() => openPresent()}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            fullState={state}
            classes={state.classes}
            quizzes={state.quizzes}
            activeClass={activeClass}
            activeQuiz={activeQuiz}
            quizResponses={quizResponses}
            onSelectClass={selectActiveClass}
            onSelectQuiz={selectActiveQuiz}
            onClearQuizResults={handleClearQuizResults}
            onGoToScan={goToScan}
            onRestoreState={(next) => setState(next)}
            onResetSampleData={() => setState(resetToSampleData())}
          />
        )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (4 primary requested tabs, <= 15% combined sticky height) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 glass-surface-strong border-t border-white/85 dark:border-white/10 pb-safe"
      >
        <div className="grid grid-cols-4 h-[60px] px-2">
          {(
            [
              { id: 'quizzes', label: t.navQuizzes, icon: BookOpen },
              { id: 'classes', label: t.navClasses, icon: Users },
              { id: 'cards', label: t.navCardsShort, icon: LayoutGrid },
              { id: 'scan', label: t.navLiveScan, icon: ScanLine },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] my-1 rounded-2xl transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-indigo-500/15 to-sky-500/15 dark:from-indigo-400/25 dark:to-sky-400/20 text-indigo-700 dark:text-sky-300'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 2} />
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline connectivity notice */}
      <OfflineBanner />

      {/* Full-Screen Classroom Projector / Present Mode */}
      {isPresenting && activeQuiz && activeQuiz.questions.length > 0 && (
        <PresentModeView
          activeClass={activeClass}
          activeQuiz={activeQuiz}
          activeQuestionIndex={clampedQIndex}
          questionResponses={questionResponses}
          quizResponses={quizResponses}
          gamificationSummary={computeClassGamification(activeClass, state.quizzes, state.responses)}
          initialDark={isDark}
          onChangeQuestionIndex={changeActiveQuestionIndex}
          onClose={() => setIsPresenting(false)}
        />
      )}

      {/* Classroom Management Tools Modal */}
      {showTools && (
        <ClassroomToolsModal
          activeClass={activeClass}
          scannedCardNumbers={Array.from(
            new Set(
              Object.values(quizResponses).flatMap((qMap) =>
                Object.keys(qMap).map((k) => Number(k)).filter(Number.isFinite)
              )
            )
          )}
          onClose={() => setShowTools(false)}
        />
      )}
    </div>
  );
}
