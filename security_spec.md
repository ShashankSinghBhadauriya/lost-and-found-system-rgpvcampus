# Security Specification — CampusFind AI Google Login

## Data Invariants
1. All paths default-deny read and write unless explicitly allowed below.
2. Only signed-in users with `request.auth.token.email_verified == true` may create or update their own `/users/{userId}` and `/users/{userId}/private/info` documents.
3. PII (`email`) is isolated in `/users/{userId}/private/info` and is strictly readable/writable only by `request.auth.uid == userId`.
4. No blanket `allow list` rules exist on `/users` or `/users/{userId}/private`.
5. `uid` and `createdAt` are immutable after creation; timestamps must equal `request.time`.
6. Strict `hasAll` + `hasOnly` allowlists prevent shadow/ghost fields (e.g., `role`, `isAdmin`).
7. All document IDs match `^[a-zA-Z0-9_\-]+$` with length <= 128, and all strings enforce explicit length bounds.

## Dirty Dozen Adversarial Payloads (all rejected)
1. Unauthenticated write to `/users/u1`
2. Unverified email token (`email_verified: false`) writing to `/users/u1`
3. Cross-user write: user `u1` creating/updating `/users/u2`
4. Cross-user PII read: user `u1` reading `/users/u2/private/info`
5. Blanket user list query on `/users`
6. Shadow field injection: `{ uid, displayName, isAdmin: true, createdAt, updatedAt }`
7. Role escalation on update: `{ role: 'ADMIN' }`
8. Immutable `uid` swap on update
9. Client-spoofed `createdAt` / `updatedAt` timestamp != `request.time`
10. Oversized `displayName` (> 120 chars) or `photoURL` (> 1000 chars)
11. Poisoned path ID exceeding 128 chars or containing invalid characters
12. Wrong email value not matching `request.auth.token.email` in `/users/{userId}/private/info`
