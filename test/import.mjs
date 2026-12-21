import test from "node:test";
import assert from "node:assert/strict";
import Excel from "exceljs";
import { fields, parse } from "../app/data.ts";
const sample = [
  "A",
  "Chips",
  "Food",
  "",
  2.5,
  5,
  100,
  95,
  24,
  5,
  1,
  120,
  5,
  5,
  "0123",
  "",
  "",
];
test("CSV and XLSX agree, preserve HSN and convert to paise", async () => {
  const wb = new Excel.Workbook();
  const ws = wb.addWorksheet("Products");
  ws.addRows([fields, sample]);
  const a = await parse(new File([await wb.xlsx.writeBuffer()], "sample.xlsx"));
  const b = await parse(
    new File([fields.join(",") + "\n" + sample.join(",")], "sample.csv"),
  );
  assert.deepEqual(a, b);
  assert.equal(a[0].hsn, "0123");
  assert.equal(b[0].purchasePaise, 250);
});
test("reject incorrect headers and invalid prices", async () => {
  await assert.rejects(
    parse(new File(["name,sku\na,b"], "wrong.csv")),
    /headers/,
  );
  await assert.rejects(
    parse(
      new File(
        [fields.join(",") + "\n" + sample.join(",").replace("2.5", "-1")],
        "bad.csv",
      ),
    ),
    /Row 2/,
  );
});
