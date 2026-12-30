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
- Preserve atomic audit and movement writes. Only allowlisted fields may be logged. No credentials or one-time codes. Audit UI supports cursor paging, export and before/after snapshots; new events form a signed chain. Keep independent checkpoints and define retention before release.
## Verification and remaining work
- Warehouse lots, pricing tiers, image upload, ZIP matching, quotations, partial returns, credit notes, shipment references, shopper accounts, saved items and promotions implemented. API tests passed on b9054e2 with disposable MongoDB, simulated SMTP and simulated gateway responses.
- For release, check the latest Actions runs and the API reference pinned in the browser workflow. Verify enrollment with a phone and real email, payment test mode, external webhook routing, mobile accessibility, backups, audit retention, permissions and invoice compliance in staging. No production deployment.
- A signed courier-status adapter, opt-in gateway refunds, account wishlist, credit ceilings and private tenant setup CLI are implemented. Live carrier booking, provider onboarding, and automated multi-tenant control plane remain release prerequisites or future scope. Never change existing demo or production data without approval.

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

## Integrated verification
cb6869b passed 10 Chromium fixtures, two import parser checks and the combined Next/Express/MongoDB test including enrollment through partial credit. Upgraded transitive Excel dependencies and externalized the server-side package in Next. Local dependency audit reported zero known production findings. The latest workflow now checks browser Excel export and duplicate rejection and pins backend 5eb20ab.

## December 26 release hardening
Credit ceilings may be enabled per verified customer profile, with dispatch blocked until outstanding obligations fit the ceiling. Audit page supports paging, exact action filter, export with digests, and super-admin integrity verification. Staff credential resets revoke old sessions and require a new authenticator QR. Paid order receipts require a reference. Quotation conversion reserves stock exactly once; tracking key is shared privately. Optional gateway refund action uses stored operation identity, and shows pending/processed/failed state. Combined browser CI is extended to verify these workflows. Production activation remains separate.

Account wishlist sync uses the separate customer session and keeps the guest browser list separate. Courier status is displayed from the signed adapter events. Added mobile fixture for signed-in wishlist persistence and the audit verification panel. Latest combined CI pins backend cdbea70; check the run result before release.

## December 26 verified release candidate
GitHub Actions run 51961406545 passed all 11 Chromium fixture tests, two import tests, and the combined Next.js, Express and MongoDB workflow at 5e67cfe. The backend separately passed all 17 tests at a83e3f3. The integration workflow is repinned to backend 6bb9633. Deployment and real-device/provider acceptance are not yet performed.

## December 30 Vercel staging preparation
Replaced static external rewrite with a Node.js route handler for same-origin API forwarding. It limits inbound bodies to the API's size limit, forwards only needed headers, overwrites browser-supplied proxy credentials, preserves exact webhook bytes and multiple cookies, and avoids caching and upstream redirects. Vercel supplies the verified client IP to the authenticated proxy. Added independent proxy regression and Node 24 engine pin. Actual project/domain and real provider acceptance are pending.

## December 30 staging activation
Created isolated Vercel frontend and backend staging projects in the owner team with Node 24 and Mumbai functions. Staging deployments use development revisions and platform protection. Added a server-only backend automation bypass header and regression check for spoofed bypass requests. Dedicated database, real provider credentials and launch acceptance are pending. No live payment or main branch changes.

## December 30 CI access correction
Backend is private. Public frontend workflow now runs only its own import, build, proxy and browser fixture checks. The combined Next.js/Express/MongoDB regression is owned by the private backend workflow, with the public frontend revision pinned there. No private repository token is required in the public workflow.

## Activation verification
Super Admin Settings has an explicit integration check, reporting database, SMTP authentication, payment key authentication and courier signature configuration. It does not create payments or send mail, and does not imply delivery or carrier booking was tested.

## Dynamic integration settings (December 30)
Added Super Admin-only Integrations sidebar route with write-only credential fields, environment-default/encrypted/disabled states, password and fresh authenticator confirmation, masked configuration, connection checks. MongoDB and SMTP stay in Vercel. Test payment mode is deployment locked; provider account migration requires reconciliation. No actual provider credentials are embedded in the frontend.


## December 30 verified email delivery UI
Integrations has a separate SMTP delivery confirmation flow. Only a Super Admin can request the code to the registered mailbox. Settings blocks initial email OTP enablement until proof succeeds. Storefront customer email sign-in remains unavailable until delivery proof. Mobile fixture covers the settings lock and successful proof. Real email delivery remains to be verified after the owner sets SMTP in Vercel.

## Carrier booking development
Orders now include optional Shiprocket rate quote, explicit booking confirmation, booking reference/state, and provider reconciliation UI for confirmed prepaid parcels. The existing manual shipment form remains available; carrier-booked tracking cannot be replaced and cancellation requires provider reconciliation. Super Admin Integrations supports write-only Shiprocket credentials. Mobile fixture checks quote and explicit booking confirmation. External booking remains disabled until merchant acceptance; no live provider credentials used.

Verification: Next.js production build and TypeScript validation passed locally. Local Chromium executable is unavailable, so the new fixture and full browser regression require the GitHub Actions run; do not mark them passed until it reports success.

## December 30 website CMS development
- Added responsive Website CMS sidebar with structured editors for branding, hero/banner slider/featured/categories/text sections, header/footer/social links, content pages and templates, SEO, media, announcements/coupons, shipping, controls, version history and preview. Published content is retrieved via public API; SSR initializes homepage branding, dynamic metadata, dedicated page routes, sitemap and robots. Indexing needs both published CMS opt-in and deployment opt-in.
- Draft and published state remain separate. Tenant Admin can edit drafts; Super Admin alone can publish/restore. Preview supports current draft and historical content. Archived media remains available to referenced historical revisions. Page body is plain text to avoid arbitrary HTML/script execution.
- Checkout uses server-priced estimate when shipping/coupon is applicable and sends published revision/expected total. Invoice and credit notes explicitly display delivery/coupon amounts. Storefront maintenance and feature settings respect backend enforcement. Legal invoice branding stays independently managed in Settings.
- Next production build, TypeScript, import checks and proxy/SSR metadata, content page, sitemap/robots checks are local verification targets. Added mobile CMS draft/publish, checkout shipping/coupon and maintenance fixtures. Public Chromium CI must pass latest revision; combined MongoDB browser regression owned by private backend. Production activation remains separate.
