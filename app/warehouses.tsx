import { useState } from "react";
import { Row } from "./data";
export function Warehouse({
  p,
  submit,
}: {
  p: Row;
  submit: (body: Row) => void;
}) {
  const [source, S] = useState(-1),
    [action, A] = useState("transfer");
  const lots: Row[] = p.lots || [],
    loose = p.stock - lots.reduce((s, l) => s + l.units, 0);
  return (
    <article className="card">
      <h3>
        {p.name} · {p.sku}
      </h3>
      <p>
        {loose} unassigned · {p.stock} total pieces
      </p>
      {lots.map((l, i) => (
        <article key={i}>
          <strong>
            {l.warehouse} · {l.batch}
          </strong>
          <span>{l.units} pcs</span>
          <small>
            {l.expiry
              ? (l.expiry < new Date().toISOString().slice(0, 10)
                  ? "Expired "
                  : "Expires ") + l.expiry
              : "No batch expiry"}
          </small>
        </article>
      ))}
      {p.stock > 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            submit({
              id: p._id,
              version: p.updatedAt,
              source,
              action,
              warehouse: f.get("warehouse") || undefined,
              batch: f.get("batch") || undefined,
              expiry: f.get("expiry") || "",
              units: Number(f.get("units")),
              reference: crypto.randomUUID(),
            });
          }}
        >
          <label>
            Move from
            <select
              value={source}
              onChange={(e) => {
                S(Number(e.target.value));
                A("transfer");
              }}
            >
              <option value={-1}>Unassigned ({loose})</option>
              {lots.map((l, i) => (
                <option value={i} key={i}>
                  {l.warehouse} · {l.batch} · {l.expiry} ({l.units})
                </option>
              ))}
            </select>
          </label>
          {source >= 0 && (
            <label>
              Action
              <select value={action} onChange={(e) => A(e.target.value)}>
                <option value="transfer">Transfer</option>
                <option value="damage">Mark damaged</option>
                <option value="expire">Mark expired</option>
              </select>
            </label>
          )}
          {action === "transfer" && (
            <>
              <label>
                Destination warehouse
                <input name="warehouse" required maxLength={40} />
              </label>
              {source < 0 && (
                <>
                  <label>
                    Batch code
                    <input name="batch" maxLength={40} required />
                  </label>
                  <label>
                    Batch expiry
                    <input name="expiry" type="date" />
                  </label>
                </>
              )}
            </>
          )}
          <label>
            Pieces to move
            <input
              name="units"
              type="number"
              required
              min={1}
              max={source < 0 ? loose : lots[source].units}
            />
          </label>
          <button>Move stock</button>
        </form>
      )}
    </article>
  );
}
