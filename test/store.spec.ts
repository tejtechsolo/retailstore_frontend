import { test, expect, Page } from "@playwright/test";
const item = {
  sku: "CHIPS",
  name: "Crisps",
  brand: "Snack",
  category: "Food",
  minimum: 1,
  retailPaise: 500,
  casePaise: 10000,
  wholesalePaise: 9000,
  bulkCases: 5,
  piecesPerCase: 24,
  available: true,
  gst: 0,
};
async function fits(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
}
for (const width of [320, 390, 1366]) {
  test.describe(String(width), () => {
    test.use({ viewport: { width, height: 820 } });
    test("mixed quantity checkout", async ({ page }) => {
      let order: any;
      await page.route("**/api/**", (route) => {
        if (route.request().url().endsWith("/orders")) {
          order = route.request().postDataJSON();
          return route.fulfill({
            json: { number: "SS-000001", total: 13500, status: "Pending" },
          });
        }
        return route.fulfill({ json: { products: [item], online: false } });
      });
      await page.goto("/");
      await page.getByLabel("pieces", { exact: true }).fill("7");
      await page.getByLabel("cases", { exact: true }).fill("1");
      await fits(page);
      await page.getByText(/Review cart/).click();
      await page.getByLabel("Name", { exact: true }).fill("Customer");
      await page.getByLabel("Phone or email").fill("buyer@example.invalid");
      await page.getByLabel("Delivery address").fill("City");
      await page.getByText(/Place order/).click();
      await expect(page.getByText(/Tracking key/)).toBeVisible();
      expect(order.lines).toEqual([
        { sku: item.sku, pieces: 7, cases: 1, amount: 13500 },
      ]);
      expect(order.expected).toBe(13500);
      await expect(
        page.getByRole("button", { name: /Pay .*online/ }),
      ).toHaveCount(0);
      await fits(page);
    });
    test("inventory employee can separate damaged stock", async ({ page }) => {
      let movement: any;
      await page.route("**/api/**", (route) => {
        if (route.request().url().endsWith("/stock")) {
          movement = route.request().postDataJSON();
          return route.fulfill({ json: { ok: true } });
        }
        return route.fulfill({
          json: {
            role: "employee",
            name: "QA",
            products: [
              { ...item, _id: "demo", stock: 48, damaged: movement ? 2 : 0 },
            ],
            moves: [],
            events: [],
            entries: [],
          },
        });
      });
      await page.goto("/#admin");
      await page.getByLabel("Stock action").selectOption("damage");
      await page.getByLabel("Pieces", { exact: true }).fill("2");
      await page.getByLabel("Reason").fill("Torn pack");
      await page.getByRole("button", { name: "Adjust", exact: true }).click();
      await expect(page.getByText(/Damaged 2/)).toBeVisible();
      expect(movement).toMatchObject({ id: "demo", kind: "damage", delta: -2 });
      await expect(page.locator("aside option")).toHaveText([
        "Inventory",
        "Warehouses",
        "Movements",
      ]);
      await fits(page);
    });
  });
}

test("mobile admin protects linked categories and creates a new one", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const category = ["Food"];
  await page.route("**/api/**", (route) => {
    if (route.request().url().endsWith("/classification")) {
      category.push(route.request().postDataJSON().name);
      return route.fulfill({ json: { ok: true } });
    }
    return route.fulfill({
      json: {
        role: "tenant_admin",
        name: "Admin",
        labels: { category },
        products: [{ ...item, stock: 10, low: 2, purchasePaise: 200 }],
        moves: [],
        events: [],
        entries: [],
      },
    });
  });
  await page.goto("/#admin");
  await page.getByLabel("Section").selectOption({ label: "Categories" });
  await expect(page.getByRole("button", { name: "Delete" })).toBeDisabled();
  await page.getByLabel("New category").fill("Staples");
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(page.getByText("Staples", { exact: true })).toBeVisible();
  await fits(page);
});
test("mobile account balances and payment references", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  const entries: any[] = [
    {
      _id: "p",
      kind: "purchase",
      key: "test",
      updatedAt: "v1",
      data: {
        supplier: "Company",
        sku: "CHIPS",
        status: "Received",
        cost: 500,
        pieces: 4,
      },
    },
  ];
  await page.route("**/api/**", (route) => {
    if (route.request().url().endsWith("/business")) {
      const data = route.request().postDataJSON();
      if (data.kind === "customer")
        entries.push({ kind: "customer", _id: "buyer", data });
      else entries[0].data.paid = data.payment;
      return route.fulfill({ json: { ok: true } });
    }
    return route.fulfill({
      json: { role: "manager", name: "Manager", products: [], entries },
    });
  });
  await page.goto("/#admin");
  const section = page.getByLabel("Section");
  await section.selectOption({ label: "Customers" });
  await page.getByText("Add customer").click();
  await page.getByLabel("Name", { exact: true }).fill("Buyer");
  await page.getByLabel("Phone or email").fill("buyer@example.invalid");
  await page.getByLabel("Address", { exact: true }).fill("City");
  await page.getByText("Save customer").click();
  await expect(page.getByText("Buyer", { exact: true })).toBeVisible();
  await fits(page);
  await section.selectOption({ label: "Purchases" });
  await page.getByLabel("Paid ₹").fill("12");
  await page.getByLabel("Payment reference").fill("AB1");
  await page.getByText("Record supplier payment").click();
  await expect(page.getByText(/Due ₹8.00/)).toBeVisible();
  await fits(page);
});

