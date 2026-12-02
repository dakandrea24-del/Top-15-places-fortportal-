# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Admin Authority**: Only the bootstrapped admin email (`dakandrea24@gmail.com` with `email_verified == true`) or verified users listed in `/admins/{uid}` can approve, reject, or re-rank paid business listings, or read all inquiries.
2. **Listing Ownership & Anti-Self-Approval**: A verified user creating a `/listings/{listingId}` document must set `ownerUid == request.auth.uid`, `status == 'pending'` (unless admin), `createdAt == request.time`, and `updatedAt == request.time`.
3. **Public Visibility Boundary**: Unauthenticated visitors and general users may only `get` or `list` `/listings/{listingId}` documents whose `status == 'approved'`, preventing exposure of pending/unverified business submissions or private booking inquiries.
4. **PII Isolation**: `/inquiries/{inquiryId}` documents are strictly private to `ownerUid == request.auth.uid` or verified admins.
5. **Path & Size Hardening**: Every document ID must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string/integer field is bounded by strict schema checks matching `firebase-blueprint.json`.

## 2. Dirty Dozen Adversarial Payloads (Must All Fail with PERMISSION_DENIED)
1. **Unauthenticated Listing Create**: Anonymous request writing to `/listings/test-1` -> Denied (`request.auth != null`).
2. **Unverified Email Write**: Auth token with `email_verified: false` creating `/listings/test-2` -> Denied.
3. **Self-Approval Escalation**: Non-admin user creating `/listings/test-3` with `status: "approved"` -> Denied.
4. **Admin Spoofing**: Non-admin user writing `/admins/attackerUid` -> Denied.
5. **Email Claim Spoofing**: Auth token with `email: "dakandrea24@gmail.com"` and `email_verified: false` approving a listing -> Denied.
6. **Shadow Ghost Field Injection**: Creating `/listings/test-4` with extra key `"isVerified": true` -> Denied (`hasOnly`).
7. **Owner Reassignment**: Updating `/listings/test-1` changing `ownerUid` -> Denied (`incoming().ownerUid == existing().ownerUid`).
8. **Timestamp Forgery**: Creating `/listings/test-5` with client-supplied `createdAt` instead of `request.time` -> Denied.
9. **ID Poisoning**: Creating `/listings/bad$id..slash` -> Denied (`isValidId`).
10. **PII Blanket Read on Inquiries**: Non-owner signed-in user calling `get` or `list` on `/inquiries` -> Denied.
11. **Tier / Price Manipulation on Update**: Non-admin owner updating `tier: "sponsor"` or `rank: 1` after submission -> Denied (`affectedKeys().hasOnly`).
12. **Terminal State Bypass**: Owner attempting to edit a `rejected` listing -> Denied.
