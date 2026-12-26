import { Row, price } from "./data";
import { useState } from "react";
type Submit = (body: Row, done: () => void) => void;
export function Customers({
  entries,
  orders,
  submit,
}: {
  entries: Row[];
  orders: Row[];
  submit: Submit;
}) {
  const [query, filter] = useState(""),
    [active, edit] = useState<Row>();
  const customers = new Map<string, Row>();
  for (const o of orders) {
    const key = o.contact.trim().toLowerCase();
    const c = customers.get(key) || {
      ...o,
      id: undefined,
      contact: key,
      due: 0,
      count: 0,
      dispatchedDue: 0,
    };
    c.count++;
    if (!["Cancelled", "Returned"].includes(o.status))
      c.due += Math.max(0, o.total - (o.credited || 0) - o.paid);
    if (["Shipped","Delivered"].includes(o.status)) c.dispatchedDue += Math.max(0,o.total-(o.credited||0)-o.paid);
    customers.set(key, c);
  }
  for (const x of entries.filter((e) => e.kind === "customer")) {
    const c = customers.get(x.data.contact) || { count: 0, due: 0, dispatchedDue:0 };
    customers.set(x.data.contact, { ...c, ...x.data, id: x._id });
  }
  return (
    <>
      <div className="title">
        <input
          aria-label="Find customer"
          placeholder="Search name or contact"
          value={query}
          onChange={(e) => filter(e.target.value)}
        />
        <button onClick={() => edit({})}>Add customer</button>
      </div>
      {active && (
        <form
          key={active.contact || "new"}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            submit(
              {
                kind: "customer",
                id: active.id,
                name: f.get("name"),
                contact: f.get("contact"),
                address: f.get("address"),
                limit: Math.round(Number(f.get("limit")) * 100),
                enforceCredit: f.has("enforceCredit"),
              },
              () => edit(undefined),
            );
          }}
        >
          <label>
            Name
            <input name="name" required defaultValue={active.name} />
          </label>
          <label>
            Phone or email
            <input
              required
              readOnly={!!active.contact}
              name="contact"
              defaultValue={active.contact}
            />
          </label>
          <label>
            Address
            <input name="address" required defaultValue={active.address} />
          </label>
          <label>
            Credit ceiling ₹
            <input
              name="limit"
              min="0"
              step=".01"
              type="number"
              required
              defaultValue={(active.limit || 0) / 100}
            />
          </label>
          <label><input type="checkbox" name="enforceCredit" defaultChecked={!!active.enforceCredit}/> Enforce credit ceiling at dispatch</label>
          <button>Save customer</button>
          <button type="button" onClick={() => edit(undefined)}>
            Cancel
          </button>
        </form>
      )}
      <p>
        Balances group orders by contact. Enable enforcement to block unpaid dispatches over the ceiling. Zero with enforcement requires full payment.
      </p>
      {Array.from(customers.values())
        .filter((c) =>
          (c.name + " " + c.contact)
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .map((c) => (
          <article key={c.contact}>
            <div>
              <strong>{c.name}</strong>
              <small>
                {c.contact} · {c.address}
              </small>
            </div>
            <div>
              {c.count} orders · Due {price(c.due)}
              {(c.limit > 0 || c.enforceCredit) && (
                <small>
                  {c.enforceCredit?"Enforced limit":"Alert at"} {price(c.limit)} · Dispatched due {price(c.dispatchedDue)}
                  {c.dispatchedDue >= c.limit && " · Limit reached"}
                </small>
              )}
            </div>
            <button onClick={() => edit(c)}>
              {c.id ? "Edit" : "Create profile"}
            </button>
          </article>
        ))}
    </>
  );
}
export function SupplierPayment({
  record,
  submit,
}: {
  record: Row;
  submit: Submit;
}) {
  const p = record.data,
    balance = p.cost * p.pieces - (p.paid || 0);
  return (
    <div>
      <b>Due {price(balance)}</b>
      {p.payments?.map((m: Row) => (
        <small key={m.reference}>
          {new Date(m.date).toLocaleDateString("en-IN")} · {m.reference} ·{" "}
          {price(m.amount)}
        </small>
      ))}
      {balance > 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const el = e.currentTarget,
              f = new FormData(el);
            submit(
              {
                id: record._id,
                payment: Math.round(Number(f.get("payment")) * 100),
                reference: f.get("reference"),
              },
              () => el.reset(),
            );
          }}
        >
          <label>
            Paid ₹
            <input
              type="number"
              name="payment"
              min="0.01"
              max={balance / 100}
              step="0.01"
              required
            />
          </label>
          <label>
            Payment reference
            <input name="reference" required />
          </label>
          <button>Record supplier payment</button>
        </form>
      )}
    </div>
  );
}
