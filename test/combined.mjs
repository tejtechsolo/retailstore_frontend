import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
const { TOTP, Secret } = createRequire(
  process.cwd() + "/integration-api/package.json",
)("otpauth");
const secret = () => randomBytes(32).toString("hex");
const origin = "http://127.0.0.1:3000";
const password = secret();
const backend = spawn(process.execPath, ["src/server.js"], {
  cwd: "integration-api",
  stdio: "inherit",
  env: {
    ...process.env,
    MONGODB_URI: "mongodb://127.0.0.1:27017/ss_browser?replicaSet=rs0",
    PORT: "4000",
    WEB_ORIGIN: origin,
    TENANT_ID: randomBytes(12).toString("hex"),
    ADMIN_NAME: "Operator",
    SUPER_ADMIN_EMAIL: "operator@example.invalid",
    INITIAL_PASSWORD: password,
    AUTH_SECRET: secret(),
  },
});
const next = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1"],
  { stdio: "inherit" },
);
let browser;
try {
  for (let i = 0; i < 40; i++) {
    if (
      await fetch("http://127.0.0.1:4000/health")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await delay(500);
  }
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(9000);
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname);
  });
  page.on("pageerror", (e) => console.error(e.message));
  const fill = (label, value) =>
    page.getByLabel(label, { exact: true }).fill(value);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const section = (label) => page.getByLabel("Section").selectOption({ label });
  await page.goto(origin + "/#admin");
  await page.locator("section[aria-busy=false] .login").waitFor();
  await page.getByText("Sign in required", { exact: true }).waitFor();
  await fill("Registered name", "Operator");
  await fill("Work email", "operator@example.invalid");
  await fill("Password", password);
  await click("Continue");
  await page.getByAltText("Authenticator QR").waitFor();
  const key = await page.locator("code").innerText();
  await fill(
    "Authenticator code",
    new TOTP({ secret: Secret.fromBase32(key) }).generate(),
  );
  await click("Continue");
  await section("Products");
  await click("Add product");
  for (const [k, v] of Object.entries({
    sku: "CRISPS",
    name: "Crisps",
    category: "Snacks",
    retailPaise: "5",
    casePaise: "100",
    wholesalePaise: "90",
    piecesPerCase: "24",
    stock: "48",
  }))
    await page.locator("input[name=" + k + "]").fill(v);
  await click("Save product");
  await page.getByText(/48 pieces/).waitFor();
  const download = page.waitForEvent("download");
  await click("Export Excel");
  const workbook = await download;
  assert.equal(workbook.suggestedFilename(), "catalog.xlsx");
  await section("Import");
  await page.locator('input[type="file"]').setInputFiles(await workbook.path());
  await page.getByText(/SKU already exists/).waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Confirm create" }).isDisabled(),
    true,
  );
  await section("Quotations");
  await fill("Customer name", "QA Buyer");
  await fill("Contact", "qa@example.invalid");
  await fill("Address", "City");
  await fill("Valid through", "2099-01-01");
  await click("Save quotation");
  await click("View quotation");
  await page.getByRole("heading", { name: /Quotation QT-/ }).waitFor();
  await click("Close");
  const guest = await browser.newPage();
  guest.setDefaultTimeout(9000);
  await guest.goto(origin);
  await guest.getByLabel("pieces", { exact: true }).fill("7");
  await guest.getByLabel("cases", { exact: true }).fill("1");
  await guest.getByText(/Review cart/).click();
  await guest.getByLabel("Name", { exact: true }).fill("QA Buyer");
  await guest.getByLabel("Phone or email").fill("qa@example.invalid");
  await guest.getByLabel("Delivery address").fill("City");
  await guest.getByText(/Place order/).click();
  await guest.getByText(/Tracking key/).waitFor();
  await section("Orders");
  await click("Refresh");
  await page.getByText(/SS-000001/).waitFor();
  page.on("dialog", (d) => d.accept());
  await click("Confirmed");
  await fill("Carrier", "Post");
  await fill("Tracking number", "PKG1");
  await click("Mark shipped");
  await click("Delivered");
  await page.getByText("Return individual pieces").click();
  await page.locator("input[name=units]").fill("7");
  await fill("Return reason", "Sealed");
  await click("Issue credit note");
  await page.getByText(/Credited ₹/).waitFor();
  await click("Invoice");
  await page.getByText(/Credit note SS-/).waitFor();
  await click("Close");
  await section("Inventory");
  await page.getByText(/24 pieces/).waitFor();
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await section("Audit");
  await click("Verify audit integrity");
  await page.getByText("Signed audit chain verified",{exact:true}).waitFor();
  await section("Customers");
  await page.getByRole("button",{name:"Create profile"}).click();
  await page.getByLabel("Credit ceiling ₹").fill("0");
  await page.getByLabel("Enforce credit ceiling at dispatch").check();
  await click("Save customer");
  await section("Quotations");
  await click("Convert to order");
  await page.getByText(/Converted to SS-/).waitFor();
  await section("Orders");
  const converted=page.locator("article").filter({hasText:"SS-000002"});
  await converted.getByRole("button",{name:"Confirmed",exact:true}).click();
  await converted.getByLabel("Carrier").fill("Local");
  await converted.getByLabel("Tracking number").fill("QUOTE1");
  await converted.getByRole("button",{name:"Mark shipped"}).click();
  await page.getByText(/Customer credit limit exceeded/).waitFor();
  await converted.getByLabel("Payment received ₹").fill("5");
  await converted.getByLabel("Payment receipt reference").fill("PAY-1");
  await converted.getByRole("button",{name:"Record payment"}).click();
  await converted.getByRole("button",{name:"Mark shipped"}).click();
  await converted.getByText(/Shipped/).first().waitFor();
  await section("Audit");
  await click("Verify audit integrity");
  await page.getByText("Signed audit chain verified",{exact:true}).waitFor();
  console.log(
    "Integrated staff enrollment, quotation, guest sale, shipping, credit note and inventory passed",
  );
} finally {
  await browser?.close();
  backend.kill();
  next.kill();
}
