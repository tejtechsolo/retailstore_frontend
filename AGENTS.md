# Stock & Snack — engineering handoff

## Rules
- Custom Next.js TypeScript frontend; Express and MongoDB backend.
- Mobile and desktop responsive; wholesale admin first.
- Work on development; do not merge or deploy without validation.
- Never commit secrets. Enforce server-side authorization and tenant scope.
- One active tenant initially; preserve future tenant isolation.
- Only the designated Super Admin may create staff. Require verified enrollment and TOTP; optional email OTP must remain disabled until delivery is configured.
- Update this file in the same change as each milestone. Distinguish written, tested, integrated and deployed work.

## Development milestone (not deployed)
- Connected Next.js workspace and shop to Express /api via rewrite. Products and archiving, SKU validation, XLSX/CSV create/update preview, inventory adjustments, history, suppliers and receiving, case/piece orders, tracking, payment ledger, return status, reports and browser-print invoice.
- Configured tenant per server. Staff provisioning limited to super_admin. Password + mandatory TOTP, optional SMTP. Keep the designated owner in deployment configuration, never in public code.
- Preserve atomic audit and movement writes. Only allowlisted fields may be logged. No credentials or one-time codes. Audit UI/export shows latest 500. Extend before/after coverage and add independent tamper protection and retention policy.
## Verification
- Backend 9 local tests passed. Replica-set integration test requires TEST_REPLICA_URI. Sandbox MongoDB failed to start. No successful database end-to-end verification yet.
- Frontend production build and strict type check passed. Two XLSX/CSV parsing tests passed. Live browser/mobile, SMTP, phone enrollment and deployment pending.
## Remaining
- Verify replica-set transactions and concurrent stock, role isolation and recovery flows. Add CI and mobile accessibility tests.
- Category/brand entities, real media upload and ZIP matching, packet tiers, batch/warehouse and damaged stock, expanded customer/credit management, supplier ledger, quotations, statutory invoice review, partial returns, credit notes, real refunds and payment/shipping integration.
- Complete storefront customer accounts, wishlist and promotions, tenant provisioning and isolation tests. Reconcile existing demo data only with approval.

## December 22 update
Backend replica CI passed on 4bcb178 including competing checkouts and staff access revocation. Added stock disposition, external refund recording, invoice balances and a conditional Razorpay button. New Chromium workflow tests mixed quantities and employee actions with API fixtures at 320, 390 and 1366 px. Provider sandbox, end-to-end browser integration with real services and device testing remain pending.

## Classification management
Added category and brand sidebar pages, linked product counts and suggestions in product forms. Six Chromium checks passed on 63cc408. Added a mobile category regression scenario for the next run. No production deployment.
