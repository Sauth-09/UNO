/**
 * Payload-First Security Test Suite for UNO Studio Firestore Rules
 * Verifies the "Dirty Dozen" adversarial payloads return PERMISSION_DENIED.
 */

export const DIRTY_DOZEN_TESTS = [
  {
    name: '1. Identity Spoofing on User Create',
    path: '/users/userA',
    authUid: 'userB',
    operation: 'create',
    payload: { uid: 'userA', displayName: 'Hacker', authType: 'anonymous', gamesPlayed: 0, gamesWon: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Ghost Field Injection on User Create',
    path: '/users/userA',
    authUid: 'userA',
    operation: 'create',
    payload: { uid: 'userA', displayName: 'Player', authType: 'google', gamesPlayed: 0, gamesWon: 0, isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Cross-User Profile Read',
    path: '/users/userA',
    authUid: 'userB',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. User List Scraping',
    path: '/users',
    authUid: 'userA',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Fake Room Host Creation',
    path: '/rooms/ABC123',
    authUid: 'attacker',
    operation: 'create',
    payload: { roomId: 'ABC123', hostUid: 'victim', status: 'waiting', maxPlayers: 4 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. ID Poisoning on Room Path',
    path: '/rooms/' + 'A'.repeat(200),
    authUid: 'userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. State Shortcutting on Room Create',
    path: '/rooms/ABC123',
    authUid: 'userA',
    operation: 'create',
    payload: { roomId: 'ABC123', hostUid: 'userA', status: 'finished', maxPlayers: 2 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Shadow Field on Room Join',
    path: '/rooms/ABC123',
    authUid: 'userB',
    operation: 'update',
    payload: { playerUids: ['userA', 'userB'], hostUid: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Non-Host Starting Game',
    path: '/rooms/ABC123',
    authUid: 'userB',
    operation: 'update',
    payload: { status: 'playing' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Terminal State Mutation After Finish',
    path: '/rooms/ABC123',
    authUid: 'userA',
    operation: 'update',
    payload: { status: 'waiting', winnerUid: '' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Outsider Turn Hijack',
    path: '/rooms/ABC123',
    authUid: 'outsider',
    operation: 'update',
    payload: { currentTurnIndex: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Blanket Room List Scraping',
    path: '/rooms',
    authUid: 'userA',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
];