import { zipSync } from "fflate";
test("warehouse assignment and image ZIP preview on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const p = {
    ...item,
    stock: 30,
    lots: [] as any[],
    updatedAt: "v1",
    _id: "one",
  };
  let uploads = 0;
  await page.route("**/api/**", (route) => {
    const url = route.request().url();
    if (url.endsWith("/lots")) {
      const data = route.request().postDataJSON();
      p.lots = [data];
      p.updatedAt = "v2";
    } else if (url.endsWith("/images")) uploads++;
    return route.fulfill({
      json: {
        role: "tenant_admin",
        name: "Admin",
        products: [p],
        entries: [],
        events: [],
        moves: [],
      },
    });
  });
  await page.goto("/#admin");
  const section = page.getByLabel("Section");
  await section.selectOption({ label: "Warehouses" });
  await page.getByLabel("Destination warehouse").fill("East");
  await page.getByLabel("Batch code").fill("B01");
  await page.getByLabel("Pieces to move").fill("7");
  await page.getByText("Move stock").click();
  await expect(page.getByText(/23 unassigned/)).toBeVisible();
  await fits(page);
  await section.selectOption({ label: "Images" });
  const img = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a9sAAAAASUVORK5CYII=",
    "base64",
  );
  const upload = (files: Record<string, Uint8Array>) =>
    page.getByLabel("Product images").setInputFiles({
      name: "catalog.zip",
      mimeType: "application/zip",
      buffer: Buffer.from(zipSync(files)),
    });
  await upload({ "chips.png": img, "CHIPS.jpg": img });
  await expect(page.getByText(/Duplicate SKU/)).toBeVisible();
  expect(uploads).toBe(0);
  await upload({ "chips.png": img });
  await page.getByText(/Replace images/).click();
  await expect(page.getByText(/Processed 1 of 1/)).toBeVisible();
  expect(uploads).toBe(1);
  await fits(page);
});

test("wishlist persists in this browser and quantity tiers apply", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.route("**/api/catalog", (r) =>
    r.fulfill({
      json: {
        products: [
          { ...item, percent: 10, tiers: [{ minimum: 7, price: 360 }] },
        ],
      },
    }),
  );
  await page.goto("/");
  await page.getByText("♡ Save", { exact: true }).click();
  await page.reload();
  await page.getByText("Wishlist · 1").click();
  await page.getByLabel("pieces", { exact: true }).fill("7");
  await expect(page.getByText(/Review cart/)).toContainText("₹25.20");
  await fits(page);
});

test("signed customer wishlist uses account storage and audit panel verifies integrity",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  let wishlist:string[]=[];
  await page.route("**/api/**",route=>{
    const url=new URL(route.request().url());
    if(url.pathname==="/api/catalog")return route.fulfill({json:{products:[item],customerLogin:true}});
    if(url.pathname==="/api/customer")return route.fulfill({json:{signedIn:true,email:"buyer@example.invalid",orders:[],wishlist}});
    if(url.pathname==="/api/customer/wishlist"){
      const {sku,saved}=route.request().postDataJSON();
      wishlist=saved?[sku]:[];
      return route.fulfill({json:{wishlist}});
    }
    if(url.pathname==="/api/audit")return route.fulfill({json:{events:[{_id:"event",action:"product.create",sequence:1,outcome:"success",occurredAt:"2026-12-25T10:00:00Z",changes:[{field:"stock",before:0,after:7}]}],next:null}});
    if(url.pathname==="/api/audit/verify")return route.fulfill({json:{valid:true,checked:1,legacy:0}});
    return route.fulfill({json:{role:"super_admin",name:"Owner",products:[],entries:[],events:[],moves:[],staff:[],settings:{}}});
  });
  await page.goto("/");
  await page.getByText(/My orders · buyer/).waitFor();
  await page.getByText("♡ Save",{exact:true}).click();
  await expect(page.getByText("Wishlist · 1")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Wishlist · 1")).toBeVisible();
  await page.goto("/#admin");
  await page.getByLabel("Section").selectOption({label:"Audit"});
  await page.getByText("Verify audit integrity").click();
  await expect(page.getByText("Signed audit chain verified")).toBeVisible();
  await expect(page.getByText("Signed sequence 1")).toBeVisible();
  await fits(page);
});

