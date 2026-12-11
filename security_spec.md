# Security Specification — The Wedding of Anna & Eko

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths are strictly denied (`allow read, write: if false;`).
2. **Zero PII in Public Guestbook**: Documents in `/wishes/{wishId}` store only public display metadata (`guestName`, `relationship`, `attendance`, `guestCount`, `session`, `message`, `visibility`, `authorId`, `createdAt`, optional `updatedAt`). No email addresses, phone numbers, or street addresses are ever stored.
3. **Frictionless Guest Create with Strict Validation**: Guests can submit new RSVPs and wishes directly without signing in (`authorId == 'guest'`), strictly gated by `isValidId(wishId)`, `isValidWishRsvp(incoming())`, server timestamp enforcement (`createdAt == request.time`), and `updatedAt` absence. Signed-in verified users may also submit with `authorId == request.auth.uid` or `'guest'`.
4. **Protected Update & Delete**: Unauthenticated clients CANNOT update or delete any document. Updating or deleting requires `isVerifiedUser()` AND either verified non-guest ownership (`existing().authorId == request.auth.uid && existing().authorId != 'guest'`) or `isAdmin()`.
5. **Immutability & Temporal Integrity**: On create, `createdAt == request.time`. On update, `authorId`, `createdAt`, and `visibility` MUST remain immutable and `updatedAt == request.time`.
6. **Strict Attendance/Session Consistency**: When `attendance == 'tidak_hadir'`, `guestCount` MUST be `0` and `session` MUST be `'tidak_hadir'`. Otherwise, `guestCount` MUST be between `1` and `5` and `session` MUST be one of `'akad'`, `'resepsi'`, or `'keduanya'`.
7. **Query-Enforced Public Reads**: Both `get` and `list` on `/wishes/{wishId}` explicitly verify `resource.data.visibility == 'public'`.
8. **Admin Isolation**: `/admins/{adminId}` is read-only to the matching verified user or bootstrapped host admin (`hidayatullah.ofc@gmail.com` with `email_verified == true`) and forbids all client writes.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Delete**: Anonymous client attempts to delete `/wishes/wish_1` -> DENIED (`isVerifiedUser()` required).
2. **Unverified Email Admin Spoof**: Authenticated user with `email_verified: false` (even with admin email) attempts delete -> DENIED.
3. **Unauthenticated Identity Spoofing (`authorId` != `'guest'`)**: Anonymous client creates `/wishes/wish_2` with `authorId: "user_B"` -> DENIED.
4. **Shadow Field Injection**: Guest attempts to create `/wishes/wish_3` with extra ghost field `isVerified: true` -> DENIED (`hasOnly`).
5. **ID Poisoning**: Guest attempts to create `/wishes/invalid$id!with..spaces` or 200-char document ID -> DENIED (`isValidId`).
6. **Denial-of-Wallet Oversized Message**: Guest sends a 5,000-character `message` string -> DENIED (`size() <= 500`).
7. **Client Timestamp Forgery**: Guest submits backdated `createdAt` instead of `request.time` -> DENIED.
8. **Attendance/GuestCount State Violation**: Guest sets `attendance: "tidak_hadir"` with `guestCount: 4` -> DENIED.
9. **Unauthorized Cross-User / Guest Update**: Anonymous client or `user_B` attempts to update `/wishes/wish_owned_by_guest` -> DENIED.
10. **Immutable Field Tampering**: Owner `user_A` attempts to change `createdAt` or `authorId` during an update -> DENIED (`affectedKeys().hasOnly(...)` + immutability guard).
11. **Value Poisoning on Update**: Owner `user_A` attempts to update whitelisted `guestCount` to `99` (out of range) -> DENIED (`isValidWishRsvp`).
12. **Privilege Escalation on `/admins`**: Regular user attempts to create `/admins/<their_uid>` with `{ role: "admin" }` -> DENIED (`allow write: if false`).
