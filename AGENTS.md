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
## Verification and remaining work
- MongoDB replica CI passed on backend 21ecf2b including employee permissions, cross-tenant inventory rejection, stock competition, cancellation, category protections, customer duplication, supplier payments and simulated capture. Local unit tests pass without MongoDB.
- Next production build and CSV/XLSX tests passed. Seven Chromium fixture tests passed on 5e94049. Account UI adds a further regression scenario. Browser tests use simulated API responses.
- Before launch, test the combined stack with production-like infrastructure, authenticator enrollment on a phone, SMTP delivery and gateway test mode. Verify the configured owner privately. Review audit retention and access, recovery, invoice requirements, accessibility and deployment. Online payment requires configuration. Refund transfers remain external.
- Future scope includes warehouse and lot tracking, packet price tiers, media uploads and ZIP matching, quotations, credit enforcement, partial returns, credit notes, delivery integrations, storefront accounts, wishlist, promotions and automated tenant provisioning. Never change existing demo or production data without approval.

## December 22 update
Backend replica CI passed on 4bcb178 including competing checkouts and staff access revocation. Added stock disposition, external refund recording, invoice balances and a conditional Razorpay button. New Chromium workflow tests mixed quantities and employee actions with API fixtures at 320, 390 and 1366 px. Provider sandbox, end-to-end browser integration with real services and device testing remain pending.

## Classification management
Added category and brand sidebar pages, linked product counts and suggestions in product forms. Six Chromium checks passed on 63cc408. Added a mobile category regression scenario for the next run. No production deployment.

## Accounts
Customer profile editing, search and advisory balance alerts, supplier totals and payment entry by received purchase. Profiles are matched by contact and do not authenticate a customer. Staff must verify identity separately before extending credit.

## Warehouse and media milestone
Warehouse sidebar includes assignment, transfers and batch damage and expiry actions. Image matching accepts individual files or flat ZIP archives. Check SKU matches before confirming replacement. Upload runs per product and shows per-file results. New mobile fixture covers stock assignment and duplicate ZIP rejection.

## Sales workflow milestone
Implemented printable quotes and credit notes, shipment tracking and partial returns. Sales reports, customer balances and margin reflect credits. Nine fixture browser checks passed at 8900b8b. Combined browser workflow now runs a pinned API revision with disposable MongoDB and generated credentials. Refresh the API pin when testing new contracts. No live credentials or provider calls.

## Storefront milestone
Added browser-local wishlist, customer email sign-in and account history when SMTP is configured, plus quantity tiers and scheduled promotion controls. API b9054e2 passed all 14 tests with mock email. First combined browser run stopped at an ambiguous alert selector. Scoped it to the sign-in message and updated the API pin. Check workflow before release.
