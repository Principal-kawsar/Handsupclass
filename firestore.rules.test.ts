/**
 * CardPulse Firestore Security Rules Verification Spec
 * Verifies the "Dirty Dozen" adversarial payloads return PERMISSION_DENIED.
 * Intended to run against the Firebase Firestore Emulator with @firebase/rules-unit-testing.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Cross-tenant class get', path: '/users/userA/classes/class_1', op: 'get', actor: 'userB', expect: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-tenant responses list', path: '/users/userA/responses', op: 'list', actor: 'userB', expect: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified email quiz create', path: '/users/userA/quizzes/quiz_1', op: 'create', actor: 'userA_unverified', expect: 'PERMISSION_DENIED' },
  { id: 4, name: 'Owner spoofing on class create', path: '/users/userA/classes/class_1', op: 'create', payload: { ownerId: 'userB' }, expect: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow field injection on quiz create', path: '/users/userA/quizzes/quiz_1', op: 'create', payload: { isAdmin: true }, expect: 'PERMISSION_DENIED' },
  { id: 6, name: 'Immutable createdAt/ownerId update', path: '/users/userA/quizzes/quiz_1', op: 'update', payload: { ownerId: 'userB' }, expect: 'PERMISSION_DENIED' },
  { id: 7, name: 'Client timestamp forgery', path: '/users/userA/responses/resp_1', op: 'create', payload: { createdAt: '2020-01-01T00:00:00Z' }, expect: 'PERMISSION_DENIED' },
  { id: 8, name: 'ID poisoning invalid chars', path: '/users/userA/quizzes/bad$id', op: 'create', expect: 'PERMISSION_DENIED' },
  { id: 9, name: 'Value poisoning cardNumber=99 answer=Z', path: '/users/userA/responses/resp_1', op: 'create', payload: { cardNumber: 99, answer: 'Z' }, expect: 'PERMISSION_DENIED' },
  { id: 10, name: 'Array exhaustion students.length=61', path: '/users/userA/classes/class_1', op: 'create', payload: { studentsCount: 61 }, expect: 'PERMISSION_DENIED' },
  { id: 11, name: 'Orphaned response missing quizId', path: '/users/userA/responses/resp_orphan', op: 'create', payload: { quizId: 'ghost_quiz' }, expect: 'PERMISSION_DENIED' },
  { id: 12, name: 'Session index out of range', path: '/users/userA/meta/session', op: 'update', payload: { activeQuestionIndex: -5 }, expect: 'PERMISSION_DENIED' },
] as const;
