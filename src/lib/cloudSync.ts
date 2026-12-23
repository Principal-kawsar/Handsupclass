import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  AnswerOption,
  AppState,
  ClassRoster,
  Question,
  Quiz,
  RecordedResponse,
  ResponseStore,
  Student,
} from '../types';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import { TOTAL_CARDS } from './markers';

export interface CloudKnownIds {
  sessionExists: boolean;
  classes: Set<string>;
  quizzes: Set<string>;
  responses: Set<string>;
}

export interface CloudSessionData {
  activeClassId: string | null;
  activeQuizId: string | null;
  activeQuestionIndex: number;
}

export interface CloudSyncCallbacks {
  onSession: (session: CloudSessionData | null) => void;
  onClasses: (classes: ClassRoster[]) => void;
  onQuizzes: (quizzes: Quiz[]) => void;
  onResponses: (responses: ResponseStore, docIds: Set<string>) => void;
  onError: (err: unknown) => void;
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutCloud(): Promise<void> {
  await signOut(auth);
}

function hashString36(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_');
  if (cleaned.length >= 1 && cleaned.length <= 120) return cleaned;
  return `id_${hashString36(raw)}`;
}

export function makeResponseDocId(
  quizId: string,
  classId: string,
  questionId: string,
  cardNumber: number
): string {
  const raw = `${quizId}__${classId}__${questionId}__${cardNumber}`;
  if (raw.length <= 120 && /^[a-zA-Z0-9_-]+$/.test(raw)) {
    return raw;
  }
  return `resp_${hashString36(raw)}`;
}

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function clampStr(value: string | undefined, maxLen: number): string | undefined {
  if (value === undefined) return undefined;
  return value.length > maxLen ? value.slice(0, maxLen) : value;
}

function sanitizeStudents(students: Student[]): Student[] {
  return students.slice(0, TOTAL_CARDS).map((s) => ({
    id: sanitizeId(s.id),
    cardNumber: Math.max(1, Math.min(TOTAL_CARDS, Math.round(s.cardNumber))),
    name: s.name.slice(0, 120),
  }));
}

function sanitizeQuestions(questions: Question[]): Question[] {
  return questions.slice(0, 100).map((q) => {
    const out: Question = {
      id: sanitizeId(q.id),
      prompt: q.prompt.slice(0, 800),
      options: {
        A: (q.options.A ?? '').slice(0, 300),
        B: (q.options.B ?? '').slice(0, 300),
        C: (q.options.C ?? '').slice(0, 300),
        D: (q.options.D ?? '').slice(0, 300),
      },
      correctAnswer: q.correctAnswer,
    };
    if (q.topic && q.topic.trim()) {
      out.topic = q.topic.trim().slice(0, 120);
    }
    return out;
  });
}

function buildClassPayload(userId: string, roster: ClassRoster, isCreate: boolean) {
  const payload: Record<string, unknown> = {
    name: (roster.name.trim() || 'Untitled Class').slice(0, 160),
    students: sanitizeStudents(roster.students),
    updatedAt: serverTimestamp(),
  };
  const subject = clampStr(roster.subject?.trim(), 160);
  if (subject !== undefined) {
    payload.subject = subject;
  }
  if (isCreate) {
    payload.ownerId = userId;
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

function buildQuizPayload(userId: string, quiz: Quiz, isCreate: boolean) {
  const payload: Record<string, unknown> = {
    title: (quiz.title.trim() || 'Untitled Quiz').slice(0, 200),
    questions: sanitizeQuestions(quiz.questions),
    updatedAt: serverTimestamp(),
  };
  const description = clampStr(quiz.description?.trim(), 600);
  if (description !== undefined) {
    payload.description = description;
  }
  const topic = clampStr(quiz.topic?.trim(), 120);
  if (topic !== undefined) {
    payload.topic = topic;
  }
  const classTag = clampStr(quiz.classTag?.trim(), 120);
  if (classTag !== undefined) {
    payload.classTag = classTag;
  }
  if (isCreate) {
    payload.ownerId = userId;
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

export function subscribeToCloudSync(
  userId: string,
  knownIds: CloudKnownIds,
  callbacks: CloudSyncCallbacks
): () => void {
  const unsubs: Unsubscribe[] = [];

  const sessionPath = `users/${userId}/meta/session`;
  unsubs.push(
    onSnapshot(
      doc(db, 'users', userId, 'meta', 'session'),
      (snap) => {
        knownIds.sessionExists = snap.exists();
        if (!snap.exists()) {
          callbacks.onSession(null);
          return;
        }
        const d = snap.data();
        callbacks.onSession({
          activeClassId: typeof d.activeClassId === 'string' && d.activeClassId ? d.activeClassId : null,
          activeQuizId: typeof d.activeQuizId === 'string' && d.activeQuizId ? d.activeQuizId : null,
          activeQuestionIndex:
            typeof d.activeQuestionIndex === 'number' && d.activeQuestionIndex >= 0
              ? d.activeQuestionIndex
              : 0,
        });
      },
      (err) => {
        callbacks.onError(err);
        handleFirestoreError(err, OperationType.GET, sessionPath);
      }
    )
  );

  const classesPath = `users/${userId}/classes`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, 'users', userId, 'classes'),
        where('ownerId', '==', userId),
        limit(100)
      ),
      (snap) => {
        knownIds.classes.clear();
        const classes: ClassRoster[] = [];
        snap.forEach((docSnap) => {
          knownIds.classes.add(docSnap.id);
          const d = docSnap.data();
          classes.push({
            id: docSnap.id,
            name: typeof d.name === 'string' ? d.name : 'Class',
            subject: typeof d.subject === 'string' && d.subject ? d.subject : undefined,
            students: Array.isArray(d.students) ? (d.students as Student[]) : [],
            createdAt: tsToIso(d.createdAt),
            updatedAt: tsToIso(d.updatedAt),
          });
        });
        classes.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        callbacks.onClasses(classes);
      },
      (err) => {
        callbacks.onError(err);
        handleFirestoreError(err, OperationType.LIST, classesPath);
      }
    )
  );

  const quizzesPath = `users/${userId}/quizzes`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, 'users', userId, 'quizzes'),
        where('ownerId', '==', userId),
        limit(100)
      ),
      (snap) => {
        knownIds.quizzes.clear();
        const quizzes: Quiz[] = [];
        snap.forEach((docSnap) => {
          knownIds.quizzes.add(docSnap.id);
          const d = docSnap.data();
          quizzes.push({
            id: docSnap.id,
            title: typeof d.title === 'string' ? d.title : 'Quiz',
            description:
              typeof d.description === 'string' && d.description ? d.description : undefined,
            topic: typeof d.topic === 'string' && d.topic ? d.topic : undefined,
            classTag: typeof d.classTag === 'string' && d.classTag ? d.classTag : undefined,
            questions: Array.isArray(d.questions) ? (d.questions as Question[]) : [],
            createdAt: tsToIso(d.createdAt),
            updatedAt: tsToIso(d.updatedAt),
          });
        });
        quizzes.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        callbacks.onQuizzes(quizzes);
      },
      (err) => {
        callbacks.onError(err);
        handleFirestoreError(err, OperationType.LIST, quizzesPath);
      }
    )
  );

  const responsesPath = `users/${userId}/responses`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, 'users', userId, 'responses'),
        where('ownerId', '==', userId),
        limit(1500)
      ),
      (snap) => {
        knownIds.responses.clear();
        const store: ResponseStore = {};
        snap.forEach((docSnap) => {
          knownIds.responses.add(docSnap.id);
          const d = docSnap.data();
          const quizId = typeof d.quizId === 'string' ? d.quizId : '';
          const classId = typeof d.classId === 'string' ? d.classId : '';
          const questionId = typeof d.questionId === 'string' ? d.questionId : '';
          const cardNumber = typeof d.cardNumber === 'number' ? d.cardNumber : 0;
          const answer = d.answer as AnswerOption;
          const source = d.source as RecordedResponse['source'];
          if (!quizId || !classId || !questionId || cardNumber < 1 || cardNumber > TOTAL_CARDS) return;

          store[quizId] ??= {};
          store[quizId][classId] ??= {};
          store[quizId][classId][questionId] ??= {};
          store[quizId][classId][questionId][cardNumber] = {
            cardNumber,
            answer,
            source,
            scannedAt: tsToIso(d.updatedAt ?? d.createdAt),
          };
        });
        callbacks.onResponses(store, new Set(knownIds.responses));
      },
      (err) => {
        callbacks.onError(err);
        handleFirestoreError(err, OperationType.LIST, responsesPath);
      }
    )
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function saveSessionCloud(
  userId: string,
  session: CloudSessionData,
  knownIds: CloudKnownIds
): Promise<void> {
  const path = `users/${userId}/meta/session`;
  const ref = doc(db, 'users', userId, 'meta', 'session');
  const clampedIdx = Math.max(0, Math.min(200, Math.floor(session.activeQuestionIndex)));
  const activeClassId = session.activeClassId ? sanitizeId(session.activeClassId) : '';
  const activeQuizId = session.activeQuizId ? sanitizeId(session.activeQuizId) : '';

  try {
    if (knownIds.sessionExists) {
      await updateDoc(ref, {
        activeClassId,
        activeQuizId,
        activeQuestionIndex: clampedIdx,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: userId,
        activeClassId,
        activeQuizId,
        activeQuestionIndex: clampedIdx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      knownIds.sessionExists = true;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveClassCloud(
  userId: string,
  roster: ClassRoster,
  knownIds: CloudKnownIds
): Promise<void> {
  const classId = sanitizeId(roster.id);
  const path = `users/${userId}/classes/${classId}`;
  const ref = doc(db, 'users', userId, 'classes', classId);
  const exists = knownIds.classes.has(classId);

  try {
    if (exists) {
      await updateDoc(ref, buildClassPayload(userId, roster, false));
    } else {
      await setDoc(ref, buildClassPayload(userId, roster, true));
      knownIds.classes.add(classId);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteClassCloud(
  userId: string,
  classId: string,
  knownIds: CloudKnownIds
): Promise<void> {
  const id = sanitizeId(classId);
  const path = `users/${userId}/classes/${id}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'classes', id));
    knownIds.classes.delete(id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveQuizCloud(
  userId: string,
  quiz: Quiz,
  knownIds: CloudKnownIds
): Promise<void> {
  const quizId = sanitizeId(quiz.id);
  const path = `users/${userId}/quizzes/${quizId}`;
  const ref = doc(db, 'users', userId, 'quizzes', quizId);
  const exists = knownIds.quizzes.has(quizId);

  try {
    if (exists) {
      await updateDoc(ref, buildQuizPayload(userId, quiz, false));
    } else {
      await setDoc(ref, buildQuizPayload(userId, quiz, true));
      knownIds.quizzes.add(quizId);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteQuizCloud(
  userId: string,
  quizId: string,
  knownIds: CloudKnownIds
): Promise<void> {
  const id = sanitizeId(quizId);
  const path = `users/${userId}/quizzes/${id}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'quizzes', id));
    knownIds.quizzes.delete(id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveResponseCloud(
  userId: string,
  quiz: Quiz,
  roster: ClassRoster,
  questionId: string,
  cardNumber: number,
  answer: AnswerOption,
  source: RecordedResponse['source'],
  knownIds: CloudKnownIds
): Promise<void> {
  const quizId = sanitizeId(quiz.id);
  const classId = sanitizeId(roster.id);
  const qId = sanitizeId(questionId);
  const docId = makeResponseDocId(quizId, classId, qId, cardNumber);
  const path = `users/${userId}/responses/${docId}`;
  const respRef = doc(db, 'users', userId, 'responses', docId);

  const needsParentQuiz = !knownIds.quizzes.has(quizId);
  const needsParentClass = !knownIds.classes.has(classId);

  try {
    if (knownIds.responses.has(docId)) {
      await updateDoc(respRef, {
        answer,
        source,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    if (needsParentQuiz || needsParentClass) {
      // Atomic batch so existsAfter() checks pass even before manual upload
      const batch = writeBatch(db);
      if (needsParentQuiz) {
        batch.set(doc(db, 'users', userId, 'quizzes', quizId), buildQuizPayload(userId, quiz, true));
      }
      if (needsParentClass) {
        batch.set(doc(db, 'users', userId, 'classes', classId), buildClassPayload(userId, roster, true));
      }
      batch.set(respRef, {
        ownerId: userId,
        quizId,
        classId,
        questionId: qId,
        cardNumber,
        answer,
        source,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      knownIds.quizzes.add(quizId);
      knownIds.classes.add(classId);
      knownIds.responses.add(docId);
      return;
    }

    await setDoc(respRef, {
      ownerId: userId,
      quizId,
      classId,
      questionId: qId,
      cardNumber,
      answer,
      source,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    knownIds.responses.add(docId);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteResponseCloud(
  userId: string,
  quizId: string,
  classId: string,
  questionId: string,
  cardNumber: number,
  knownIds: CloudKnownIds
): Promise<void> {
  const docId = makeResponseDocId(
    sanitizeId(quizId),
    sanitizeId(classId),
    sanitizeId(questionId),
    cardNumber
  );
  const path = `users/${userId}/responses/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'responses', docId));
    knownIds.responses.delete(docId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function deleteResponsesListCloud(
  userId: string,
  docIds: string[],
  knownIds: CloudKnownIds
): Promise<void> {
  if (docIds.length === 0) return;
  const path = `users/${userId}/responses`;
  try {
    for (let i = 0; i < docIds.length; i += 400) {
      const chunk = docIds.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const docId of chunk) {
        batch.delete(doc(db, 'users', userId, 'responses', docId));
      }
      await batch.commit();
      for (const docId of chunk) {
        knownIds.responses.delete(docId);
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function pushLocalStateToCloud(
  userId: string,
  state: AppState,
  knownIds: CloudKnownIds
): Promise<{ classes: number; quizzes: number; responses: number }> {
  const basePath = `users/${userId}`;
  try {
    // Batch 1: classes, quizzes, and session (guarantees parents exist for responses)
    const parentBatch = writeBatch(db);
    let classCount = 0;
    let quizCount = 0;

    for (const roster of state.classes.slice(0, 100)) {
      const id = sanitizeId(roster.id);
      const ref = doc(db, 'users', userId, 'classes', id);
      if (knownIds.classes.has(id)) {
        parentBatch.update(ref, buildClassPayload(userId, roster, false));
      } else {
        parentBatch.set(ref, buildClassPayload(userId, roster, true));
        knownIds.classes.add(id);
      }
      classCount++;
    }

    for (const quiz of state.quizzes.slice(0, 100)) {
      const id = sanitizeId(quiz.id);
      const ref = doc(db, 'users', userId, 'quizzes', id);
      if (knownIds.quizzes.has(id)) {
        parentBatch.update(ref, buildQuizPayload(userId, quiz, false));
      } else {
        parentBatch.set(ref, buildQuizPayload(userId, quiz, true));
        knownIds.quizzes.add(id);
      }
      quizCount++;
    }

    const sessionRef = doc(db, 'users', userId, 'meta', 'session');
    const sessionFields = {
      activeClassId: state.activeClassId ? sanitizeId(state.activeClassId) : '',
      activeQuizId: state.activeQuizId ? sanitizeId(state.activeQuizId) : '',
      activeQuestionIndex: Math.max(0, Math.min(200, Math.floor(state.activeQuestionIndex))),
      updatedAt: serverTimestamp(),
    };
    if (knownIds.sessionExists) {
      parentBatch.update(sessionRef, sessionFields);
    } else {
      parentBatch.set(sessionRef, {
        ownerId: userId,
        ...sessionFields,
        createdAt: serverTimestamp(),
      });
      knownIds.sessionExists = true;
    }

    await parentBatch.commit();

    // Batch 2+: responses for valid existing classes & quizzes
    const validClasses = new Set(state.classes.map((c) => sanitizeId(c.id)));
    const validQuizzes = new Set(state.quizzes.map((q) => sanitizeId(q.id)));

    const pendingResponses: {
      docId: string;
      quizId: string;
      classId: string;
      questionId: string;
      rec: RecordedResponse;
    }[] = [];

    for (const [quizIdRaw, byClass] of Object.entries(state.responses)) {
      const quizId = sanitizeId(quizIdRaw);
      if (!validQuizzes.has(quizId)) continue;
      for (const [classIdRaw, byQuestion] of Object.entries(byClass)) {
        const classId = sanitizeId(classIdRaw);
        if (!validClasses.has(classId)) continue;
        for (const [qIdRaw, byCard] of Object.entries(byQuestion)) {
          const questionId = sanitizeId(qIdRaw);
          for (const rec of Object.values(byCard)) {
            if (!rec || rec.cardNumber < 1 || rec.cardNumber > TOTAL_CARDS) continue;
            const docId = makeResponseDocId(quizId, classId, questionId, rec.cardNumber);
            pendingResponses.push({ docId, quizId, classId, questionId, rec });
          }
        }
      }
    }

    for (let i = 0; i < pendingResponses.length; i += 400) {
      const chunk = pendingResponses.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const item of chunk) {
        const ref = doc(db, 'users', userId, 'responses', item.docId);
        if (knownIds.responses.has(item.docId)) {
          batch.update(ref, {
            answer: item.rec.answer,
            source: item.rec.source,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(ref, {
            ownerId: userId,
            quizId: item.quizId,
            classId: item.classId,
            questionId: item.questionId,
            cardNumber: item.rec.cardNumber,
            answer: item.rec.answer,
            source: item.rec.source,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          knownIds.responses.add(item.docId);
        }
      }
      await batch.commit();
    }

    return {
      classes: classCount,
      quizzes: quizCount,
      responses: pendingResponses.length,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, basePath);
  }
}
