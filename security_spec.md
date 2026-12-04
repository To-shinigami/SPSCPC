# SPSC Photography Club — Firestore Security Specification

## 1. Data Invariants

1. **Verified Identity**: All write operations require an authenticated Firebase user with `request.auth.token.email_verified == true`.
2. **Admin Exclusivity**: Only `tashinah123@gmail.com` with `email_verified == true` has admin privileges (`isAdmin()`). Self-assigning `role: "admin"` is forbidden for non-admin accounts.
3. **PII Isolation**: User email addresses reside exclusively in `/users/{userId}` and are readable only by the account owner or `isAdmin()`. Public club directory entries live in `/memberProfiles/{userId}` with zero email or private contact fields.
4. **Atomic Voting Consistency**: A user may cast at most one vote per media item via deterministic document ID `${mediaId}__${userId}` in `/votes/{voteId}`. Creating a vote requires parent `/media/{mediaId}` to exist and increment `voteCount` by exactly `+1` in the same atomic batch; deleting a vote requires decrementing `voteCount` by exactly `-1` (unless the parent media document is deleted in the same batch or removed by admin).
5. **Immutable Provenance**: `authorUid`, `mediaUrl`, `mediaFilename`, `mediaType`, and `createdAt` on `/media/{mediaId}` cannot be forged or modified after creation.
6. **Strict Schema & Volumetric Bounds**: Every document enforces exact allowed/required keys (`hasAll` + `hasOnly`), type checks, regex guards on IDs and `/uploads/...` URLs, string length limits matching `firebase-blueprint.json`, and server timestamp verification (`request.time`).

## 2. The Dirty Dozen Adversarial Payloads

1. **Self-Assigned Admin Privilege Escalation** (`CREATE /users/attackerUid`): `{ "uid": "attackerUid", "role": "admin", ... }` as non-admin -> MUST DENY.
2. **Email Spoofing Without Verification** (`GET /users/otherUid`): `email: "tashinah123@gmail.com", email_verified: false` -> MUST DENY.
3. **PII Cross-User Scraping** (`GET /users/victimUid` or `LIST /users`): authenticated non-admin member -> MUST DENY.
4. **Shadow Field Injection** (`CREATE /media/m1`): valid media payload plus `"isVerified": true` -> MUST DENY.
5. **Pre-Inflated Vote Count on Upload** (`CREATE /media/m2`): valid media payload with `"voteCount": 999` or `"isWeeklyWinner": true` -> MUST DENY.
6. **Desynchronized Vote Inflation** (`UPDATE /media/m1`): `{ "voteCount": 10 }` without creating `/votes/m1__uid` in the same atomic batch -> MUST DENY.
7. **Orphan Vote Creation** (`CREATE /votes/nonexistent__uid`): referencing a non-existent `mediaId` or without incrementing parent `voteCount` -> MUST DENY.
8. **Duplicate / Spoofed Vote Key** (`CREATE /votes/m1__victimUid`): authenticated as `attackerUid` -> MUST DENY.
9. **Unauthorized Winner Declaration** (`UPDATE /clubSettings/spotlight` or `UPDATE /media/m1` setting `isWeeklyWinner: true`): non-admin member -> MUST DENY.
10. **Client Timestamp Forgery** (`CREATE /media/m3`): `createdAt` set to past/future client timestamp instead of `request.time` -> MUST DENY.
11. **Path/URL Injection & Oversized String** (`CREATE /media/m4`): `mediaUrl: "javascript:alert(1)"` or 2000-char title -> MUST DENY.
12. **Unauthorized Media Deletion** (`DELETE /media/victimMediaId`): non-owner, non-admin member -> MUST DENY.
