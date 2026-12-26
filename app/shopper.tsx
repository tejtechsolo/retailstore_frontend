import { useEffect, useState } from "react";
import { api, price, Row } from "./data";
export function Shopper({onAccount}:{onAccount:(data:Row)=>void}) {
  const [buyer, set] = useState<Row>(),
    [email, E] = useState(""),
    [error, M] = useState(""),
    [busy, B] = useState(false);
  async function run(fn: () => Promise<void>) {
    B(true);
    M("");
    try {
      await fn();
    } catch (e) {
      M((e as Error).message);
    } finally {
      B(false);
    }
  }
  const refresh = async () => {const data=await api("customer");set(data);onAccount(data)};
  useEffect(() => {
    void run(refresh);
  }, []);
  return (
    <details>
      <summary>
        {buyer?.signedIn ? "My orders · " + buyer.email : "Customer sign-in"}
      </summary>
      {error && <p role="alert">{error}</p>}
      {buyer?.signedIn ? (
        <>
          <button disabled={busy} onClick={() => run(refresh)}>
            Refresh orders
          </button>
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await api("customer/logout", {});
                set({ signedIn: false });
                onAccount({signedIn:false});
                E("");
              })
            }
          >
            Sign out
          </button>
          {!buyer.orders.length && <p>No purchases made while signed in.</p>}
          {buyer.orders.map((o: Row) => (
            <article key={o.number}>
              <b>
                {o.number} · {o.status}
              </b>
              {new Date(o.date).toLocaleDateString("en-IN")} · {price(o.total)}
              {o.shipment && (
                <span>
                  {o.shipment.carrier} · {o.shipment.tracking} {o.shipment.deliveryStatus||""}
                </span>
              )}
              {o.refund > 0 && <span>Refund due {price(o.refund)}</span>}
            </article>
          ))}
        </>
      ) : (
        <>
          <p>
            Sign in to keep your next orders together. Guest purchases use a
            private tracking key.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(async () => {
                if (email) {
                  await api("customer/verify", { email, code: f.get("code") });
                  await refresh();
                } else {
                  const value = String(f.get("email"));
                  await api("customer/code", { email: value });
                  E(value);
                }
              });
            }}
          >
            <label>
              Customer email
              <input name="email" type="email" required readOnly={!!email} />
            </label>
            {email && (
              <label>
                Email code
                <input
                  name="code"
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                />
              </label>
            )}
            <button disabled={busy}>
              {email ? "Verify code" : "Email me a code"}
            </button>
            {email && (
              <button type="button" onClick={() => E("")}>
                Start over
              </button>
            )}
          </form>
        </>
      )}
    </details>
  );
}
export function Pricing({
  product: p,
  submit,
}: {
  product: Row;
  submit: (b: Row) => void;
}) {
  const prev = p.pricing || {},
    [count, C] = useState<number>(prev.tiers?.length || 0);
  return (
    <details>
      <summary>
        {p.sku} · {p.name} · {price(p.retailPaise)} per piece{" "}
        {prev.percent > 0 && " · " + prev.percent + "% scheduled"}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            percent = Number(f.get("percent"));
          submit({
            id: p._id,
            version: p.updatedAt,
            percent,
            start: percent ? f.get("start") : undefined,
            end: percent ? f.get("end") : undefined,
            tiers: Array.from({ length: count }, (_, i) => ({
              minimum: Number(f.get("minimum" + i)),
              price: Math.round(Number(f.get("price" + i)) * 100),
            })),
          });
        }}
      >
        <label>
          Promotion %
          <input
            name="percent"
            type="number"
            required
            defaultValue={prev.percent || 0}
            min="0"
            max="95"
          />
        </label>
        <label>
          Starts
          <input type="date" name="start" defaultValue={prev.start} />
        </label>
        <label>
          Ends
          <input type="date" name="end" defaultValue={prev.end} />
        </label>
        {Array.from({ length: count }, (_, i) => (
          <div className="grid" key={i}>
            <label>
              Minimum pieces
              <input
                name={"minimum" + i}
                type="number"
                min="2"
                max="9999"
                defaultValue={prev.tiers?.[i]?.minimum}
                required
              />
            </label>
            <label>
              Price per piece ₹
              <input
                name={"price" + i}
                type="number"
                step="0.01"
                min="0.01"
                defaultValue={prev.tiers?.[i] ? prev.tiers[i].price / 100 : ""}
                required
              />
            </label>
          </div>
        ))}
        <button
          type="button"
          disabled={count >= 10}
          onClick={() => C(count + 1)}
        >
          Add tier
        </button>
        {count > 0 && (
          <button type="button" onClick={() => C(count - 1)}>
            Remove last tier
          </button>
        )}
        <button>Save pricing</button>
      </form>
    </details>
  );
}
