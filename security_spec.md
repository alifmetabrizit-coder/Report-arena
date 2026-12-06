# Security Specification (Phase 0)

## 1. Data Invariants
1. **Verified Authentication Gate**: Every collection read or write requires `request.auth != null && request.auth.token.email_verified == true`.
2. **Ownership & Admin RBAC**:
   - `reports/{reportId}`: Only signed-in, email-verified users may create a report where `createdByUid == request.auth.uid` and `createdAt == request.time`. Only the creator or an Admin (`alifmetabrizit@gmail.com` or `/admins/{uid}`) may update or delete a report; `createdByUid` and `createdAt` remain immutable.
   - `profiles/{profileId}`: Only signed-in, email-verified users may create a profile where `updatedByUid == request.auth.uid` and `(ownerUid == '' || ownerUid == request.auth.uid)` and `createdAt == request.time && updatedAt == request.time`. Updates require either `isAdmin()` or `(existing().ownerUid == request.auth.uid || existing().ownerUid == '')`, keeping `createdAt` immutable and setting `updatedAt == request.time`.
   - `settings/app`: Readable by any verified team member; writable ONLY by `isAdmin()`.
   - `admin_config/pin`: Readable and writable ONLY by `isAdmin()` so PIN hashes are never exposed to non-admins.
   - `admins/{adminUid}`: Readable by the matching user or an admin; writable ONLY by `isAdmin()`.
3. **Strict Numeric & String Bounds**: All counters (`0..999999`), names (`1..40`), notes (`<= 300`), report dates (`YYYY-MM-DD`), avatars (`<= 200000` chars data-URL or empty), and doc IDs (`^[a-zA-Z0-9_-]+$`, `<= 128`) are enforced on every create and update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated read/write** (`request.auth == null`) -> `PERMISSION_DENIED`.
2. **Unverified email write** (`email_verified == false`) -> `PERMISSION_DENIED`.
3. **Spoofed report creator** (`createdByUid != request.auth.uid`) -> `PERMISSION_DENIED`.
4. **Shadow/Ghost field injection** (extra `isAdmin: true` field on report/profile) -> `PERMISSION_DENIED`.
5. **Backdated/Spoofed timestamp** (`createdAt` != `request.time`) -> `PERMISSION_DENIED`.
6. **Immutable `createdAt` mutation on update** -> `PERMISSION_DENIED`.
7. **Non-admin deleting another member's report** -> `PERMISSION_DENIED`.
8. **Non-admin changing daily targets** (`/settings/app` write by non-admin) -> `PERMISSION_DENIED`.
9. **Non-admin reading PIN hash** (`/admin_config/pin` read by non-admin) -> `PERMISSION_DENIED`.
10. **Self-escalation to `/admins/{uid}`** (non-admin creating their own admin record) -> `PERMISSION_DENIED`.
11. **Oversized avatar / ID poisoning** (`profileId` > 128 chars or invalid chars, or avatar > 200KB) -> `PERMISSION_DENIED`.
12. **Negative/float/overflow metric poisoning** (`totalLead: -5` or `9999999`) -> `PERMISSION_DENIED`.