test("mobile super admin sees connection outcomes without provider credentials",async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.route("**/api/**",route=>{
    if(route.request().url().endsWith("/integrations") && route.request().method()==="GET") return route.fulfill({json:{revision:0,storageReady:true,paymentMode:"test",paymentLocked:false,razorpaySource:"environment",courierSource:"disabled",razorpayFields:{},courierFields:{}}});
    if(route.request().url().endsWith("/integrations/check")){
      expect(route.request().method()).toBe("POST");
      return route.fulfill({json:{database:"connected",smtp:"authenticated",razorpay:"not_configured",paymentMode:"test",shipment:"signature_configured"}});
    }
    return route.fulfill({json:{role:"super_admin",name:"Owner",products:[],entries:[],events:[],moves:[],staff:[],settings:{}}});
  });
  await page.goto("/#admin");
  await page.getByLabel("Section").selectOption({label:"Integrations"});
  await page.getByRole("button",{name:"Check connections"}).click();
  await expect(page.getByText("Email SMTP: Authentication passed")).toBeVisible();
  await expect(page.getByText("Payment mode: test",{exact:true})).toBeVisible();
  await expect(page.getByText("Courier webhook: Signing configured; delivery not verified")).toBeVisible();
  await fits(page);
});


test("super admin can save a write-only courier credential from mobile",async({page})=>{
  await page.setViewportSize({width:320,height:740});
  const secret="test-only-secret-"+"x".repeat(24);let submitted:any;
  const snapshot={revision:0,storageReady:true,paymentMode:"test",paymentLocked:false,razorpaySource:"environment",courierSource:"environment",razorpayFields:{},courierFields:{SHIPMENT_WEBHOOK_SECRET:false}};
  await page.route("**/api/**",route=>{
    if(route.request().url().endsWith("/integrations")){
      if(route.request().method()==="GET")return route.fulfill({json:snapshot});
      submitted=route.request().postDataJSON();return route.fulfill({json:{...snapshot,revision:1,courierSource:"encrypted",courierFields:{SHIPMENT_WEBHOOK_SECRET:true}}});
    }
    return route.fulfill({json:{role:"super_admin",name:"Owner",products:[],entries:[],events:[],moves:[],staff:[],settings:{}}});
  });
  await page.goto("/#admin");await page.getByLabel("Section").selectOption({label:"Integrations"});
  const courier=page.getByRole("region",{name:"Courier webhook",exact:true});
  await courier.getByLabel("Configuration source").selectOption("encrypted");
  await courier.getByLabel(/Webhook signing secret/).fill(secret);
  await courier.getByLabel("Confirm your password").fill("test-operator-password");
  await courier.getByLabel("New authenticator code").fill("123456");
  await courier.getByRole("button",{name:"Save integration"}).click();
  await expect(courier.getByText("Encrypted admin override")).toBeVisible();
  expect(submitted).toMatchObject({group:"courier",source:"encrypted",revision:0,values:{SHIPMENT_WEBHOOK_SECRET:secret},code:"123456"});
  await expect(courier.getByLabel(/Webhook signing secret/)).toHaveValue("");
  await expect(courier.getByLabel("Confirm your password")).toHaveValue("");
  await fits(page);
});

