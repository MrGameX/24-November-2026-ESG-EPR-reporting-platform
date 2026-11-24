// Verification suite specification for the "Dirty Dozen" Firestore rules test payloads.
// Documents expected DENY / ALLOW assertions against firestore.rules for every collection.

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated access', path: '/users/uid1/hazardousReports/rep1', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified email write', path: '/users/uid1/private/profile', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-user PII profile read', path: '/users/uid2/private/profile', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Cross-user hazardous reports list', path: '/users/uid2/hazardousReports', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Owner UID spoofing on create', path: '/users/uid1/hazardousReports/rep1', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Report ID mismatch on create', path: '/users/uid1/hazardousReports/rep1', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Ghost field isAdmin on create', path: '/users/uid1/private/profile', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Ghost field on update', path: '/users/uid1/hazardousReports/rep1', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Invalid / oversized reportId', path: '/users/uid1/hazardousReports/invalid..id', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Entries list > 50 or invalid item type', path: '/users/uid1/hazardousReports/rep1', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Forged timestamp / mutated createdAt', path: '/users/uid1/hazardousReports/rep1', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Immutable ownerId mutation', path: '/users/uid1/hazardousReports/rep1', expected: 'PERMISSION_DENIED' },
] as const;
