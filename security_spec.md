# Somnara Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: A `UserProfile` at `/users/{userId}` can only be read, created, or updated by the authenticated, email-verified user whose `request.auth.uid == userId`. No user can list `/users`.
2. **Master Gate Subcollection Integrity**: A `SleepEntry` at `/users/{userId}/entries/{entryId}` cannot be created or updated unless the parent `/users/{userId}` profile exists and `request.auth.uid == userId`.
3. **Immutable Identity & Creation Timestamps**: `uid` / `userId` and `createdAt` cannot be modified after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. **Strict Payload Boundaries**: Every string field is length-bounded (`notes <= 1000`, `displayName <= 100`, `email <= 254`, `photoURL <= 500`), numeric sleep metrics are range-checked (`quality` and `energy` 1–10, `durationMinutes` 1–1440, `latencyMinutes` 0–600, `wakeups` 0–50), `factors` is bounded (`size() <= 8`) and restricted to the 8 valid factor keys, and unknown shadow keys are rejected via `hasAll` / `hasOnly` and `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/alice/entries/e1` with `auth = null`.
2. **Cross-User Profile Read (PII Leak)**: `GET /users/alice` authenticated as `bob`.
3. **Cross-User Entry Write (Identity Spoofing)**: `CREATE /users/alice/entries/e1` authenticated as `bob` with `userId: "bob"`.
4. **UID Mismatch in Payload**: `CREATE /users/bob/entries/e1` authenticated as `bob` with `userId: "alice"`.
5. **Unverified Email Write**: `CREATE /users/bob/entries/e1` authenticated as `bob` with `email_verified: false`.
6. **Shadow / Ghost Field Injection**: `CREATE /users/bob/entries/e1` with extra key `isAdmin: true`.
7. **Orphaned Subcollection Write**: `CREATE /users/bob/entries/e1` when `/users/bob` does not exist.
8. **Malformed Document ID Poisoning**: `CREATE /users/bob/entries/bad$id..` failing `isValidId()`.
9. **Oversized Notes DoW Attack**: `CREATE /users/bob/entries/e1` with `notes` > 1000 chars.
10. **Invalid Factor Enumeration**: `CREATE /users/bob/entries/e1` with `factors: ["unknown_hack"]`.
11. **Client Timestamp Forgery**: `CREATE /users/bob/entries/e1` with `createdAt` != `request.time`.
12. **Immutable Field Tampering on Update**: `UPDATE /users/bob/entries/e1` modifying `userId` or `createdAt`.
