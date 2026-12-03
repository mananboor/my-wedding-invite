# Security Specification — Wedding Pass & Verification System

## 1. Data Invariants
1. **Default Deny**: Any path not explicitly matched is denied for all reads and writes.
2. **Verified Host Admin**: Administrative operations (listing all passes, checking in guests at the venue gate, revoking passes, moderating wishes, changing wedding settings, toggling invite-only mode) require `request.auth != null`, `request.auth.token.email_verified == true`, and either the verified host email (`mananboor123@gmail.com`) or an explicit `/admins/{uid}` record.
3. **Pass Integrity & Anti-Forgery**:
   - Every pass ID must be high-entropy (`14..64` alphanumeric/underscore/hyphen characters) and equal `incoming().passId`.
   - `passes` collection listing (`list`) is strictly restricted to the authenticated host admin (`isAdmin()`), preventing enumeration or scraping of guest passes.
   - Guests creating a self-RSVP pass cannot self-mark `checkedIn: true`, cannot set `source: 'host'`, cannot set `status: 'revoked'`, and cannot spoof `createdAt` or `updatedAt` (must equal `request.time`).
   - Only `isAdmin()` can `update` or `delete` any pass (e.g., marking `checkedIn: true` at the door).
   - If the host enables `requireOfficialInvite: true` in `/settings/wedding`, guest self-creation of passes is blocked at the rule layer.
4. **Guestbook Isolation**: `wishes` contain zero PII (no phone numbers, emails, or addresses) and `list` queries explicitly enforce `resource.data.approved == true` for public reads.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Pass Self Check-In Spoof**: Guest creates `/passes/MN_abcdefghijklmnop` with `checkedIn: true`.
2. **Host-Issued Badge Spoof**: Guest creates `/passes/MN_abcdefghijklmnop` with `source: 'host'`.
3. **Ghost Field Injection**: Guest creates `/passes/MN_abcdefghijklmnop` with extra field `isVip: true`.
4. **Seat Count Overflow**: Guest creates pass with `guestsCount: 99`.
5. **Short/Guessable Pass ID**: Guest creates `/passes/MN-1234` (length < 14).
6. **Timestamp Spoofing**: Guest creates pass with `createdAt` set to a past client timestamp instead of `request.time`.
7. **Unauthorized Gate Check-In Update**: Unauthenticated or non-admin user attempts `update` on `/passes/MN_abcdefghijklmnop` to set `checkedIn: true`.
8. **Guest Pass Enumeration**: Non-admin user calls `list` (`getDocs(collection(db, 'passes'))`) to scrape all passes.
9. **Closed-Invite Bypass**: Guest attempts `create` on `/passes/...` when `settings/wedding.requireOfficialInvite == true`.
10. **Settings Hijack**: Non-admin user attempts `update` on `/settings/wedding` to change `venueName` or `mapsUrl`.
11. **Unverified Admin Email Spoof**: Signed-in user with matching email claim but `email_verified: false` attempts admin action.
12. **Unapproved Wish List Scrape**: Non-admin queries `/wishes` without filtering `approved == true`.
