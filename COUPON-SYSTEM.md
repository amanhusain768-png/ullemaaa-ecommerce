# Influencer Coupon & Commission System

## Files
- `coupon-service.js` — all business logic (`window.CouponService`). No UI code.
- `checkout.html` — customer-facing apply/redeem flow (uses `CouponService`).
- `ull-studio-k4m8.html` — admin UI: Coupons section (create/edit, table, search/filter/sort,
  analytics + customer history modal, Influencer Report, CSV/Excel export) and Orders
  cards now show Coupon / Influencer / Discount / Commission when present.

## Firestore collections

### `coupons/{id}`
```
code               string   uppercase, unique
discountType        'percentage' | 'fixed'
discountValue       number
commissionType      'percentage' | 'fixed'
commissionValue     number
status              'active' | 'paused' | 'expired'
startDate           string (YYYY-MM-DD) or ''
expiryDate          string (YYYY-MM-DD) or ''
totalLimit          number (0 = unlimited)
perCustomerLimit    number (0 = unlimited)
influencerName      string
notes               string (internal only)
usageCount          number, server-incremented only
attemptCount        number, incremented on every "Apply" click (drives conversionRate)
createdAt / updatedAt   ISO strings
```

### `couponUsage/{id}` — one doc per successful redemption
```
couponId, couponCode, customerId (=email), customerName, customerEmail,
orderId, orderAmount, discountAmount, commission, usageNumber, date
```

## Required Firestore index
The per-customer limit check queries `couponUsage` on `couponId == X AND customerEmail == Y`.
The first time this runs, Firestore/the browser console will show a "create index" link —
click it once (one-time, ~1 min to build). Everything else in this feature avoids composite
indexes on purpose (sorting is done in JS, matching the existing pattern in this codebase).

## How redemption is atomic
`CouponService.redeemCouponAndPlaceOrder()` pre-generates the order + usage doc refs, then
in **one Firestore transaction**: re-reads the coupon fresh, re-checks status/dates/total-limit,
writes the order, increments `usageCount`, writes the `couponUsage` record. Either all of that
happens or none of it does — two simultaneous checkouts can't both take the "last use" of a
limited coupon.

**Known limitation:** the per-customer limit check happens *before* the transaction (Firestore
transactions can't run queries), so there's a small race window there specifically — acceptable
trade-off for a client-only setup with no backend, and matches what was explicitly agreed on.

## Security — read this before relying on it
There is **no Firebase Auth** anywhere in this project — the admin panel is a password + `sessionStorage`
flag, and both the storefront and the admin panel talk to Firestore with the same public API key,
indistinguishable to Firestore Security Rules. This is the same trust model the rest of this app
already has (orders, config, reviews are all publicly writable today) — this feature doesn't make
that worse, but it also doesn't make coupon data any safer than everything else already deployed.

Concretely: **Firestore rules cannot restrict "coupon create/edit/pause" to admin-only without adding
Firebase Auth**, because there's no signed-in identity to check. If you want that gap closed, the
smallest fix is adding Firebase Auth (email/password) just for the admin panel and gating rules on
`request.auth.uid == '<your admin uid>'` — happy to build that if you want it, but it's a real scope
addition (new login step, `firebase.js`/admin changes) so I didn't do it silently.

### Rules to paste into the Firebase Console (Firestore → Rules)
These add the protections that *are* possible without auth — they stop a `couponUsage` record from
being edited/deleted after creation (so history can't be tampered with after the fact), and validate
the shape of new usage records. `coupons` stays read/write like your other collections today.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    match /coupons/{couponId} {
      allow read: if true;
      allow write: if true; // same trust level as existing collections — see note above
    }

    match /couponUsage/{usageId} {
      allow read: if true;
      allow create: if request.resource.data.keys().hasAll(
                      ['couponId','couponCode','orderId','discountAmount','usageNumber','date'])
                    && request.resource.data.discountAmount is number
                    && request.resource.data.discountAmount >= 0;
      allow update, delete: if false; // usage history is append-only, never editable
    }

  }
}
```

## Migration
`CouponService.migrateOldCoupons()` runs automatically (idempotent) the first time the admin
panel loads Coupons after this update — it copies any codes from the old `config/coupons`
`{list:[{code,percent}]}` doc into the new `coupons` collection (skips codes that already exist).
The old doc itself is left untouched (harmless, nothing reads it anymore).

## Google Sheets
Skipped for this feature per your call — the existing order webhook in `checkout.html`
(`finalizeOrder()`) is untouched. If you want coupon/commission columns synced later, say so and
I'll give you the updated Apps Script `.gs` code to paste into script.google.com yourself.
