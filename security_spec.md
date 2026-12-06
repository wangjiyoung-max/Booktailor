# Booktailor Firestore Security Specification

## 1. Data Invariants
1. **User Profile Privacy (PII Isolation)**: `/users/{userId}` contains `email`, `phone`, and `defaultAddress` (PII). Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may `get`, `create`, or `update` their own profile. List queries on `/users` are completely denied. All personal info and reading preference fields have explicit type, enum, and `.size()` bounds.
2. **Bookshelf & Reading History Ownership**: `/users/{userId}/bookshelf/{bookId}` documents require an existing parent `/users/{userId}` document, must enforce `uid == request.auth.uid`, and restrict `status` strictly to `'saved' | 'reading' | 'completed'`.
3. **Reading Notes & Orders Ownership**: `/users/{userId}/notes/{noteId}` and `/users/{userId}/orders/{orderId}` require parent profile existence, enforce `uid == request.auth.uid`, and validate all string bounds and array limits.
4. **Book Reviews Integrity**: `/reviews/{reviewId}` enforces `isValidId(reviewId)` and `uid == request.auth.uid` so authenticated users can post multiple reviews per book, verifies `rating` in `[1, 5]`, enforces `comment` length `2..400`, forbids PII (`email`) in public reviews, and restricts `update`/`delete` strictly to the review's original author.
5. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`; `createdAt` and `uid` are immutable on update.
6. **Book Likes Integrity**: `/bookLikes/{likeId}` enforces deterministic composite ID `${bookId}_${request.auth.uid}`, forbids PII, disables updates (`allow update: if false`), and restricts `create`/`delete` strictly to the verified owner (`uid == request.auth.uid`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated profile write**: `{ uid: "user1", ... }` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Cross-user profile read**: User A calls `get(/users/userB)` -> `PERMISSION_DENIED`.
3. **Users collection scraping**: Authenticated user calls `list(/users)` -> `PERMISSION_DENIED`.
4. **Shadow field injection on profile**: `{ ..., isAdmin: true }` -> `PERMISSION_DENIED` (`hasOnly` check).
5. **Unverified email write**: `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
6. **Spoofed timestamp on create**: `{ ..., createdAt: "2020-01-01T00:00:00Z" }` -> `PERMISSION_DENIED`.
7. **Immutable `createdAt` mutation**: Update `/users/userA` changing `createdAt` -> `PERMISSION_DENIED`.
8. **Invalid bookshelf status**: `{ ..., status: "pirated" }` -> `PERMISSION_DENIED`.
9. **Oversized ID poisoning**: Document ID of 500 characters or containing `/` -> `PERMISSION_DENIED` (`isValidId`).
10. **Out-of-range review rating**: `{ ..., bookId: "almond", rating: 99 }` -> `PERMISSION_DENIED`.
11. **Review UID / ID spoofing**: Writing `/reviews/rev_1` with `{ uid: "userB", ... }` or invalid `reviewId` -> `PERMISSION_DENIED`.
12. **Review hijacking**: User B updating or deleting User A's `/reviews/{reviewId}` -> `PERMISSION_DENIED`.
