"use client";
import { IntegrationSettings } from "./integrations";
import {WebsiteCMS} from "./cms";
import {Brand,Announcement,SiteLinks,SiteFooter,SiteHomepage} from "./site-content";
import {fallbackSite,theme,type Site} from "./site-types";
import { AuditHistory, StaffReset } from "./audit";
import { Shopper, Pricing } from "./shopper";
import { Quotations, Fulfilment } from "./fulfilment";
import {CarrierBooking} from "./shiprocket";
import { Images } from "./images";
import { Warehouse } from "./warehouses";
import { Customers, SupplierPayment } from "./accounts";
import { Groups } from "./groups";
import { Payment } from "./payment";
import { useEffect, useState } from "react";
import { ShoppingBag, Store, Search, Package, ShieldCheck } from "lucide-react";
import {
  Row,
  api,
  price,
  columns,
  fields,
  values,
  row,
  download,
  parse,
} from "./data";
const form = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Row;
};
function Input({
  label,
  name,
  value = "",
  type = "text",
  optional = false,
}: any) {
  return (
    <label>
      {label}
      <input
        name={name}
        defaultValue={value}
        type={type}
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? "any" : undefined}
        required={!optional}
      />
    </label>
  );
}
function Photo({ p }: { p: Row }) {
  return p.image ? (
    <img src={p.image} alt="" referrerPolicy="no-referrer" />
  ) : (
    <div className="photo">
      <Package size={46} />
      <b>{p.brand || p.category}</b>
    </div>
  );
}
export default function Home({initialSite}:{initialSite:Site}) {
  const [data, set] = useState<Row>({ products: [],site:initialSite }),
    [admin, A] = useState(false),
    [tab, T] = useState("Products"),
    [q, Q] = useState(""),
    [cat, C] = useState(""),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [edit, D] = useState<Row | null>(null),
    [login, L] = useState<Row>({}),
    [guestSaved, F] = useState<string[]>([]),
    [accountSaved, setAccountSaved] = useState<string[]|null>(null),
    [onlySaved, showSaved] = useState(false),
    [cart, K] = useState<Row>({}),
    [receipt, R] = useState<Row>(),
    [preview, P] = useState<Row>(),
    [invoice, I] = useState<Row>(),
    [mode, M] = useState("create"),
    [id, U] = useState(""),
    [pincode,setPincode]=useState(""),[coupon,setCoupon]=useState(""),[estimate,setEstimate]=useState<Row|null>(null);
  const site:Site=data.site||fallbackSite(data.company);
  const storefrontOpen=!site.controls.maintenance&&site.controls.showCatalog;
  const products: Row[] = data.products,
    entries: Row[] = data.entries || [],
    orders = entries
      .filter((x) => x.kind === "order")
      .map((x) => ({ ...x.data, id: x._id, updatedAt:x.updatedAt })),
    suppliers = entries.filter((x) => x.kind === "supplier");
  const saved = accountSaved ?? guestSaved;
  const root = data.role === "super_admin",
    manager = root || data.role === "tenant_admin",
    staff = data.role === "employee";
  const tabs = staff
    ? ["Inventory", "Warehouses", "Movements"]
    : [
        "Dashboard",
        ...(manager
          ? [
              "Website CMS",
              "Products",
              "Categories",
              "Brands",
              "Pricing",
              "Images",
              "Import",
              "Audit",
            ]
          : []),
        "Inventory",
        "Warehouses",
        "Movements",
        "Suppliers",
        "Purchases",
        "Quotations",
        "Orders",
        "Customers",
        "Reports",
        ...(root ? ["Staff", "Settings", "Integrations"] : []),
      ];
  async function run(fn: () => Promise<any>) {
    if (busy) return;
    B(true);
    E("");
    try {
      await fn();
    } catch (e) {
      const msg = (e as Error).message;
      E(msg);
      if (msg === "Sign in required") {
        set({ products: [] });
        L({});
        I(undefined);
        D(null);
        P(undefined);
      }
    } finally {
      B(false);
    }
  }
  function go(t: string) {
    T(t);
    D(null);
    P(undefined);
    Q("");
    C("");
    I(undefined);
    E("");
  }
  async function load(internal: boolean) {
    let d = await api(internal ? "workspace" : "catalog");
    set(d);
    if (d.role === "employee" && !["Movements", "Warehouses"].includes(tab))
      T("Inventory");
    else if (d.role === "manager" && tab === "Products") T("Dashboard");
  }
  useEffect(() => {
    const open = () => {
      const a = location.hash === "#admin";
      A(a);
      go(a ? "Dashboard" : location.hash==="#cart"?"Cart":"Shop");
      set(d=>({products:[],site:d.site||initialSite}));
      L({});
      run(() => load(a));
    };
    try {
      const skus = JSON.parse(localStorage.getItem("savedSkus") || "[]");
      if (Array.isArray(skus)) F(skus.filter((x) => typeof x === "string"));
    } catch {}
    open();
    window.addEventListener("hashchange", open);
    const refreshStore=()=>{if(location.hash!=="#admin")void load(false).catch(()=>{});};
    window.addEventListener("focus",refreshStore);
    U(crypto.randomUUID());
    return () => {window.removeEventListener("hashchange", open);window.removeEventListener("focus",refreshStore);};
  }, []);
  async function save(path: string, b: Row) {
    if (path === "business" && b.id)
      b.version = entries.find((x) => x._id === b.id)?.updatedAt;
    const d = await api(path, b);
    if (d.errors?.length)
      throw Error(
        d.errors.map((x: Row) => "Row " + x.row + " " + x.error).join(" · "),
      );
    D(null);
    P(undefined);
    await load(true);
    E("Saved");
  }
  const recordPayment = (body: Row, done: () => void) =>
    run(async () => {
      await save("business", body);
      done();
    });
  const versions = Object.fromEntries(
    products.map((p) => [p.sku, p.updatedAt]),
  );
  const filtered = products.filter(
    (p) =>
      (admin || !onlySaved || saved.includes(p.sku)) &&
      (!cat || cat === p.category) &&
      [p.name, p.brand, p.category, p.sku]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const lines = products.flatMap((p) => {
    const { cases = 0, pieces = 0 } = cart[p.sku] || {};
    return cases || pieces
      ? [
          {
            sku: p.sku,
            cases,
            pieces,
            amount:
              cases * (cases >= p.bulkCases ? p.wholesalePaise : p.casePaise) +
              pieces *
                (p.tiers || []).reduce(
                  (v: number, t: Row) => (pieces >= t.minimum ? t.price : v),
                  p.retailPaise,
                ),
          },
        ]
      : [];
  });
  const total = lines.reduce((s, l) => s + l.amount, 0);
  const tax = lines.reduce(
    (s, l) =>
      s +
      Math.round((l.amount * products.find((p) => p.sku === l.sku)?.gst) / 100),
    0,
  );
  const needsEstimate=site.shipping.enabled||!!coupon.trim();
  const estimateKey=JSON.stringify([lines,pincode,coupon.trim().toUpperCase(),data.siteVersion??null]);
  const verifiedEstimate=estimate?.key===estimateKey&&estimate?.siteVersion===(data.siteVersion??null)?estimate:null;
  const checkoutTotal=verifiedEstimate?.total??total+tax;
  const search = (
    <div className="search">
      <Search size={18} />
      <input
        aria-label="Search catalog"
        placeholder="Search by name, SKU or brand"
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
      <select
        aria-label="Category"
        value={cat}
        onChange={(e) => C(e.target.value)}
      >
        <option value="">All categories</option>
        {[...new Set(products.map((p) => p.category))].map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </div>
  );
  const feedback = error && <p role="alert">{error}</p>;
  const status = (x: Row, s: string) => (
    <button
      key={s}
      onClick={() =>
        confirm("Mark as " + s + "?") &&
        run(() => save("business", { id: x.id, status: s }))
      }
    >
      {s}
    </button>
  );
  const active = orders.filter(
    (x) => !["Cancelled", "Returned"].includes(x.status),
  );
  return (
    <div className="site-frame" style={!admin?theme(site):undefined}>
      {!admin&&<Announcement site={site}/>}
      <header>
        <Brand site={site}/>
        <nav>
          {!admin&&<SiteLinks links={site.header}/>}
          <a href={admin ? "#shop" : "#admin"}>{admin ? "Shop" : "Staff"}</a>
          {!admin ? (
            <button onClick={() => go(tab === "Cart" ? "Shop" : "Cart")}>
              <ShoppingBag size={17} />{" "}
              {tab === "Cart" ? "Shop" : "Cart · " + lines.length}
            </button>
          ) : (
            data.role && (
              <button
                onClick={() =>
                  run(async () => {
                    await api("logout", {});
                    location.reload();
                  })
                }
              >
                Sign out
              </button>
            )
          )}
        </nav>
      </header>
      <main className={admin && data.role ? "layout" : ""}>
        {admin && data.role && (
          <aside>
            <b>{data.name}</b>
            <small>{data.role.replace("_", " ")}</small>
            <select
              aria-label="Section"
              value={tab}
              onChange={(e) => go(e.target.value)}
            >
              {tabs.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            {tabs.map((t) => (
              <button
                key={t}
                className={t === tab ? "active" : ""}
                onClick={() => go(t)}
              >
                {t}
              </button>
            ))}
          </aside>
        )}
        <section aria-busy={busy}>
          {feedback}
          {admin && !data.role ? (
            <form
              className="login card"
              onSubmit={(e) => {
                const b = form(e);
                run(async () => {
                  const d = await api("login", b);
                  if (d.ok) {
                    L({});
                    await load(true);
                  } else L({ ...d, hasMail: !!b.mailCode });
                });
              }}
            >
              <ShieldCheck />
              <h1>Staff sign-in</h1>
              <Input label="Registered name" name="name" />
              <Input label="Work email" type="email" name="email" />
              <Input label="Password" name="password" type="password" />
              {(login.mail || login.hasMail) && (
                <Input label="Email verification code" name="mailCode" />
              )}
              {login.qr && (
                <>
                  <p>Scan in your authenticator or enter the setup key.</p>
                  <img src={login.qr} alt="Authenticator QR" />
                  <code>{login.key}</code>
                </>
              )}
              {(login.verify || login.qr) && (
                <Input label="Authenticator code" name="code" />
              )}
              <button disabled={busy}>Continue</button>
            </form>
          ) : (
            <>
              {!admin && tab !== "Cart" && !storefrontOpen && <div className="cms-card"><h1>{site.controls.maintenance?"Store temporarily closed":"Catalog unavailable"}</h1><p>{site.controls.maintenance?site.controls.maintenanceMessage:"Please check back soon."}</p><button onClick={()=>go("Cart")}>Track an order</button></div>}
              {!admin && tab !== "Cart" && storefrontOpen && (
                <>
                  <SiteHomepage site={site} products={products} selectCategory={c=>{C(c);Q("");showSaved(false);document.getElementById("store-catalog")?.scrollIntoView({behavior:"smooth"})}} selectProduct={sku=>{Q(sku);C("");showSaved(false);document.getElementById("store-catalog")?.scrollIntoView({behavior:"smooth"})}}/>
                  {data.customerLogin && site.controls.customerLogin && <Shopper onAccount={data=>setAccountSaved(data.signedIn?data.wishlist||[]:null)} />}
                  <div className="title" id="store-catalog">
                    {search}
                    {site.controls.wishlist&&<button
                      aria-pressed={onlySaved}
                      onClick={() => showSaved(!onlySaved)}
                    >
                      {onlySaved
                        ? "All products"
                        : "Wishlist · " + saved.length}
                    </button>}
                  </div>
                  <div className="grid">
                    {filtered.map((p) => (
                      <article className="card" key={p.sku}>
                        <Photo p={p} />
                        <small>
                          {p.category} · {p.sku}
                        </small>
                        <h3>{p.name}</h3>
                        {site.controls.wishlist&&<button
                          className="save-item"
                          aria-pressed={saved.includes(p.sku)}
                          disabled={busy}
                          onClick={() => {
                            if(accountSaved!==null){
                              run(async()=>setAccountSaved((await api("customer/wishlist",{sku:p.sku,saved:!saved.includes(p.sku)})).wishlist));
                              return;
                            }
                            const next = saved.includes(p.sku)
                              ? saved.filter((x) => x !== p.sku)
                              : [...saved, p.sku];
                            F(next);
                            try {
                              localStorage.setItem(
                                "savedSkus",
                                JSON.stringify(next),
                              );
                            } catch {
                              E("Wishlist saved for this session only");
                            }
                          }}
                        >
                          {saved.includes(p.sku) ? "♥ Saved" : "♡ Save"}
                        </button>}
                        {p.percent > 0 && (
                          <p className="offer">
                            {p.percent}% off · Prices include discount
                          </p>
                        )}
                        {p.tiers?.map((t: Row) => (
                          <small key={t.minimum}>
                            {t.minimum}+ loose pieces · {price(t.price)} each
                          </small>
                        ))}
                        <strong>{price(p.retailPaise)} / piece</strong>
                        <p>
                          {price(p.casePaise)} per case of {p.piecesPerCase}
                        </p>
                        <small>
                          {p.bulkCases}+ cases · {price(p.wholesalePaise)} each
                          · Min {p.minimum} pcs
                        </small>
                        {p.available && site.controls.checkoutEnabled ? (
                          <div className="pair">
                            {["pieces", "cases"].map((k) => (
                              <label key={k}>
                                {k}
                                <input
                                  type="number"
                                  min="0"
                                  max="9999"
                                  value={cart[p.sku]?.[k] ?? ""}
                                  placeholder="0"
                                  onChange={(e) => {
                                    K({
                                      ...cart,
                                      [p.sku]: {
                                        ...cart[p.sku],
                                        [k]: Number(e.target.value),
                                      },
                                    });
                                    U(crypto.randomUUID());
                                  }}
                                />
                              </label>
                            ))}
                          </div>
                        ) : (
                          <p>{site.controls.checkoutEnabled?"Sold out":"Online checkout unavailable"}</p>
                        )}
                      </article>
                    ))}
                  </div>
                  {!filtered.length && <p>No matching products</p>}
                  {site.controls.checkoutEnabled&&<button className="float" onClick={() => go("Cart")}>
                    Review cart · {price(total)}
                  </button>}
                </>
              )}
              {!admin && tab === "Cart" && (
                <>
                  <h1>Cart</h1>
                  {lines.map((l) => (
                    <article key={l.sku}>
                      {l.sku} · {l.pieces} pcs + {l.cases} cases ·{" "}
                      {price(l.amount)}
                      <button
                        onClick={() => {
                          K({ ...cart, [l.sku]: {} });
                          U(crypto.randomUUID());
                        }}
                      >
                        Remove
                      </button>
                    </article>
                  ))}
                  {lines.length>0&&(!storefrontOpen||!site.controls.checkoutEnabled)&&<p role="alert">Online checkout is temporarily unavailable.</p>}
                  {lines.length > 0 && storefrontOpen && site.controls.checkoutEnabled && (
                    <form
                      onSubmit={(e) => {
                        const b = form(e);
                        run(async () => {
                          if(needsEstimate&&!verifiedEstimate)throw Error("Check the current cart total first.");
                          const d = await api("orders", {
                            ...b,
                            interstate: !!b.interstate,
                            key: id,
                            lines,
                            pincode:site.shipping.enabled?pincode:"",coupon:coupon.trim().toUpperCase(),siteVersion:data.siteVersion??null,
                            expected: checkoutTotal,
                          });
                          R({ ...d, key: id });
                          K({});setEstimate(null);setCoupon("");
                          U(crypto.randomUUID());
                          await load(false);
                        });
                      }}
                    >
                      <Input label="Name" name="name" />
                      <Input label="Phone or email" name="contact" />
                      <Input label="Delivery address" name="address" />
                      <label>
                        <input type="checkbox" name="interstate" /> Interstate
                        delivery
                      </label>
                      {(site.shipping.enabled||site.couponEnabled)&&<div className="cms-checkout">
                        {site.shipping.enabled&&<label>Delivery PIN<input inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} required value={pincode} onChange={e=>{setPincode(e.target.value);U(crypto.randomUUID())}}/></label>}
                        {site.couponEnabled&&<label>Coupon code<input maxLength={32} value={coupon} onChange={e=>{setCoupon(e.target.value.toUpperCase());U(crypto.randomUUID())}}/></label>}
                        {needsEstimate&&<button type="button" disabled={busy||site.shipping.enabled&&!/^[1-9]\d{5}$/.test(pincode)} onClick={()=>run(async()=>{const quote=await api("orders/estimate",{lines,pincode,coupon:coupon.trim().toUpperCase()});if(quote.siteVersion!==(data.siteVersion??null)){await load(false);throw Error("Store pricing changed. Review the cart again.")}setEstimate({...quote,key:estimateKey})})}>Check total</button>}
                        {verifiedEstimate&&<p role="status">Merchandise {price(verifiedEstimate.subtotal)} · Discount {price(verifiedEstimate.discount)} · Delivery {price(verifiedEstimate.shippingPaise||0)} · GST {price(verifiedEstimate.tax)} · Total {price(verifiedEstimate.total)}</p>}
                      </div>}
                      <button disabled={busy||needsEstimate&&!verifiedEstimate}>
                        Place order · {price(checkoutTotal)} including{" "}
                        {price(verifiedEstimate?.tax??tax)} tax
                      </button>
                    </form>
                  )}
                  {receipt && (
                    <article>
                      {receipt.number} · {receipt.status} ·{" "}
                      {price(receipt.total)}
                      <p>Paid {price(receipt.paid || 0)}</p>
                      <p>Tracking key · {receipt.key}</p>
                      {receipt.shipment && (
                        <p>
                          {receipt.shipment.carrier} ·{" "}
                          {receipt.shipment.tracking}
                        </p>
                      )}
                      {receipt.refund > 0 && (
                        <p>Refund due {price(receipt.refund)}</p>
                      )}
                      {receipt.refunded > 0 && (
                        <p>Refunded {price(receipt.refunded)}</p>
                      )}
                      {data.online && (
                        <Payment
                          key={receipt.key}
                          receipt={receipt}
                          refresh={(key, update) =>
                            R((old) =>
                              old?.key === key ? { ...old, ...update } : old,
                            )
                          }
                        />
                      )}
                    </article>
                  )}
                  <form
                    onSubmit={(e) => {
                      const b = form(e);
                      run(async () => R({ ...(await api("track", b)), ...b }));
                    }}
                  >
                    <Input label="Tracking key" name="key" />
                    <button>Track order</button>
                  </form>
                </>
              )}
              {admin && (
                <>
                  <div className="title">
                    <h1>{tab}</h1>
                    <button onClick={() => run(() => load(true))}>
                      Refresh
                    </button>
                  </div>
                  {["Dashboard", "Reports"].includes(tab) && (
                    <>
                      <div className="grid">
                        {[
                          [
                            "Sales",
                            price(
                              active.reduce(
                                (s, x) => s + x.total - (x.credited || 0),
                                0,
                              ),
                            ),
                          ],
                          [
                            "Outstanding",
                            price(
                              active.reduce(
                                (s, x) =>
                                  s +
                                  Math.max(
                                    0,
                                    x.total - (x.credited || 0) - x.paid,
                                  ),
                                0,
                              ),
                            ),
                          ],
                          [
                            "Low stock",
                            products.filter((p) => p.stock <= p.low).length,
                          ],
                          [
                            "Inventory cost",
                            price(
                              products.reduce(
                                (s, p) => s + p.stock * p.purchasePaise,
                                0,
                              ),
                            ),
                          ],
                          [
                            "Pending",
                            orders.filter((o) => o.status === "Pending").length,
                          ],
                          [
                            "Gross margin",
                            price(
                              active.reduce(
                                (s, x) =>
                                  s +
                                  x.total -
                                  x.tax -
                                  (x.credited || 0) +
                                  (x.notes || []).reduce(
                                    (n: number, note: Row) => n + note.tax,
                                    0,
                                  ) -
                                  x.lines.reduce(
                                    (n: number, l: Row) =>
                                      n +
                                      (l.cost * (l.units - (l.returned || 0))) /
                                        l.units,
                                    0,
                                  ),
                                0,
                              ),
                            ),
                          ],
                        ].map(([l, v]) => (
                          <article className="card" key={l}>
                            <small>{l}</small>
                            <h2>{v}</h2>
                          </article>
                        ))}
                      </div>
                      <button
                        onClick={() =>
                          run(() =>
                            download(
                              "sales",
                              [
                                "Invoice",
                                "Status",
                                "Total INR",
                                "Paid INR",
                                "Credited INR",
                                "Refunded INR",
                              ],
                              orders.map((o) => [
                                o.number,
                                o.status,
                                o.total / 100,
                                o.paid / 100,
                                (o.credited || 0) / 100,
                                (o.refunded || 0) / 100,
                              ]),
                            ),
                          )
                        }
                      >
                        Export sales
                      </button>
                      <h2>Stock alerts</h2>
                      {products
                        .filter(
                          (p) =>
                            p.stock <= p.low ||
                            (p.expiry &&
                              Date.parse(p.expiry) < Date.now() + 2592e6),
                        )
                        .map((p) => (
                          <article key={p.sku}>
                            {p.name} · {p.stock} pcs · {p.expiry || "No expiry"}
                          </article>
                        ))}
                    </>
                  )}
                  {manager && ["Categories", "Brands"].includes(tab) && (
                    <Groups
                      key={tab}
                      kind={tab === "Categories" ? "category" : "brand"}
                      labels={
                        data.labels?.[
                          tab === "Categories" ? "category" : "brand"
                        ] || []
                      }
                      products={products}
                      submit={(body, el) =>
                        run(async () => {
                          await save("classification", body);
                          el?.reset();
                        })
                      }
                    />
                  )}
                  {tab === "Products" && (
                    <>
                      {["category", "brand"].map((k) => (
                        <datalist key={k} id={k + "-options"}>
                          {data.labels?.[k]?.map((v: string) => (
                            <option key={v} value={v} />
                          ))}
                        </datalist>
                      ))}
                      <button onClick={() => D({ key: crypto.randomUUID() })}>
                        Add product
                      </button>
                      <button
                        onClick={() =>
                          run(() =>
                            download("catalog", fields, products.map(values)),
                          )
                        }
                      >
                        Export Excel
                      </button>
                      {edit && (
                        <form
                          key={edit._id || edit.key || edit.name || "new"}
                          className="card"
                          onSubmit={(e) => {
                            const f = form(e);
                            run(() =>
                              save("products", {
                                rows: [row(columns.map((k) => f[k]))],
                                mode: edit._id ? "update" : "create",
                                versions: { [edit.sku]: edit.updatedAt },
                                commit: true,
                              }),
                            );
                          }}
                        >
                          <div className="grid">
                            {columns.map((k, i) => (
                              <label key={k}>
                                {fields[i]}
                                <input
                                  name={k}
                                  list={
                                    i === 2 || i === 3
                                      ? k + "-options"
                                      : undefined
                                  }
                                  readOnly={!!edit._id && i === 0}
                                  defaultValue={values(edit)[i]}
                                  type={
                                    i === 15
                                      ? "date"
                                      : i >= 4 && i <= 13
                                        ? "number"
                                        : "text"
                                  }
                                  min="0"
                                  step="any"
                                  required={i !== 3 && i < 14}
                                />
                              </label>
                            ))}
                          </div>
                          <button>Save product</button>
                          <button type="button" onClick={() => D(null)}>
                            Cancel
                          </button>
                        </form>
                      )}
                    </>
                  )}
                  {["Products", "Inventory"].includes(tab) && (
                    <>
                      {search}
                      {filtered.map((p) => (
                        <article key={p.sku}>
                          <div>
                            <b>{p.name}</b>
                            <p>
                              {p.sku} · {p.stock} pieces ·{" "}
                              {Math.floor(p.stock / p.piecesPerCase)} cases +{" "}
                              {p.stock % p.piecesPerCase} loose
                              <small>
                                Damaged {p.damaged || 0} · Expired{" "}
                                {p.expired || 0}
                              </small>
                            </p>
                          </div>
                          {tab === "Products" ? (
                            <div>
                              <button
                                onClick={() => {
                                  D(p);
                                  window.scrollTo(0, 0);
                                }}
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => {
                                  D({ ...p, _id: null, sku: "", stock: 0 });
                                  window.scrollTo(0, 0);
                                }}
                              >
                                Duplicate
                              </button>
                              <button
                                onClick={() =>
                                  confirm("Archive " + p.name + "?") &&
                                  run(() => save("archive", { id: p._id }))
                                }
                              >
                                Archive
                              </button>
                            </div>
                          ) : (
                            <form
                              onSubmit={(e) => {
                                const f = form(e),
                                  target = e.currentTarget;
                                run(async () => {
                                  await save("stock", {
                                    id: p._id,
                                    reason: f.reason,
                                    reference: crypto.randomUUID(),
                                    kind: f.kind,
                                    delta:
                                      (["damage", "expire"].includes(f.kind)
                                        ? -1
                                        : 1) *
                                      (Number(f.delta) +
                                        Number(f.cases) * p.piecesPerCase),
                                  });
                                  target.reset();
                                });
                              }}
                            >
                              <label>
                                Stock action
                                <select name="kind">
                                  <option value="adjust">
                                    Adjust available (+/−)
                                  </option>
                                  <option value="damage">Remove damaged</option>
                                  <option value="expire">Remove expired</option>
                                  <option value="recover">
                                    Restore damaged
                                  </option>
                                </select>
                              </label>
                              <small>
                                Use positive counts for removals and
                                restorations.
                              </small>
                              <label>
                                Cases
                                <input
                                  name="cases"
                                  type="number"
                                  defaultValue="0"
                                />
                              </label>
                              <label>
                                Pieces
                                <input
                                  name="delta"
                                  type="number"
                                  defaultValue="0"
                                />
                              </label>
                              <Input label="Reason" name="reason" />
                              <button>Adjust</button>
                            </form>
                          )}
                        </article>
                      ))}
                    </>
                  )}
                  {tab === "Pricing" && manager && (
                    <>
                      {search}
                      <p>
                        Quantity tiers apply to loose pieces. Enter increasing
                        quantities and decreasing unit prices. Promotions apply
                        to all prices on the selected UTC dates. Set zero to
                        turn off.
                      </p>
                      {filtered.map((p) => (
                        <Pricing
                          key={p._id + p.updatedAt}
                          product={p}
                          submit={(b) => run(() => save("pricing", b))}
                        />
                      ))}
                    </>
                  )}
                  {tab === "Images" && manager && (
                    <Images
                      products={products}
                      refresh={() => run(() => load(true))}
                    />
                  )}
                  {tab === "Warehouses" && (
                    <>
                      {search}
                      {filtered.map((p) => (
                        <Warehouse
                          key={p._id + p.updatedAt}
                          p={p}
                          submit={(b) => run(() => save("lots", b))}
                        />
                      ))}
                    </>
                  )}
                  {tab === "Import" && (
                    <>
                      <p>
                        Prices in rupees, quantities in pieces. Updates replace
                        all listed fields including stock. Use up to 500 rows.
                      </p>
                      <button
                        onClick={() =>
                          run(() => download("template", fields, []))
                        }
                      >
                        Excel template
                      </button>
                      <select
                        value={mode}
                        onChange={(e) => {
                          P(undefined);
                          M(e.target.value);
                        }}
                      >
                        <option value="create">Create only</option>
                        <option value="update">Update only</option>
                      </select>
                      <input
                        key={mode}
                        type="file"
                        accept=".xlsx,.csv"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          P(undefined);
                          if (file)
                            run(async () =>
                              P({
                                ...(await api("products", {
                                  mode,
                                  rows: await parse(file),
                                })),
                                versions,
                              }),
                            );
                        }}
                      />
                      {preview && (
                        <>
                          <p>
                            {preview.valid.length} valid ·{" "}
                            {preview.errors.length} errors
                          </p>
                          {preview.errors.map((x: Row) => (
                            <p key={x.row}>
                              Row {x.row} · {x.error}
                            </p>
                          ))}
                          <button
                            disabled={busy || !!preview.errors.length}
                            onClick={() =>
                              confirm("Commit all reviewed rows?") &&
                              run(() =>
                                save("products", {
                                  mode,
                                  rows: preview.valid,
                                  versions: preview.versions,
                                  commit: true,
                                }),
                              )
                            }
                          >
                            Confirm {mode}
                          </button>
                          {preview.valid.map((p: Row) => (
                            <article key={p.sku}>
                              {p.sku} · {p.name} · {p.stock} pcs ·{" "}
                              {price(p.retailPaise)}
                              <details>
                                <summary>All fields</summary>
                                {fields.map((f, i) => (
                                  <p key={f}>
                                    {f} · {values(p)[i]}
                                  </p>
                                ))}
                              </details>
                            </article>
                          ))}
                        </>
                      )}
                    </>
                  )}
                  {tab === "Suppliers" && (
                    <>
                      <form
                        onSubmit={(e) => {
                          const f = form(e);
                          run(() =>
                            save("business", { ...f, kind: "supplier" }),
                          );
                        }}
                      >
                        <Input name="code" label="Supplier code" />
                        <Input name="name" label="Supplier" />
                        <Input name="contact" label="Contact" />
                        <button>Save supplier</button>
                      </form>
                      {suppliers.map((x) => (
                        <article key={x.key}>
                          {x.key} · {x.data.name} · {x.data.contact}
                          <strong>
                            Due{" "}
                            {price(
                              entries
                                .filter(
                                  (e) =>
                                    e.kind === "purchase" &&
                                    e.data.status === "Received" &&
                                    e.data.supplier === x.key,
                                )
                                .reduce(
                                  (sum, e) =>
                                    sum +
                                    e.data.cost * e.data.pieces -
                                    (e.data.paid || 0),
                                  0,
                                ),
                            )}
                          </strong>
                        </article>
                      ))}
                    </>
                  )}
                  {tab === "Purchases" && (
                    <>
                      <form
                        onSubmit={(e) => {
                          const f = form(e);
                          run(() =>
                            save("business", {
                              ...f,
                              kind: "purchase",
                              reference: crypto.randomUUID(),
                              pieces: Number(f.pieces),
                              cost: Math.round(Number(f.cost) * 100),
                            }),
                          );
                        }}
                      >
                        <label>
                          Supplier
                          <select required name="supplier">
                            {suppliers.map((x) => (
                              <option value={x.key} key={x.key}>
                                {x.data.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Product
                          <select name="sku" required>
                            {products.map((p) => (
                              <option key={p.sku}>{p.sku}</option>
                            ))}
                          </select>
                        </label>
                        <Input name="pieces" label="Pieces" type="number" />
                        <Input name="cost" label="Unit cost ₹" type="number" />
                        <button>Create purchase order</button>
                      </form>
                      {entries
                        .filter((x) => x.kind === "purchase")
                        .map((x) => (
                          <article key={x.key}>
                            {x.data.supplier} · {x.data.sku} × {x.data.pieces} ·{" "}
                            {price(x.data.cost * x.data.pieces)} ·{" "}
                            {x.data.status}
                            {x.data.status === "Received" && (
                              <SupplierPayment
                                record={x}
                                submit={recordPayment}
                              />
                            )}
                            {x.data.status === "Ordered" &&
                              status({ id: x._id }, "Received")}
                          </article>
                        ))}
                    </>
                  )}
                  {tab === "Customers" && (
                    <Customers
                      entries={entries}
                      orders={orders}
                      submit={recordPayment}
                    />
                  )}
                  {tab === "Quotations" && (
                    <Quotations
                      entries={entries}
                      products={products}
                      submit={recordPayment}
                      open={I}
                    />
                  )}
                  {tab === "Orders" && (
                    <>
                      <input
                        placeholder="Find by invoice or customer"
                        value={q}
                        onChange={(e) => Q(e.target.value)}
                      />
                      {orders
                        .filter((x) =>
                          (x.number + x.name + x.contact)
                            .toLowerCase()
                            .includes(q.toLowerCase()),
                        )
                        .map((x) => (
                          <article key={x.id}>
                            <div>
                              <b>
                                {x.number} · {x.name}
                              </b>
                              <p>
                                {x.status} · {price(x.total)} · Paid{" "}
                                {price(x.paid)}
                              </p>
                              {x.payments?.map((p:Row)=><small key={p.reference}>{p.reference} · {price(p.amount)}</small>)}
                              {x.refunds?.map((p:Row)=><small key={p.reference}>Refund {p.reference} · {price(p.amount)}</small>)}
                              {x.refund > 0 && (
                                <p>Refund due {price(x.refund)}</p>
                              )}
                            </div>
                            <div>
                              {x.refunded > 0 && (
                                <p>
                                  Refunded {price(x.refunded)} ·{" "}
                                  {x.refundReference}
                                </p>
                              )}
                              {x.gatewayOrder &&
                                x.paid < x.total - (x.credited || 0) && (
                                  <p>Online payment initiated</p>
                                )}
                              {x.gatewayRefunds?.map((g:Row)=><small key={g.receipt}>Online refund · {price(g.amount)} · {g.status}{g.id?" · "+g.id:""}</small>)}
                              {manager&&x.paymentId&&(data.gatewayRefunds||x.gatewayRefunds?.some((g:Row)=>["starting","pending"].includes(g.status)))&&x.refund>0&&!x.gatewayRefunds?.some((g:Row)=>g.status==="failed")&&<button onClick={()=>{const pending=x.gatewayRefunds?.some((g:Row)=>["starting","pending"].includes(g.status));if(pending||confirm("Submit the eligible refund to the original payment method?"))run(()=>save("pay/refund",{id:x.id,version:x.updatedAt}))}}>{x.gatewayRefunds?.some((g:Row)=>["starting","pending"].includes(g.status))?"Check / retry online refund":"Refund online"}</button>}
                              {x.refund > 0 && manager && !x.gatewayRefunds?.some((g:Row)=>["starting","pending"].includes(g.status)) && (
                                <form
                                  onSubmit={(e) => {
                                    const b = form(e);
                                    if (
                                      confirm(
                                        "Confirm funds were refunded externally?",
                                      )
                                    )
                                      run(() =>
                                        save("business", {
                                          id: x.id,
                                          refundReference: b.reference,
                                        }),
                                      );
                                  }}
                                >
                                  <Input
                                    label="External refund reference"
                                    name="reference"
                                  />
                                  <button>Record completed refund</button>
                                </form>
                              )}
                              {manager&&<CarrierBooking order={x} configured={!!data.shiprocket} refresh={()=>load(true)}/>}
                              <Fulfilment
                                key={x.id + x.status}
                                order={x}
                                submit={recordPayment}
                              />
                              <button onClick={() => I(x)}>Invoice</button>
                              {(
                                (
                                  {
                                    Pending: ["Confirmed", "Cancelled"],
                                    Confirmed: ["Cancelled"],
                                    Shipped: ["Delivered"],
                                    Delivered: ["Returned"],
                                  } as Row
                                )[x.status] || []
                              ).filter((s:string)=>s!=="Cancelled"||!x.courierBooking||x.courierBooking.state==="cancelled").map((s: string) => status(x, s))}
                            </div>
                            {!["Cancelled", "Returned"].includes(x.status) &&
                              !x.gatewayOrder &&
                              x.paid < x.total - (x.credited || 0) && (
                                <form
                                  onSubmit={(e) => {
                                    const f = form(e);
                                    run(() =>
                                      save("business", {
                                        id: x.id,
                                        payment: Math.round(
                                          Number(f.amount) * 100,
                                        ),
                                        reference:f.reference,
                                      }),
                                    );
                                  }}
                                >
                                  <Input
                                    label="Payment received ₹"
                                    type="number"
                                    name="amount"
                                  />
                                  <Input label="Payment receipt reference" name="reference"/>
                                  <button>Record payment</button>
                                </form>
                              )}
                          </article>
                        ))}
                    </>
                  )}
                  {invoice && (
                    <div className="overlay">
                      <div className="paper">
                        <nav>
                          <button onClick={() => window.print()}>
                            Print / Save PDF
                          </button>
                          <button onClick={() => I(undefined)}>Close</button>
                        </nav>
                        {invoice.seller.logo && (
                          <img src={invoice.seller.logo} alt="Logo" />
                        )}
                        <h2>{invoice.seller.company}</h2>
                        {invoice.seller.address}
                        <p>
                          {invoice.seller.gstin &&
                            "GSTIN " + invoice.seller.gstin}
                        </p>
                        <h1>
                          {invoice.validUntil ? "Quotation" : "Invoice"}{" "}
                          {invoice.number}
                        </h1>
                        {invoice.validUntil && (
                          <p>Valid through {invoice.validUntil}</p>
                        )}
                        {new Date(invoice.date).toLocaleDateString("en-IN")} ·{" "}
                        {invoice.status}
                        <p>
                          Bill to {invoice.name} · {invoice.contact} ·{" "}
                          {invoice.address}
                        </p>
                        {invoice.lines.map((l: Row) => (
                          <article key={l.sku}>
                            {l.name} · HSN {l.hsn} · {l.cases} × {price(l.rate)}{" "}
                            + {l.pieces} × {price(l.pieceRate)} · GST {l.gst}% ·{" "}
                            {price(l.amount)}
                          </article>
                        ))}
                        <p>
                          Subtotal {price(invoice.subtotal)} · Discount{" "}
                          {price(invoice.discount)}
                        </p>
                        {invoice.shippingPaise!==undefined&&<p>Delivery charge {price(invoice.shippingPaise)} · GST {invoice.shippingGst}% · Delivery PIN {invoice.deliveryPin}</p>}
                        {invoice.coupon&&<p>Coupon {invoice.coupon}</p>}
                        {invoice.interstate
                          ? "IGST " + price(invoice.tax)
                          : "CGST " +
                            price(Math.floor(invoice.tax / 2)) +
                            " · SGST " +
                            price(Math.ceil(invoice.tax / 2))}
                        <h2>Total {price(invoice.total)}</h2>
                        {invoice.notes?.map((note: Row) => (
                          <article className="card" key={note.number}>
                            <h3>Credit note {note.number}</h3>
                            <p>
                              {new Date(note.date).toLocaleDateString("en-IN")}{" "}
                              · {note.reason}
                            </p>
                            {note.items.map((line: Row) => (
                              <p key={line.sku}>
                                {line.sku} · {line.units} pcs ·{" "}
                                {price(line.taxable)} + GST {price(line.gst)}
                              </p>
                            ))}
                            {note.deliveryCredit>0&&<p>Delivery credit {price(note.deliveryCredit)}</p>}
                            <b>Credit {price(note.total)}</b>
                          </article>
                        ))}
                        {!invoice.validUntil && (
                          <>
                            Paid {price(invoice.paid)} · Balance{" "}
                            {price(
                              ["Cancelled", "Returned"].includes(invoice.status)
                                ? 0
                                : Math.max(
                                    0,
                                    invoice.total -
                                      (invoice.credited || 0) -
                                      invoice.paid,
                                  ),
                            )}
                            {invoice.refund > 0 && (
                              <> · Refund due {price(invoice.refund)}</>
                            )}
                            {invoice.refunded > 0 && (
                              <>
                                {" "}
                                · Refunded {price(invoice.refunded)} ·{" "}
                                {invoice.refundReference}
                              </>
                            )}
                          </>
                        )}
                        <p>{invoice.seller.terms}</p>
                      </div>
                    </div>
                  )}
                  {tab === "Staff" && (
                    <>
                      <form
                        onSubmit={(e) => {
                          const f = form(e),
                            el = e.currentTarget;
                          run(async () => {
                            await save("staff", { ...f, active: true });
                            el.reset();
                          });
                        }}
                      >
                        <Input label="Full name" name="name" />
                        <Input label="Email" name="email" type="email" />
                        <Input
                          label="Password · 14+ characters"
                          name="password"
                          type="password"
                        />
                        <select name="role">
                          <option>employee</option>
                          <option>manager</option>
                          <option>tenant_admin</option>
                        </select>
                        <button>Add staff</button>
                      </form>
                      {data.staff.map((x: Row) => (
                        <article key={x._id}>
                          {x.name} · {x.email} · {x.role}
                          {x.role !== "super_admin" && (
                            <>
                              <select
                                value={x.role}
                                onChange={(e) => {
                                  const role = e.target.value;
                                  run(() =>
                                    save("staff", {
                                      id: x._id,
                                      role,
                                      active: x.active,
                                    }),
                                  );
                                }}
                              >
                                <option>employee</option>
                                <option>manager</option>
                                <option>tenant_admin</option>
                              </select>
                              <button
                                onClick={() =>
                                  run(() =>
                                    save("staff", {
                                      id: x._id,
                                      role: x.role,
                                      active: !x.active,
                                    }),
                                  )
                                }
                              >
                                {x.active ? "Disable" : "Enable"}
                              </button>
                              <StaffReset id={x._id} submit={(body,done)=>run(async()=>{await save("staff/reset",body);done()})}/>
                            </>
                          )}
                        </article>
                      ))}
                    </>
                  )}
                  {tab === "Settings" && (
                    <>
                    <form
                      onSubmit={(e) => {
                        const f = form(e);
                        run(() =>
                          save("business", {
                            ...f,
                            kind: "settings",
                            emailOtpEnabled: !!f.emailOtpEnabled,
                          }),
                        );
                      }}
                    >
                      {["company", "address", "gstin", "terms", "logo"].map(
                        (k) => (
                          <Input
                            key={k}
                            label={k === "logo" ? "Logo HTTPS URL" : k}
                            name={k}
                            value={data.settings[k]}
                            optional={["gstin", "logo"].includes(k)}
                          />
                        ),
                      )}
                      <label>
                        <input
                          type="checkbox"
                          name="emailOtpEnabled"
                          disabled={
                            !data.mailVerified && !data.settings.emailOtpEnabled
                          }
                          defaultChecked={data.settings.emailOtpEnabled}
                        />{" "}
                        Email verification before authenticator{" "}
                        {data.mailVerified ? "" : data.mailReady ? "· Confirm delivery in Integrations" : "· SMTP unavailable"}
                      </label>
                      <button>Save settings</button>
                    </form>
                    </>
                  )}
                  {tab==="Website CMS"&&manager&&<WebsiteCMS products={products} onPublished={()=>load(true)}/>}
                  {tab==="Integrations"&&root&&<IntegrationSettings onMailVerified={()=>void run(()=>load(true))}/>}
                  {tab==="Audit"&&<AuditHistory root={root}/>}
                  {tab==="Movements" && (
                    <>
                      <input
                        placeholder="Filter by action, record or actor"
                        value={q}
                        onChange={(e) => Q(e.target.value)}
                      />
                      {(data.moves||[])
                        .filter((x: Row) =>
                          JSON.stringify(x)
                            .toLowerCase()
                            .includes(q.toLowerCase()),
                        )
                        .map((x: Row) => (
                          <article key={x._id}>
                            <div>
                              <b>
                                {x.action || x.reason} {x.outcome || x.delta}
                              </b>
                              <small>
                                {new Date(
                                  x.occurredAt || x.createdAt,
                                ).toLocaleString()}{" "}
                                · {x.actorId || "Guest"} ·{" "}
                                {x.resourceId || x.productId}
                              </small>
                              {x.changes?.map((c: Row) => (
                                <p key={c.field}>
                                  {c.field} · {JSON.stringify(c.before)} →{" "}
                                  {JSON.stringify(c.after)}
                                </p>
                              ))}
                            </div>
                          </article>
                        ))}
                    </>
                  )}
                </>
              )}
            </>
          )}
        </section>
      </main>
      {!admin&&<SiteFooter site={site}/>}
    </div>
  );
}
