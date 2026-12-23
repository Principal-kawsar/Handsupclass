import type { AppState, ClassRoster, Quiz } from '../types';

const STORAGE_KEY = 'cardpulse_state_v1';
const LAST_UID_KEY = 'cardpulse_last_uid_v1';

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyState(): AppState {
  return {
    classes: [],
    quizzes: [],
    responses: {},
    activeClassId: null,
    activeQuizId: null,
    activeQuestionIndex: 0,
  };
}

export function clearLocalState(): AppState {
  const empty = createEmptyState();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
  } catch {
    // Ignore storage errors gracefully
  }
  return empty;
}

export function getLastSyncedUid(): string | null {
  try {
    return window.localStorage.getItem(LAST_UID_KEY);
  } catch {
    return null;
  }
}

export function setLastSyncedUid(userId: string | null): void {
  try {
    if (userId) {
      window.localStorage.setItem(LAST_UID_KEY, userId);
    } else {
      window.localStorage.removeItem(LAST_UID_KEY);
    }
  } catch {
    // Ignore storage errors gracefully
  }
}

function createInitialState(): AppState {
  const now = new Date().toISOString();

  const starterClass: ClassRoster = {
    id: 'class_grade7_science',
    name: 'Grade 7 Science — Period 2',
    subject: 'Life & Earth Science',
    students: [
      { id: 'stu_1', cardNumber: 1, name: 'Maya Lin' },
      { id: 'stu_2', cardNumber: 2, name: 'Liam Patel' },
      { id: 'stu_3', cardNumber: 3, name: 'Sofia Morales' },
      { id: 'stu_4', cardNumber: 4, name: 'Noah Okafor' },
      { id: 'stu_5', cardNumber: 5, name: 'Chloe Takahashi' },
      { id: 'stu_6', cardNumber: 6, name: 'Ethan Brooks' },
      { id: 'stu_7', cardNumber: 7, name: 'Aisha Rahman' },
      { id: 'stu_8', cardNumber: 8, name: 'Lucas Bennett' },
      { id: 'stu_9', cardNumber: 9, name: 'Priya Nair' },
      { id: 'stu_10', cardNumber: 10, name: 'Owen Gallagher' },
      { id: 'stu_11', cardNumber: 11, name: 'Hannah Kim' },
      { id: 'stu_12', cardNumber: 12, name: 'Daniel Reyes' },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const starterQuiz: Quiz = {
    id: 'quiz_photosynthesis',
    title: 'Cellular Energy & Photosynthesis Check',
    description: 'Quick 4-question formative check before lab review.',
    topic: 'Biology',
    classTag: 'Grade 7 Science — Period 2',
    questions: [
      {
        id: 'q_1',
        topic: 'Cell Organelles',
        prompt: 'Which organelle inside plant cells absorbs sunlight to drive photosynthesis?',
        options: {
          A: 'Mitochondria',
          B: 'Chloroplast',
          C: 'Ribosome',
          D: 'Nucleus',
        },
        correctAnswer: 'B',
      },
      {
        id: 'q_2',
        topic: 'Photosynthesis',
        prompt: 'What gas do plants take in from the atmosphere during photosynthesis?',
        options: {
          A: 'Carbon dioxide',
          B: 'Oxygen',
          C: 'Nitrogen',
          D: 'Helium',
        },
        correctAnswer: 'A',
      },
      {
        id: 'q_3',
        topic: 'Photosynthesis',
        prompt: 'Which molecule stores chemical energy directly produced by light reactions for the cell?',
        options: {
          A: 'Sodium chloride',
          B: 'Methane',
          C: 'Glucose',
          D: 'Silicon dioxide',
        },
        correctAnswer: 'C',
      },
      {
        id: 'q_4',
        topic: 'Plant Structures',
        prompt: 'Which leaf structure opens and closes to regulate gas exchange?',
        options: {
          A: 'Xylem vessel',
          B: 'Root hair',
          C: 'Cell wall',
          D: 'Stomata',
        },
        correctAnswer: 'D',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  return {
    classes: [starterClass],
    quizzes: [starterQuiz],
    responses: {},
    activeClassId: starterClass.id,
    activeQuizId: starterQuiz.id,
    activeQuestionIndex: 0,
  };
}

export function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialState();
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const classes = Array.isArray(parsed.classes) ? parsed.classes : [];
    const quizzes = Array.isArray(parsed.quizzes) ? parsed.quizzes : [];
    const responses = parsed.responses && typeof parsed.responses === 'object' ? parsed.responses : {};
    const activeClassId =
      parsed.activeClassId && classes.some((c) => c.id === parsed.activeClassId)
        ? parsed.activeClassId
        : classes[0]?.id ?? null;
    const activeQuizId =
      parsed.activeQuizId && quizzes.some((q) => q.id === parsed.activeQuizId)
        ? parsed.activeQuizId
        : quizzes[0]?.id ?? null;
    const activeQuestionIndex =
      typeof parsed.activeQuestionIndex === 'number' && parsed.activeQuestionIndex >= 0
        ? parsed.activeQuestionIndex
        : 0;

    return {
      classes,
      quizzes,
      responses,
      activeClassId,
      activeQuizId,
      activeQuestionIndex,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetToSampleData(): AppState {
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

export function exportStateBackupJson(state: AppState): void {
  const payload = {
    format: 'cardpulse-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);

  const link = document.createElement('a');
  link.href = url;
  link.download = `cardpulse-backup-${dateStr}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseStateBackupJson(rawText: string): AppState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('This file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup file format is invalid.');
  }

  const record = parsed as Record<string, unknown>;
  // Support both wrapped backup format and raw AppState
  const data =
    record.format === 'cardpulse-backup' && record.data && typeof record.data === 'object'
      ? (record.data as Partial<AppState>)
      : (record as Partial<AppState>);

  if (!Array.isArray(data.classes) || !Array.isArray(data.quizzes)) {
    throw new Error('Backup file is missing classes or quizzes arrays.');
  }

  const classes = data.classes;
  const quizzes = data.quizzes;
  const responses = data.responses && typeof data.responses === 'object' ? data.responses : {};

  const activeClassId =
    data.activeClassId && classes.some((c) => c.id === data.activeClassId)
      ? data.activeClassId
      : classes[0]?.id ?? null;
  const activeQuizId =
    data.activeQuizId && quizzes.some((q) => q.id === data.activeQuizId)
      ? data.activeQuizId
      : quizzes[0]?.id ?? null;
  const activeQuestionIndex =
    typeof data.activeQuestionIndex === 'number' && data.activeQuestionIndex >= 0
      ? data.activeQuestionIndex
      : 0;

  return {
    classes,
    quizzes,
    responses,
    activeClassId,
    activeQuizId,
    activeQuestionIndex,
  };
}

