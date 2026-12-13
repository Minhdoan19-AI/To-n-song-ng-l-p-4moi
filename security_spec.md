# Maths World — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity & Ownership**: Every `/users/{userId}` document ID must equal `request.auth.uid`. Admin profiles require verified Google sign-in (`email == request.auth.token.email` and `email_verified == true`), while student accounts authenticate via Firebase Email/Password mapped internally to `^[a-z0-9_]{5,20}@students\.mathsworld\.app$` with `email: ""` stored in `/users/{userId}`.
2. **Atomic Username Uniqueness**: Every student `/users/{userId}` creation must atomically create `/usernames/{usernameNormalized}` in the same batch (`getAfter()`), enforcing `^[a-z0-9_]{5,20}$` uniqueness without exposing a public username list.
3. **Privilege Isolation (Anti-Self-Promotion)**: A non-admin user can only create `/users/{userId}` with `role == 'student'` and `status == 'active'`, and can never modify `role`, `status`, `id`, `email`, `username`, `usernameNormalized`, or `createdAt` on update.
4. **Admin Bootstrapping & Spoof Guard**: Administrator access (`isAdmin()`) requires `request.auth != null && request.auth.token.firebase.sign_in_provider == 'google.com' && request.auth.token.email_verified == true && request.auth.token.email == 'doanhien170102@gmail.com'`.
5. **Learning Result Immutability & Active Account Gate**: A `/learningResults/{resultId}` record belongs strictly to `userId == request.auth.uid`, can only be created by an active authenticated user whose `/users/{uid}` document exists and has `status == 'active'`, and cannot be updated or deleted once created.
6. **Draft Scoping & Key Binding**: Every `/lessonDrafts/{draftId}` must bind `draftId == request.auth.uid + '_' + incoming().lessonId` and `userId == request.auth.uid`. Non-existent (`resource == null`) `get` / `delete` checks are allowed strictly when `draftId` matches `request.auth.uid + '_...'` so first-time lesson loads return `exists == false` without exposing foreign paths.
7. **Game Progress Terminal State Locking**: Every `/gameProgress/{progressId}` binds `progressId == request.auth.uid + '_' + incoming().gameId`. Updates are blocked once `existing().status == 'completed'` (unless performed by an admin); resets delete and recreate cleanly. Non-existent `get` is restricted strictly to `request.auth.uid + '_city-of-numbers-topic-1'`.
8. **Public Hero Banner Isolation**: `/siteSettings/main` contains zero PII and is read-only for visitors (`get` only, no `list`), writable solely by `isAdmin()`.
9. **Curriculum Catalog Protection**: `/curriculumTopics`, `/curriculumLessons`, and `/curriculumQuestions` require `published == true` on `list` queries by authenticated signed-in users and are writable exclusively by `isAdmin()`.
10. **ROBOANGLE Progress Locking & Replay Preservation**: `/roboangleProgress/{progressId}` binds `progressId == request.auth.uid + '_roboangle-topic-2'`, blocks direct score inflation once `completed`, only permits cosmetic `customization` edits independently, and only permits run resets that zero active score/tasks while preserving `bestScore`, `unlockedParts`, `unlockedAccessories`, and incrementing `attemptsCount`. Non-existent `get` is restricted strictly to `request.auth.uid + '_roboangle-topic-2'`.
11. **ROBOANGLE Run History Immutability**: `/roboangleRuns/{runId}` records belong strictly to `userId == request.auth.uid`, require active user status on create, and cannot be updated or deleted once created.
12. **Number Express Progress & Run History**: `/numberExpressProgress/{progressId}` binds `progressId == request.auth.uid + '_number-express-topic-3'` (including non-existent `get`), enforces monotonic `elapsedSeconds` and `bestScore` during active runs, and `/numberExpressRuns/{runId}` records are immutable owner-scoped logs.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Assigned Admin Role (`users`)**: Student attempts to create `/users/{uid}` with `role: 'admin'`. -> `PERMISSION_DENIED`.
2. **Privilege Escalation Update (`users`)**: Student attempts to update their own `/users/{uid}` adding `role: 'admin'` or `status: 'active'` when locked. -> `PERMISSION_DENIED`.
3. **Cross-User PII Read (`users`)**: Student A attempts `get(/users/studentB)` or `list(/users)`. -> `PERMISSION_DENIED`.
4. **Shadow Field Injection (`users`)**: Student attempts to update `/users/{uid}` with an undeclared ghost field `isVerified: true`. -> `PERMISSION_DENIED`.
5. **Email Spoofing (`isAdmin`)**: Caller presents an auth token with `email == 'doanhien170102@gmail.com'` and `email_verified == false` to write `/siteSettings/main`. -> `PERMISSION_DENIED`.
6. **Resource Poisoning / ID Injection (`learningResults`)**: Attacker writes `/learningResults/../../etc/passwd` or a 1,500-character document ID. -> `PERMISSION_DENIED`.
7. **Orphaned / Locked-User Result Creation (`learningResults`)**: Locked student (`status == 'locked'`) or user without a profile attempts to create a learning result. -> `PERMISSION_DENIED`.
8. **Cross-User History Scraping (`learningResults`)**: Student A runs an unscoped `list(/learningResults)` without matching `userId == auth.uid`. -> `PERMISSION_DENIED`.
9. **Post-Completion Tampering (`learningResults`)**: Student attempts to `update` their `score` in `/learningResults/{id}` from 40 to 100. -> `PERMISSION_DENIED`.
10. **Terminal Game Score Tampering (`gameProgress`)**: Student with `status: 'completed'` attempts to `update` `score` in `/gameProgress/{id}`. -> `PERMISSION_DENIED`.
11. **Draft Key Hijacking (`lessonDrafts`)**: Student A tries to create `/lessonDrafts/studentB_lesson-1` with `userId: 'studentB'`. -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery (`users` / `learningResults`)**: User submits a hardcoded string or fake past timestamp instead of `serverTimestamp()` (`request.time`). -> `PERMISSION_DENIED`.
13. **ROBOANGLE Post-Completion Score Tampering (`roboangleProgress`)**: Student attempts to increase `score` or `bestScore` while `status == 'completed'`. -> `PERMISSION_DENIED`.
14. **ROBOANGLE Run History Tampering (`roboangleRuns`)**: Student attempts to `update` or `delete` a `/roboangleRuns/{runId}` record. -> `PERMISSION_DENIED`.