test("super admin confirms SMTP delivery before enabling mail security",async({page})=>{
  await page.setViewportSize({width:320,height:740});
  let confirmed=false,sent=false;
  await page.route("**/api/**",route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==="/api/integrations/smtp/send"){sent=true;return route.fulfill({json:{ok:true}})}
    if(path==="/api/integrations/smtp/verify"){expect(route.request().postDataJSON()).toEqual({code:"123456"});expect(sent).toBe(true);confirmed=true;return route.fulfill({json:{configured:true,verified:true,verifiedAt:"2026-12-30T01:00:00Z",pending:false}})}
    if(path==="/api/integrations/smtp")return route.fulfill({json:{configured:true,verified:confirmed,pending:sent&&!confirmed}});
    if(path==="/api/integrations")return route.fulfill({json:{revision:0,storageReady:true,paymentMode:"test",paymentLocked:false,razorpaySource:"environment",courierSource:"disabled",razorpayFields:{},courierFields:{}}});
    return route.fulfill({json:{role:"super_admin",name:"Owner",products:[],entries:[],events:[],moves:[],staff:[],settings:{company:"QA"},mailReady:true,mailVerified:confirmed}});
  });
  await page.goto("/#admin");await page.getByLabel("Section").selectOption({label:"Settings"});await expect(page.getByRole("checkbox",{name:/Email verification/})).toBeDisabled();
  await page.getByLabel("Section").selectOption({label:"Integrations"});
  const panel=page.getByRole("region",{name:"Email delivery verification"});
  await panel.getByRole("button",{name:"Send delivery test"}).click();
  await panel.getByLabel("Delivery confirmation code").fill("123456");await panel.getByRole("button",{name:"Confirm delivery"}).click();
  await expect(panel.getByText("Delivery verified",{exact:true})).toBeVisible();
  await page.getByLabel("Section").selectOption({label:"Settings"});await expect(page.getByRole("checkbox",{name:/Email verification/})).toBeEnabled();
  await fits(page);
});

test("mobile prepaid carrier quotes require an explicit booking confirmation",async({page})=>{
  await page.setViewportSize({width:320,height:740});
  let booked=false;
  const id="a".repeat(24),updatedAt="2026-12-30T00:00:00.000Z",quoteId="00000000-0000-4000-8000-000000000000";
  await page.route("**/api/**",route=>{
    const path=new URL(route.request().url()).pathname;
    if(path.endsWith("/shiprocket/quote")){
      expect(route.request().postDataJSON()).toMatchObject({id,version:updatedAt,parcel:{weight:1,pincode:"110001",pickupPincode:"201001"}});
      return route.fulfill({json:{quoteId,expires:Date.now()+600000,bookingEnabled:true,options:[{courierId:4,name:"Courier",paise:4200,eta:"2 days"}]}});
    }
    if(path.endsWith("/shiprocket/book")){
      expect(route.request().postDataJSON()).toEqual({id,version:updatedAt,quoteId,courierId:4,confirm:true});booked=true;
      return route.fulfill({json:{booking:{state:"booked"}}});
    }
    return route.fulfill({json:{role:"super_admin",name:"Owner",products:[],events:[],moves:[],staff:[],settings:{},shiprocket:true,entries:[{kind:"order",_id:id,updatedAt,data:{number:"SS-1",name:"Test Customer",contact:"customer@example.invalid",address:"Example warehouse",status:"Confirmed",paid:10000,total:10000,lines:[],...(booked?{courierBooking:{state:"booked",reference:"SSABC"},shipment:{carrier:"Courier",tracking:"AWB123",deliveryStatus:"Booked"}}:{})}}]}});
  });
  await page.goto("/#admin");await page.getByLabel("Section").selectOption({label:"Orders"});await page.getByText("Shiprocket delivery",{exact:true}).click();
  const panel=page.locator("details").filter({hasText:"Shiprocket delivery"});
  for(const [label,value] of Object.entries({"Pickup location code":"Primary","Pickup PIN":"201001","City":"Delhi","State":"Delhi","Delivery PIN":"110001","Recipient phone":"9876543210","Length (cm)":"20","Width (cm)":"10","Height (cm)":"5","Weight (kg)":"1"}))await panel.getByLabel(label,{exact:true}).fill(value);
  await panel.getByRole("button",{name:"Get shipping rates"}).click();await panel.getByLabel("Select courier").selectOption("4");
  expect(booked).toBe(false);await fits(page);
  page.once("dialog",dialog=>dialog.accept());await panel.getByRole("button",{name:"Book shipment"}).click();
  await expect(page.getByText(/AWB123/)).toBeVisible();expect(booked).toBe(true);await expect(page.getByRole("button",{name:"Cancelled",exact:true})).toHaveCount(0);await fits(page);
});

