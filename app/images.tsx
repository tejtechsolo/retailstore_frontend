import { useState } from "react";
import { api, Row } from "./data";
type Match = {
  sku: string;
  name: string;
  body: string;
  version: string;
  status?: string;
};
async function match(files: File[], products: Row[]) {
  if (files.reduce((s, x) => s + x.size, 0) > 25000000)
    throw Error("Choose up to 25 MB");
  const entries = new Map<string, Uint8Array>(),
    catalog = new Map(products.map((p) => [p.sku, p]));
  let total = 0;
  function check(name: string, size: number) {
    if (name.endsWith("/")) return false;
    if (!/^[a-z0-9][a-z0-9._-]{0,79}\.(png|webp|jpe?g)$/i.test(name))
      throw Error("Use SKU filenames at the top level. Check " + name);
    const sku = name.slice(0, name.lastIndexOf(".")).toUpperCase();
    if (!catalog.has(sku)) throw Error("Unknown SKU " + sku);
    if (entries.has(sku)) throw Error("Duplicate SKU " + sku);
    if (entries.size >= 100 || size > 720000 || (total += size) > 25000000)
      throw Error("Limit 100 images, 720 KB each, 25 MB total");
    entries.set(sku, new Uint8Array());
    return true;
  }
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const add = (name: string, b: Uint8Array) =>
      entries.set(name.slice(0, name.lastIndexOf(".")).toUpperCase(), b);
    if (/\.zip$/i.test(file.name)) {
      const { unzipSync } = await import("fflate");
      const extracted = unzipSync(bytes, {
        filter: (f) => check(f.name, f.originalSize),
      });
      for (const [name, b] of Object.entries(extracted)) add(name, b);
    } else if (check(file.name, bytes.length)) add(file.name, bytes);
  }
  if (!entries.size) throw Error("No images found");
  return Array.from(entries, ([sku, b]) => {
    let raw = "";
    for (let i = 0; i < b.length; i += 8192)
      raw += String.fromCharCode(...b.subarray(i, i + 8192));
    const p = catalog.get(sku)!;
    return { sku, name: p.name, body: btoa(raw), version: p.updatedAt };
  });
}
export function Images({
  products,
  refresh,
}: {
  products: Row[];
  refresh: () => Promise<void>;
}) {
  const [rows, R] = useState<Match[]>([]),
    [busy, B] = useState(false),
    [message, M] = useState("");
  async function upload() {
    B(true);
    try {
      const result = [];
      for (const row of rows) {
        try {
          await api("images", {
            sku: row.sku,
            body: row.body,
            version: row.version,
          });
          result.push({ ...row, status: "Saved" });
        } catch (err) {
          result.push({ ...row, status: (err as Error).message });
        }
        M("Processed " + result.length + " of " + rows.length);
      }
      R(result);
      await refresh();
    } finally {
      B(false);
    }
  }
  return (
    <>
      <p>
        Choose JPG, PNG or WebP images, or a ZIP with no folders. Name each file
        after its SKU, for example CHIPS.jpg. Up to 100 files, 720 KB each and
        25 MB total.
      </p>
      <label>
        Product images
        <input
          type="file"
          multiple
          accept=".zip,.png,.jpg,.jpeg,.webp"
          disabled={busy}
          onChange={async (e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = "";
            B(true);
            M("");
            R([]);
            try {
              R(await match(files, products));
            } catch (err) {
              M((err as Error).message);
            } finally {
              B(false);
            }
          }}
        />
      </label>
      <p role="status">{message}</p>
      {rows.length > 0 && !rows[0].status && (
        <button disabled={busy} onClick={upload}>
          Replace images for {rows.length} products
        </button>
      )}
      {rows.map((row) => (
        <article key={row.sku}>
          <img
            width="68"
            height="68"
            style={{ objectFit: "contain" }}
            src={"data:image/png;base64," + row.body}
            alt={row.sku}
          />
          <strong>
            {row.sku} · {row.name}
          </strong>
          {row.status}
        </article>
      ))}
    </>
  );
}
