# Maths World — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity & Ownership**: Every `/users/{userId}` document ID must equal `request.auth.uid` and carry `email == request.auth.token.email` with `email_verified == true`.
2. **Privilege Isolation (Anti-Self-Promotion)**: A non-admin user can only create `/users/{userId}` with `role == 'student'` and `status == 'active'`, and can never modify `role`, `status`, `id`, `email`, or `createdAt` on update.
3. **Admin Bootstrapping & Spoof Guard**: Administrator access (`isAdmin()`) requires `request.auth != null && request.auth.token.email_verified == true && request.auth.token.email == 'doanhien170102@gmail.com'`.
4. **Learning Result Immutability & Active Account Gate**: A `/learningResults/{resultId}` record belongs strictly to `userId == request.auth.uid`, can only be created by an active verified user whose `/users/{uid}` document exists and has `status == 'active'`, and cannot be updated or deleted once created.
5. **Draft Scoping & Key Binding**: Every `/lessonDrafts/{draftId}` must bind `draftId == request.auth.uid + '_' + incoming().lessonId` and `userId == request.auth.uid`.
6. **Game Progress Terminal State Locking**: Every `/gameProgress/{progressId}` binds `progressId == request.auth.uid + '_' + incoming().gameId`. Updates are blocked once `existing().status == 'completed'` (unless performed by an admin); resets delete and recreate cleanly.
7. **Public Hero Banner Isolation**: `/siteSettings/main` contains zero PII and is read-only for visitors (`get` only, no `list`), writable solely by `isAdmin()`.
8. **Curriculum Catalog Protection**: `/curriculumTopics`, `/curriculumLessons`, and `/curriculumQuestions` require `published == true` on `list` queries by verified signed-in users and are writable exclusively by `isAdmin()`.
9. **ROBOANGLE Progress Locking & Replay Preservation**: `/roboangleProgress/{progressId}` binds `progressId == request.auth.uid + '_roboangle-topic-2'`, blocks direct score inflation once `completed`, only permits cosmetic `customization` edits independently, and only permits run resets that zero active score/tasks while preserving `bestScore`, `unlockedParts`, `unlockedAccessories`, and incrementing `attemptsCount`.
10. **ROBOANGLE Run History Immutability**: `/roboangleRuns/{runId}` records belong strictly to `userId == request.auth.uid`, require active user status on create, and cannot be updated or deleted once created.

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

