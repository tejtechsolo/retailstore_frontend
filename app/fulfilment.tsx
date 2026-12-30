import { useState } from "react";
import { Row, price } from "./data";
type Submit = (body: Row, done: () => void) => void;
export function Fulfilment({
  order: x,
  submit,
}: {
  order: Row;
  submit: Submit;
}) {
  return (
    <div>
      {x.shipment && (
        <p>
          {x.shipment.carrier} · {x.shipment.tracking} {x.shipment.deliveryStatus||""}
        </p>
      )}
      {["Confirmed", "Shipped"].includes(x.status) && (!x.courierBooking||x.courierBooking.state==="booked") && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            submit({ id: x.id, shipment: Object.fromEntries(f) }, () => {});
          }}
        >
          <label>
            Carrier
            <input name="carrier" required readOnly={!!x.courierBooking} defaultValue={x.shipment?.carrier} />
          </label>
          <label>
            Tracking number
            <input
              name="tracking"
              readOnly={!!x.courierBooking}
              required
              defaultValue={x.shipment?.tracking}
            />
          </label>
          <button>{x.status==="Confirmed" ? "Mark shipped" : "Update tracking"}</button>
        </form>
      )}
      {x.credited > 0 && (
        <p>
          Credited {price(x.credited)} · Net {price(x.total - x.credited)}
        </p>
      )}
      {x.status === "Delivered" && (!x.gatewayOrder || x.paymentId) && (
        <details>
          <summary>Return individual pieces</summary>
          {x.lines.map((l: Row) => {
            const remaining = l.units - (l.returned || 0);
            return (
              remaining > 0 && (
                <form
                  key={l.sku}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const el = e.currentTarget,
                      f = new FormData(el);
                    if (
                      confirm(
                        "Return inspected goods to saleable stock and issue a credit note?",
                      )
                    )
                      submit(
                        {
                          id: x.id,
                          returnUnits: Number(f.get("units")),
                          sku: l.sku,
                          reason: f.get("reason"),
                        },
                        () => el.reset(),
                      );
                  }}
                >
                  <label>
                    {l.sku} · {remaining} available
                    <input
                      type="number"
                      name="units"
                      required
                      min={1}
                      max={remaining}
                    />
                  </label>
                  <label>
                    Return reason
                    <input name="reason" required />
                  </label>
                  <button>Issue credit note</button>
                </form>
              )
            );
          })}
        </details>
      )}
    </div>
  );
}
export function Quotations({
  entries,
  products,
  submit,
  open,
}: {
  entries: Row[];
  products: Row[];
  submit: Submit;
  open: (x: Row) => void;
}) {
  const [count, setCount] = useState(1);
  const [tracking,setTracking]=useState("");
  return (
    <>
      <p>
        Check current catalog prices and stock. Saving a quotation does not
        reserve stock.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const el = e.currentTarget,
            f = new FormData(el);
          const lines = Array.from({ length: count }, (_, i) => ({
            sku: f.get("sku" + i),
            cases: Number(f.get("cases" + i)),
            pieces: Number(f.get("pieces" + i)),
          }));
          submit(
            {
              kind: "quotation",
              name: f.get("name"),
              address: f.get("address"),
              contact: f.get("contact"),
              validUntil: f.get("validUntil"),
              interstate: f.has("interstate"),
              discount: Math.round(Number(f.get("discount")) * 100),
              reference: crypto.randomUUID(),
              lines,
            },
            () => {
              el.reset();
              setCount(1);
            },
          );
        }}
      >
        <label>
          Customer name
          <input required name="name" />
        </label>
        <label>
          Contact
          <input required name="contact" />
        </label>
        <label>
          Address
          <input required name="address" />
        </label>
        <label>
          Valid through
          <input type="date" name="validUntil" required />
        </label>
        <label>
          Discount ₹
          <input
            name="discount"
            min="0"
            type="number"
            step=".01"
            defaultValue={0}
          />
        </label>
        <label>
          <input name="interstate" type="checkbox" /> Interstate
        </label>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="grid">
            <label>
              Product {i + 1}
              <select required name={"sku" + i}>
                {products.map((p) => (
                  <option key={p.sku} value={p.sku}>
                    {p.sku} · {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cases
              <input
                name={"cases" + i}
                type="number"
                defaultValue="0"
                min={0}
                max={9999}
              />
            </label>
            <label>
              Pieces
              <input
                name={"pieces" + i}
                type="number"
                defaultValue="1"
                min={0}
                max={9999}
              />
            </label>
          </div>
        ))}
        <button
          type="button"
          disabled={count >= 50}
          onClick={() => setCount(count + 1)}
        >
          Add line
        </button>
        {count > 1 && (
          <button type="button" onClick={() => setCount(count - 1)}>
            Remove last line
          </button>
        )}
        <button>Save quotation</button>
      </form>
      {tracking&&<article role="status"><div><b>Order created</b><p>Private tracking key · {tracking}</p><small>Share privately with the customer.</small></div><button onClick={()=>navigator.clipboard.writeText(tracking)}>Copy tracking key</button></article>}
      {entries
        .filter((x) => x.kind === "quotation")
        .map(({ data: x, _id }) => (
          <article key={x.number}>
            {x.number} · {x.name} · {price(x.total)} · Valid through{" "}
            {x.validUntil}
            <button onClick={() => open(x)}>View quotation</button>
            {x.status==="Converted"&&<small>Converted to {x.convertedOrder}</small>}
            {x.status==="Quotation"&&x.validUntil>=new Date().toISOString().slice(0,10)&&
              <button onClick={()=>{if(!confirm("Convert quotation and reserve stock?"))return;const reference=crypto.randomUUID();submit({kind:"convertQuotation",id:_id,reference},()=>setTracking(reference))}}>Convert to order</button>}
          </article>
        ))}
    </>
  );
}
