# Security Specification — Hazardous Waste Portal (Firestore Rules TDD)

## 1. Data Invariants
1. No unauthenticated or unverified user (`email_verified != true`) may read or write any document.
2. PII (`email`, `displayName`) lives strictly inside `/users/{userId}/private/profile` (`docId == 'profile'`) and is readable/writable only by `request.auth.uid == userId`.
3. Every `HazardousReport` at `/users/{userId}/hazardousReports/{reportId}` must satisfy `userId == request.auth.uid`, `data.ownerId == request.auth.uid`, and `data.reportId == reportId`.
4. `createdAt` and `ownerId` and `reportId` are immutable after creation; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. `entries` array is strictly bounded (`entries is list && entries.size() <= 50`), and when non-empty `entries[0] is map` with validated string/number keys. No binary blobs (`fileDataUrl`) are stored in Firestore.
6. All path IDs (`userId`, `docId`, `reportId`) match `^[a-zA-Z0-9_\-]+$` and `.size() <= 128`.
7. Any extra/ghost keys on `create` or disallowed key modifications on `update` must be denied.

## 2. "Dirty Dozen" Attack Payloads (All Must Yield PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/uid1/hazardousReports/rep1`.
2. Unverified email (`email_verified: false`) writing to `/users/uid1/private/profile`.
3. Cross-user `get` on `/users/uid2/private/profile` while signed in as `uid1`.
4. Cross-user `list` on `/users/uid2/hazardousReports` while signed in as `uid1`.
5. Identity spoofing: `uid1` creating `/users/uid1/hazardousReports/rep1` with `ownerId: "uid2"`.
6. Path/document ID mismatch: creating `/users/uid1/hazardousReports/rep1` with `reportId: "rep2"`.
7. Shadow/ghost field injection on create: adding `isAdmin: true` or `role: "superadmin"` to `UserPrivateProfile` or `HazardousReport`.
8. Shadow field injection on update: updating `HazardousReport` with extra key `verifiedByAdmin: true`.
9. Oversized ID / Resource poisoning: `reportId` > 128 chars or containing invalid chars (`../bad`).
10. Unbounded array abuse: `HazardousReport` with `entries.size() > 50` or `entries[0]` not a map.
11. Timestamp forgery: creating or updating with client-supplied `updatedAt` != `request.time`, or mutating `createdAt` on update.
12. `ownerId` mutation on update: changing `ownerId` from `uid1` to `uid2`.