test("CMS mobile draft editing, explicit publication and dynamic branding",async({page})=>{
  await page.setViewportSize({width:320,height:820});
  const {fallbackSite}=await import("../app/site-types");
  let published=fallbackSite(),draft=structuredClone(published),revision=0,publishedVersion:null|string=null;
  await page.route("**/api/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==="/api/cms/media")return route.fulfill({json:{items:[]}});
    if(path==="/api/cms"){
      if(route.request().method()==="GET")return route.fulfill({json:{draft,published,revision,publishedVersion,history:[],canPublish:true}});
      const b=route.request().postDataJSON();expect(b.revision).toBe(revision);
      if(b.action==="save"){draft=b.site;revision++;expect(draft.branding.name).toBe("Fresh Wholesale");expect(published.branding.name).toBe("Stock & Snack");}
      else if(b.action==="publish"){published=structuredClone(draft);revision++;publishedVersion="00000000-0000-4000-8000-000000000077";}
      return route.fulfill({json:{revision,publishedVersion}});
    }
    if(path==="/api/workspace")return route.fulfill({json:{role:"super_admin",name:"Owner",products:[item],entries:[],events:[],moves:[],staff:[],settings:{},site:published}});
    return route.fulfill({json:{products:[item],site:published,siteVersion:publishedVersion}});
  });
  await page.goto("/#admin");
  await page.getByLabel("Section").selectOption({label:"Website CMS"});
  await page.getByRole("button",{name:"Branding",exact:true}).click();
  await page.getByLabel("Website name",{exact:true}).fill("Fresh Wholesale");
  await expect(page.getByRole("button",{name:"Publish website"})).toBeDisabled();
  await page.getByRole("button",{name:"Save draft"}).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await expect(page.locator("header .site-brand")).toContainText("Stock & Snack");
  await fits(page);
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Publish website"}).click();
  await expect(page.locator("header .site-brand")).toContainText("Fresh Wholesale");
  await page.locator("header").getByRole("link",{name:"Shop",exact:true}).click();
  await expect(page.locator("header .site-brand")).toContainText("Fresh Wholesale");
  await expect(page.getByRole("heading",{name:"From single pieces to full cases."})).toBeVisible();
  await fits(page);
});

test("CMS shipping and coupon checkout uses verified server total on mobile",async({page})=>{
 await page.setViewportSize({width:320,height:820});
 const {fallbackSite}=await import("../app/site-types");const site=fallbackSite();site.shipping.enabled=true;site.couponEnabled=true;
 const version="00000000-0000-4000-8000-000000000077";let placed=false;
 await page.route("**/api/**",route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==="/api/orders/estimate"){
   expect(route.request().postDataJSON()).toMatchObject({pincode:"201001",coupon:"SAVE10",lines:[{sku:"CHIPS",pieces:2,cases:0}]});
   return route.fulfill({json:{subtotal:1000,discount:100,shippingPaise:200,shippingTax:0,tax:0,total:1100,siteVersion:version}});
  }
  if(path==="/api/orders"){expect(route.request().postDataJSON()).toMatchObject({pincode:"201001",coupon:"SAVE10",siteVersion:version,expected:1100});placed=true;return route.fulfill({json:{number:"SS-CMS",status:"Pending",total:1100}})}
  return route.fulfill({json:{products:[item],site,siteVersion:version,online:false}});
 });
 await page.goto("/");
 await page.getByLabel("pieces",{exact:true}).fill("2");await page.getByRole("button",{name:/Review cart/}).click();
 await page.getByLabel("Name",{exact:true}).fill("Customer");await page.getByLabel("Phone or email").fill("customer@example.invalid");await page.getByLabel("Delivery address").fill("Example");
 await page.getByLabel("Delivery PIN",{exact:true}).fill("201001");await page.getByLabel("Coupon code").fill("SAVE10");
 await expect(page.getByRole("button",{name:/Place order/})).toBeDisabled();
 await page.getByRole("button",{name:"Check total"}).click();await expect(page.getByRole("status")).toContainText("Total");await fits(page);
 await page.getByRole("button",{name:/Place order/}).click();await expect(page.getByText(/SS-CMS/)).toBeVisible();expect(placed).toBe(true);
});

test("maintenance content hides catalog and preserves staff navigation",async({page})=>{
 const {fallbackSite}=await import("../app/site-types");const site=fallbackSite();site.controls.maintenance=true;site.controls.maintenanceMessage="Warehouse service resumes tomorrow";
 await page.route("**/api/**",route=>route.fulfill({json:{products:[item],site}}));
 await page.goto("/");await expect(page.getByText("Warehouse service resumes tomorrow")).toBeVisible();await expect(page.getByText(item.name,{exact:true})).toHaveCount(0);await expect(page.getByRole("link",{name:"Staff",exact:true})).toBeVisible();
});
