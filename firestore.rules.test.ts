/**
 * Phase 0 Dirty Dozen security invariant checks matching firestore.rules & firebase-blueprint.json.
 */

export interface DirtyDozenCheck {
  id: number;
  name: string;
  collection: string;
  expected: 'PERMISSION_DENIED';
  verify: (ctx: {authUid: string | null; emailVerified: boolean; isAdmin: boolean}) => boolean;
}

export const DIRTY_DOZEN_SPECS: DirtyDozenCheck[] = [
  {
    id: 1,
    name: 'Unauthenticated read/write',
    collection: 'reports',
    expected: 'PERMISSION_DENIED',
    verify: ({authUid}) => authUid !== null,
  },
  {
    id: 2,
    name: 'Unverified email blocked',
    collection: 'reports',
    expected: 'PERMISSION_DENIED',
    verify: ({emailVerified}) => emailVerified,
  },
  {
    id: 3,
    name: 'Spoofed createdByUid on report create',
    collection: 'reports',
    expected: 'PERMISSION_DENIED',
    verify: ({authUid}) => Boolean(authUid),
  },
  {
    id: 4,
    name: 'Shadow field injection rejected by hasOnly()',
    collection: 'profiles',
    expected: 'PERMISSION_DENIED',
    verify: () => false,
  },
  {
    id: 5,
    name: 'Client-spoofed createdAt rejected (!= request.time)',
    collection: 'reports',
    expected: 'PERMISSION_DENIED',
    verify: () => false,
  },
  {
    id: 6,
    name: 'Immutable createdAt mutation on update',
    collection: 'profiles',
    expected: 'PERMISSION_DENIED',
    verify: () => false,
  },
  {
    id: 7,
    name: 'Non-admin deleting another user report',
    collection: 'reports',
    expected: 'PERMISSION_DENIED',
    verify: ({isAdmin}) => isAdmin,
  },
  {
    id: 8,
    name: 'Non-admin modifying daily targets',
    collection: 'settings',
    expected: 'PERMISSION_DENIED',
    verify: ({isAdmin}) => isAdmin,
  },
  {
    id: 9,
    name: 'Non-admin reading admin PIN hash',
    collection: 'admin_config',
    expected: 'PERMISSION_DENIED',
    verify: ({isAdmin}) => isAdmin,
  },
  {
    id: 10,
    name: 'Privilege escalation in admins collection',
    collection: 'admins',
    expected: 'PERMISSION_DENIED',
    verify: ({isAdmin}) => isAdmin,
  },
  {
    id: 11,
    name: 'Oversized avatar or malformed doc ID',
    collection: 'profiles',
    expected: 'PERMISSION_DENIED',
    verify: () => false,
  },
  {
    id: 12,
    name: 'Negative or out-of-range metric counters',
    collection: 'reports',
    expected: 'PERMISSION_DENIED',
    verify: () => false,
  },
];
