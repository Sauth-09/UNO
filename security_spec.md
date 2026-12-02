# Security Specification & Payload-First TDD

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated owner (`request.auth.uid == userId`), never contains PII (`email`, `phone`), and enforces strict `createdAt == request.time` immutability.
2. A `GameRoom` at `/rooms/{roomId}` must have a 6-character uppercase alphanumeric `roomId` matching its document ID, `hostUid == request.auth.uid` on creation, `status == 'waiting'` on creation, and `maxPlayers` between 2 and 4.
3. Once a `GameRoom` reaches `status == 'finished'`, it is terminally locked against all subsequent updates (Terminal State Locking).
4. Room `list` queries are strictly bound to `request.auth.uid in resource.data.playerUids` (no blanket reads).
5. A `RematchLink` at `/rematches/{roomId}` can only be created by the `hostUid` of an existing, `finished` `/rooms/{roomId}`, and the target `nextRoomId` must already exist.

## 2. The "Dirty Dozen" Attack Payloads
1. **Identity Spoofing on User Create**: Creating `/users/userA` while authenticated as `userB` -> `PERMISSION_DENIED`.
2. **Ghost Field Injection on User Create**: Creating `/users/userA` with an extra `isAdmin: true` shadow field -> `PERMISSION_DENIED`.
3. **Cross-User Profile Read**: Reading `/users/userA` while authenticated as `userB` -> `PERMISSION_DENIED`.
4. **User List Scraping**: Querying `collection(db, 'users')` -> `PERMISSION_DENIED`.
5. **Fake Room Host Creation**: Creating `/rooms/ABC123` with `hostUid: 'victimUid'` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Creating `/rooms/invalid_1500_char_id` -> `PERMISSION_DENIED`.
7. **State Shortcutting on Room Create**: Creating `/rooms/ABC123` directly with `status: 'playing'` or `status: 'finished'` -> `PERMISSION_DENIED`.
8. **Shadow Field on Room Join**: Updating `/rooms/ABC123` to join while also mutating `hostUid` or `hands` -> `PERMISSION_DENIED`.
9. **Non-Host Starting Game**: A guest updating `status` from `'waiting'` to `'playing'` -> `PERMISSION_DENIED`.
10. **Terminal State Mutation**: Updating any field on a room after `status == 'finished'` -> `PERMISSION_DENIED`.
11. **Outsider Turn Hijack**: A non-participant (`!(uid in existing().playerUids)`) updating `hands` or `discardPile` while `status == 'playing'` -> `PERMISSION_DENIED`.
12. **Blanket Room List Scraping**: Querying `collection(db, 'rooms')` without `where('playerUids', 'array-contains', uid)` -> `PERMISSION_DENIED`.
