# CardPulse Cloud Sync — Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Strict Single-Tenant Owner Isolation**: Every document lives under `/users/{userId}/...`. Only an authenticated user with `request.auth.uid == userId` may read or write under their path. No cross-user reads or blanket `isSignedIn()` reads are allowed.
2. **Email Verification Gate for Writes**: All `create`, `update`, and `delete` operations require `request.auth.token.email_verified == true`.
3. **Immutable Identity & Temporal Integrity**: `ownerId` and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **No Shadow Fields**: `create` enforces `hasAll` + `hasOnly`. Every `update` wraps the entire condition in `isValid[Entity](incoming())` and uses `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
5. **Bounded Types & Safe IDs**: All document IDs (`userId`, `docId`, `classId`, `quizId`, `responseId`) and FK strings match `^[a-zA-Z0-9_\-]+$` with `.size() <= 128`. Every string and list has an explicit `.size()` upper bound (`students.size() <= 60`, `questions.size() <= 100`).
6. **Relational Referential Integrity (`existsAfter`)**: Every `ResponseRecord` created must reference a `quizId` and `classId` that exist (or are created in the same atomic batch) under the same `/users/{userId}/` namespace.
7. **Query Enforcer**: Every `allow list` rule evaluates `resource.data.ownerId == request.auth.uid` directly in rules (never delegated to client queries).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Read (`classes`)**: User B tries to `get` `/users/userA/classes/class_1` → `PERMISSION_DENIED`.
2. **Cross-Tenant List Scraping (`responses`)**: User B tries to `list` `/users/userA/responses` → `PERMISSION_DENIED`.
3. **Unverified Email Write**: User A with `email_verified: false` tries to `create` `/users/userA/quizzes/quiz_1` → `PERMISSION_DENIED`.
4. **Owner Spoofing on Create**: User A tries to `create` `/users/userA/classes/class_1` with `{ ownerId: "userB", ... }` → `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: User A creates a quiz with extra field `{ isAdmin: true }` → `PERMISSION_DENIED`.
6. **Immutable Field Tampering**: User A updates `/users/userA/quizzes/quiz_1` trying to change `ownerId` or `createdAt` → `PERMISSION_DENIED`.
7. **Client Timestamp Forgery**: User A creates a response with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` → `PERMISSION_DENIED`.
8. **ID Poisoning Attack**: User A creates `/users/userA/quizzes/invalid$id!with*spaces` or a 200-character ID → `PERMISSION_DENIED`.
9. **Value Poisoning (Out-of-Bounds Card Number / Answer)**: User A creates a response with `cardNumber: 99` or `answer: "Z"` → `PERMISSION_DENIED`.
10. **Array Exhaustion Attack**: User A creates a class with `students` list containing 61 items → `PERMISSION_DENIED`.
11. **Orphaned Response Write**: User A creates a response referencing non-existent `quizId: "ghost_quiz"` → `PERMISSION_DENIED`.
12. **Session Index Overflow**: User A updates `/users/userA/meta/session` with `activeQuestionIndex: -5` or `9999` → `PERMISSION_DENIED`.
