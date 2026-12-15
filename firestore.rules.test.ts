/**
 * Phase 0 Security Rules Verification Spec (Dirty Dozen Adversarial Suite)
 * Validates all 12 attack vectors for National Railway Portal collections.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: 'users' | 'railwayQueries' | 'savedTrips';
  operation: 'create' | 'get' | 'list' | 'update' | 'delete';
  actorUid: string | null;
  emailVerified: boolean;
  docId: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Query Create',
    collection: 'railwayQueries',
    operation: 'create',
    actorUid: null,
    emailVerified: false,
    docId: 'q_unauth',
    payload: { ownerId: 'userA', queryText: 'Train status?' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Trip Create',
    collection: 'savedTrips',
    operation: 'create',
    actorUid: 'userA',
    emailVerified: false,
    docId: 't_unverified',
    payload: { ownerId: 'userA', trainNumber: '12951' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity Spoofing on Query Create',
    collection: 'railwayQueries',
    operation: 'create',
    actorUid: 'userA',
    emailVerified: true,
    docId: 'q_spoof',
    payload: { ownerId: 'userB', queryText: 'Refund policy?' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Saved Trip',
    collection: 'savedTrips',
    operation: 'create',
    actorUid: 'userA',
    emailVerified: true,
    docId: 't_shadow',
    payload: { ownerId: 'userA', trainNumber: '12951', isStaff: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-Tenant Profile Read',
    collection: 'users',
    operation: 'get',
    actorUid: 'userA',
    emailVerified: true,
    docId: 'userB',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Blanket List Scraping on Queries',
    collection: 'railwayQueries',
    operation: 'list',
    actorUid: 'userA',
    emailVerified: true,
    docId: '*',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Owner Reassignment on Trip Update',
    collection: 'savedTrips',
    operation: 'update',
    actorUid: 'userA',
    emailVerified: true,
    docId: 't_owned_A',
    payload: { ownerId: 'userB' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'CreatedAt Tampering on Trip Update',
    collection: 'savedTrips',
    operation: 'update',
    actorUid: 'userA',
    emailVerified: true,
    docId: 't_owned_A',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-Forged Timestamp on Query Create',
    collection: 'railwayQueries',
    operation: 'create',
    actorUid: 'userA',
    emailVerified: true,
    docId: 'q_time',
    payload: { ownerId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Path ID Poisoning',
    collection: 'savedTrips',
    operation: 'create',
    actorUid: 'userA',
    emailVerified: true,
    docId: 'bad$id!_'.repeat(30),
    payload: { ownerId: 'userA', trainNumber: '12951' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Invalid Enum Category & Train Regex Poisoning',
    collection: 'railwayQueries',
    operation: 'create',
    actorUid: 'userA',
    emailVerified: true,
    docId: 'q_enum',
    payload: { ownerId: 'userA', category: 'invalid_dept' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Resource Exhaustion String Payload',
    collection: 'railwayQueries',
    operation: 'create',
    actorUid: 'userA',
    emailVerified: true,
    docId: 'q_dos',
    payload: { ownerId: 'userA', queryText: 'x'.repeat(20000) },
    expectedResult: 'PERMISSION_DENIED',
  },
];
