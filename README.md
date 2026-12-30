# Stock & Snack
Use Node 24. Run npm ci, then npm run dev. The backend must run on the same server at 127.0.0.1:4000 or set API_ORIGIN before building to the private backend origin. Use matching WEB_ORIGIN on the API. Run node --test test/import.mjs, npm run typecheck and npm run build before npm start. Serve over HTTPS.
 
Open /#admin, use the provisioned staff credentials and scan the authenticator setup QR once. Add a product or download the Excel template under Import. The same exact headers are required for CSV. Use prices in rupees, dates YYYY-MM-DD, HSN as text, stock in individual pieces and wholesale price per whole case. Update replaces all fields including stock. Online payment appears only when the API has Razorpay configuration. Carrier references are entered manually. Only return inspected saleable items. Credits use the blended line price. Print invoices through the browser PDF dialog. Existing hosted demo data is separate.

## Deployment readiness
Use a dedicated Next.js process on loopback and a separate loopback API process. Set API_ORIGIN to the private backend address at build time and expose only the Next.js HTTPS domain through your reverse proxy. Use the matching WEB_ORIGIN in the backend and preserve the request bytes for signed webhooks. Never publish the API or MongoDB port publicly. Use Node 24. See the backend repository README for provisioning, recovery, refund and courier integration settings. Build and smoke-test both matching development revisions in a staging environment first.

## Vercel
Use a separate staging Vercel project with Next.js auto-detection, Node 24, and development as its deployment branch. Set API_ORIGIN to the exact HTTPS backend alias and API_PROXY_SECRET to the same private key as the API project. Do not prefix either secret with NEXT_PUBLIC. Requests go through the server-side /api route; cookies and signed provider bytes are forwarded unchanged. Verify staging protection allows callbacks only as required by the provider; route protection and webhook signatures are independent. See the backend README for deployment acceptance.

For Vercel Authentication on the backend, privately configure API_PROTECTION_BYPASS in the frontend project only, using a newly generated backend-scoped automation bypass. Never expose it to a browser or use it as a replacement for API_PROXY_SECRET.

Super Admin Settings includes a **Check connections** action. This reports authenticated connection checks with no email or payment creation; the courier signature field is configuration only. The complete browser/database regression runs in the private backend repository using the pinned frontend revision. The public workflow uses fixtures and does not request access to private source.

Super Admin → Integrations exposes write-only Razorpay and courier signing credentials with environment fallback, encrypted override or disabled state. Configure the backend encryption master key in Vercel first. MongoDB and SMTP stay in Vercel. Never paste provider keys into chat or public configuration. Confirm updates with a fresh authenticator code and password; actual provider test deliveries remain separate.


For SMTP, set SMTP_URL and SMTP_FROM privately in Vercel backend settings. In Super Admin → Integrations, send a delivery test and enter the code received at the registered owner mailbox. Only then enable staff email OTP from Settings. Customer email sign-in is enabled once delivery is confirmed. If credentials change in Vercel, confirm delivery again.

### Optional carrier integration
The Orders panel shows Shiprocket delivery for eligible confirmed prepaid orders when the backend has configured credentials. Verify recipient and pickup details, quote the packed parcel, explicitly confirm the potentially chargeable booking, and mark dispatched only at physical handoff. Super Admin can configure the dedicated API user and channel under Integrations. Use Refresh carrier status / reconcile after a lost response. Manage pickup, label, multi-parcel and COD operations in the carrier portal or manual workflow. Live provider setup is separate.

### Website CMS
The **Website CMS** sidebar is available to Super Admin and Tenant Admin. Edit structured public branding, homepage sections (consecutive banners become a slider), header/footer, content pages, SEO, media, announcement, coupons, shipping and storefront controls. Save a draft to create an immutable history record; Super Admin can explicitly publish or restore a historical revision into a draft. Preview uses unsaved or historical content without publishing it. Content pages are rendered at `/pages/<slug>`; add an enabled page and navigation link. Use the media library for raster files, and archive old assets instead of deleting revision history. Legal invoice details remain independently maintained in Settings.

The public storefront, server-side metadata, sitemap and robots routes use published settings. Indexing is disabled unless both the CMS and `ALLOW_SITE_INDEXING=true` in the frontend environment allow it. Do not enable for staging. For shipping-enabled carts and entered coupon codes, the customer explicitly checks the server-priced total before ordering. Publishing changes the pricing revision so stale carts must refresh. No redeployment is needed for published content changes.
