# Security Specification: Snake Game Global Leaderboard

## 1. Data Invariants
1. **Zero PII**: Leaderboard entries at `/leaderboard/{userId}` contain ONLY public arcade telemetry (`uid`, `playerName`, `score`, `level`, `maxCombo`, `specialFoodsEaten`, `difficulty`, `skinId`, `createdAt`, `updatedAt`). Emails, phone numbers, and auth tokens are never stored.
2. **Strict Ownership**: Only an authenticated, email-verified user (`request.auth.uid == userId`) can create, update, or delete their own `/leaderboard/{userId}` document.
3. **Monotonic High Score & Immutable Identity**: On update, `uid` and `createdAt` are strictly immutable, and `score` cannot be spoofed outside `[0, 1000000]` nor lowered below existing best (`incoming().score >= existing().score`).
4. **Server Temporal Integrity**: Both `createdAt` (on create) and `updatedAt` (on create & update) must equal `request.time`.
5. **Strict Key Allowlist**: Extra/shadow fields are rejected on both create and update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Create**: Creating `/leaderboard/user1` with `request.auth == null`.
2. **Unverified Email Create**: Creating `/leaderboard/user1` when `request.auth.token.email_verified == false`.
3. **Identity Spoofing (Path Mismatch)**: User `alice` creating `/leaderboard/bob` with `uid: "bob"`.
4. **Identity Spoofing (Field Mismatch)**: User `alice` creating `/leaderboard/alice` with `uid: "bob"`.
5. **Shadow/Ghost Field Injection**: User `alice` creating `/leaderboard/alice` with extra field `isAdmin: true`.
6. **Oversized Player Name (Resource Poisoning)**: `playerName` longer than 24 chars (e.g. 500 chars).
7. **Invalid Path ID Poisoning**: Document ID containing invalid characters or exceeding 128 chars.
8. **Score Type / Bounds Poisoning**: `score: "999999"` (string) or `score: -50` or `score: 999999999`.
9. **Invalid Difficulty Enum**: `difficulty: "GODMODE"`.
10. **Client-Spoofed Timestamp**: `createdAt` or `updatedAt` != `request.time`.
11. **Mutating Immutable `createdAt` / `uid` on Update**: Attempting to alter `createdAt` or `uid` via `affectedKeys`.
12. **PII / Unsecured Collection Write**: Writing to `/users/alice/private` or any undeclared collection (blocked by global default-deny).
