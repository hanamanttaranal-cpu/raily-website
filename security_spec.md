# Security Specification: National Railway Portal

## 1. Data Invariants
1. **Owner-Isolated Profiles (`/users/{userId}`)**: Only the authenticated, email-verified passenger whose `request.auth.uid == userId` may read, create, or update their profile.
2. **Owner-Isolated AI Query Transcripts (`/railwayQueries/{queryId}`)**: Every query document must have `ownerId == request.auth.uid`. Queries are immutable logs (create, read, list, delete by owner only).
3. **Owner-Isolated Saved Trips (`/savedTrips/{tripId}`)**: Every saved train route belongs strictly to `ownerId == request.auth.uid`, with immutable `ownerId` and `createdAt`.
4. **Volumetric & Type Safety**: Strict field allowlists (`hasAll` + `hasOnly`), string length bounds, enum allowlists for `category`, regex validation on IDs and `trainNumber`, and server-enforced `request.time` timestamps.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated create on `/railwayQueries/q_1` -> Denied.
2. Unverified email write on `/savedTrips/t_1` -> Denied.
3. Identity spoofing (`ownerId: "otherUser"`) on `/railwayQueries/q_2` -> Denied.
4. Shadow field injection (`isStaff: true`) on `/savedTrips/t_2` -> Denied.
5. Cross-tenant profile read on `/users/userB` -> Denied.
6. Blanket list scraping on `/railwayQueries` without owner filter -> Denied.
7. Owner reassignment on `/savedTrips/t_1` update -> Denied.
8. `createdAt` tampering on `/savedTrips/t_1` update -> Denied.
9. Client-forged timestamp on `/railwayQueries/q_3` create -> Denied.
10. Path ID poisoning (`bad$id` or >128 chars) on `/savedTrips` -> Denied.
11. Invalid category enum (`"hacker_dept"`) or invalid `trainNumber` regex on create -> Denied.
12. 20KB string exhaustion attack on `queryText` (>1500 chars) -> Denied.
