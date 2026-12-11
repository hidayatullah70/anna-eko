# Security Specification — The Wedding of Anna & Eko

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths are strictly denied (`allow read, write: if false;`).
2. **Zero PII in Public Guestbook**: Documents in `/wishes/{wishId}` store only public display metadata (`guestName`, `relationship`, `attendance`, `guestCount`, `session`, `message`, `visibility`, `authorId`, `createdAt`, optional `updatedAt`). No email addresses, phone numbers, or street addresses are ever stored.
3. **Authenticated & Verified Writes**: Creating, updating, or deleting a document in `/wishes/{wishId}` requires an authenticated user with `request.auth.token.email_verified == true`.
4. **Author Ownership & Immutability**: On create, `authorId` MUST equal `request.auth.uid`, `createdAt` MUST equal `request.time`, and `updatedAt` MUST NOT be present. On update, `authorId` and `createdAt` MUST remain immutable and `updatedAt` MUST equal `request.time`.
5. **Strict Attendance/Session Consistency**: When `attendance == 'tidak_hadir'`, `guestCount` MUST be `0` and `session` MUST be `'tidak_hadir'`. Otherwise, `guestCount` MUST be between `1` and `5` and `session` MUST be one of `'akad'`, `'resepsi'`, or `'keduanya'`.
6. **Query-Enforced Public Reads**: Both `get` and `list` on `/wishes/{wishId}` explicitly verify `resource.data.visibility == 'public'`.
7. **Admin Isolation**: `/admins/{adminId}` is read-only to the matching verified user or bootstrapped host admin (`hidayatullah.ofc@gmail.com` with `email_verified == true`) and forbids all client writes.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Anonymous client creates `/wishes/wish_1` with valid fields -> DENIED (`request.auth == null`).
2. **Unverified Email Spoof**: Authenticated user with `email_verified: false` (even with admin email) attempts create/delete -> DENIED.
3. **Identity Spoofing (`authorId` mismatch)**: User `uid_A` attempts to create `/wishes/wish_2` with `authorId: "uid_B"` -> DENIED.
4. **Shadow Field Injection**: Valid user attempts to create `/wishes/wish_3` with extra ghost field `isAdmin: true` -> DENIED (`hasOnly`).
5. **ID Poisoning**: Valid user attempts to create `/wishes/invalid$id!with..spaces` or 200-char document ID -> DENIED (`isValidId`).
6. **Denial-of-Wallet Oversized Message**: Valid user sends a 5,000-character `message` string -> DENIED (`size() <= 500`).
7. **Client Timestamp Forgery**: Valid user submits backdated `createdAt` instead of `request.time` -> DENIED.
8. **Attendance/GuestCount State Violation**: Valid user sets `attendance: "tidak_hadir"` with `guestCount: 4` -> DENIED.
9. **Unauthorized Cross-User Update**: User `uid_B` attempts to update `/wishes/wish_owned_by_A` -> DENIED.
10. **Immutable Field Tampering**: Owner `uid_A` attempts to change `createdAt` or `authorId` during an update -> DENIED (`affectedKeys().hasOnly(...)` + immutability guard).
11. **Value Poisoning on Update**: Owner `uid_A` attempts to update whitelisted `guestCount` to `"unlimited"` (wrong type) or `99` (out of range) -> DENIED (`isValidWish`).
12. **Privilege Escalation on `/admins`**: Regular user attempts to create `/admins/<their_uid>` with `{ role: "admin" }` -> DENIED (`allow write: if false`).
