export type Row = Record<string, any>;
export const columns = [
  "sku",
  "name",
  "category",
  "brand",
  "purchasePaise",
  "retailPaise",
  "casePaise",
  "wholesalePaise",
  "piecesPerCase",
  "bulkCases",
  "minimum",
  "stock",
  "low",
  "gst",
  "hsn",
  "expiry",
  "image",
];
export const fields = [
  "SKU",
  "Product name",
  "Category",
  "Brand",
  "Cost / piece",
  "Retail / piece",
  "Regular case",
  "Wholesale case",
  "Pieces per case",
  "Bulk from (cases)",
  "Minimum pieces",
  "Stock (pieces)",
  "Low stock at",
  "GST %",
  "HSN",
  "Expiry",
  "Image URL",
];
export const defaults = [
  "",
  "",
  "",
  "",
  0,
  0,
  0,
  0,
  12,
  5,
  1,
  0,
  10,
  0,
  "",
  "",
  "",
];
export const price = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    n / 100,
  );
export const values = (p: Row) =>
  columns.map((c, i) =>
    c.endsWith("Paise") ? (p[c] || 0) / 100 : (p[c] ?? defaults[i]),
  );
export function row(a: any[]) {
  return Object.fromEntries(
    columns.map((k, i) => {
      const s = String(a[i] ?? "").trim();
      if (typeof defaults[i] === "string") return [k, s];
      if (!/^\d+(\.\d{1,2})?$/.test(s)) throw Error("Invalid " + fields[i]);
      return [k, k.endsWith("Paise") ? Math.round(Number(s) * 100) : Number(s)];
    }),
  );
}
export async function api(path: string, body?: Row) {
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Store": "1" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const d = await r.json().catch(() => ({ error: "API unavailable" }));
  if (!r.ok || d.error) throw Error(d.error || "Request failed");
  return d;
}
export async function download(name: string, headers: string[], rows: any[][]) {
  const { Workbook } = (await import("exceljs")).default;
  const wb = new Workbook(),
    ws = wb.addWorksheet("Records");
  ws.addRow(headers);
  ws.getRow(1).font = { bold: true };
  ws.addRows(rows);
  ws.columns.forEach((c) => (c.width = 22));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([(await wb.xlsx.writeBuffer()) as BlobPart]),
  );
  a.download = name + ".xlsx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export async function parse(file: File) {
  if (file.size > 2000000) throw Error("File exceeds 2 MB");
  let data: any[][] = [];
  if (file.name.toLowerCase().endsWith(".csv")) {
    const { default: csv } = await import("papaparse");
    const parsed = csv.parse<string[]>(await file.text(), {
      skipEmptyLines: "greedy",
    });
    if (parsed.errors.length) throw Error(parsed.errors[0].message);
    data = parsed.data;
  } else {
    const { Workbook } = (await import("exceljs")).default,
      wb = new Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    wb.worksheets[0].eachRow({ includeEmpty: true }, (r) => {
      data.push(
        (r.values as any[])
          .slice(1)
          .map((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v)),
      );
    });
  }
  if (JSON.stringify(data.shift()) !== JSON.stringify(fields))
    throw Error("Use the exact template headers");
  return data.map((a, i) => {
    try {
      if (a.length > fields.length || a.some((x) => x && typeof x === "object"))
        throw Error("Remove formulas or extra columns");
      return row(a);
    } catch (e) {
      throw Error("Row " + (i + 2) + " · " + (e as Error).message);
    }
  });
}
