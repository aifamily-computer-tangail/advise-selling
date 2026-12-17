# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any unmatched Firestore path denies all reads and writes.
2. **Paywall Content Isolation**: `lockedContent` is stored exclusively at `/posts/{postId}/premium/content` and can NEVER be read unless `isAdmin()`, the parent post is free (`isPaywalled == false`), or the signed-in reader owns a `completed` purchase at `/purchases/{uid}_{postId}`.
3. **Purchase Integrity**: Every purchase document ID must equal `{request.auth.uid}_{postId}`, `amountBdt` must strictly equal the target post's `priceBdt`, `method` must be `'bkash'` or `'rocket'`, `senderPhone` must match `^01[3-9][0-9]{8}$`, and `trxId` must match `^[A-Za-z0-9]{6,20}$`.
4. **PII Isolation**: Purchases contain `userEmail` and `senderPhone`; `get` and `list` are strictly scoped to `resource.data.userId == request.auth.uid || isAdmin()`.
5. **Admin Verification**: Admin privileges require `request.auth.token.email_verified == true` for the bootstrapped admin email (`aifamily.computer.tangail@gmail.com`) or membership in `/admins/{uid}`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must strictly equal `request.time`, and `createdAt` is immutable on updates.

## 2. The "Dirty Dozen" Malicious Payloads
1. **Shadow Field Injection on Purchase**: Creating `/purchases/{uid}_{postId}` with an extra `"isFreeOverride": true` key -> Rejected by `keys().hasOnly(...)`.
2. **Price Tampering on Purchase**: Creating `/purchases/{uid}_{postId}` with `amountBdt: 1` when post `priceBdt: 120` -> Rejected by `amountBdt == get(.../posts/{postId}).data.priceBdt`.
3. **Foreign UID Spoofing on Purchase**: User A creating `/purchases/userB_post1` with `userId: "userB"` -> Rejected by `purchaseId == request.auth.uid + '_' + incoming().postId` and `incoming().userId == request.auth.uid`.
4. **Unverified Email Spoof as Admin**: Auth token with `email: "aifamily.computer.tangail@gmail.com"` and `email_verified: false` attempting to update `/siteSettings/homepage` -> Rejected by `request.auth.token.email_verified == true`.
5. **Non-Admin Feature Image Tampering**: Authenticated reader updating `/siteSettings/homepage` `featureImageUrl` -> Rejected by `isAdmin()`.
6. **Unpaid Reader Accessing Locked Content**: Reader without `/purchases/{uid}_{postId}` reading `/posts/{postId}/premium/content` on a paywalled post -> Rejected by `hasCompletedPurchase(postId)`.
7. **Refunded Purchase Bypass**: Reader whose `/purchases/{uid}_{postId}` has `status: "refunded"` reading `/posts/{postId}/premium/content` -> Rejected by `status == 'completed'`.
8. **Self-Refund / Status Tampering by Reader**: Reader updating their own `/purchases/{uid}_{postId}` -> Rejected because `update` on `/purchases` is restricted to `isAdmin()`.
9. **Blanket Purchase Scraping**: Reader listing `/purchases` without `where('userId', '==', uid)` -> Rejected by `allow list: if isAdmin() || (isSignedIn() && resource.data.userId == request.auth.uid)`.
10. **Invalid Mobile Number Format**: Creating purchase with `senderPhone: "999999"` -> Rejected by regex `^01[3-9][0-9]{8}$`.
11. **Oversized ID Poisoning**: Creating `/posts/aaaa...(200 chars)` -> Rejected by `isValidId(postId)`.
12. **Client-Forged Timestamp**: Creating `/posts/post-1` with backdated `createdAt` (`!= request.time`) -> Rejected by `incoming().createdAt == request.time`.
