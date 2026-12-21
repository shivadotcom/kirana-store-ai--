import test from "node:test";
import assert from "node:assert/strict";
import { parseGs1Barcode } from "./barcodeHelper.js";

test("parseGs1Barcode parses GS1 Digital Link QR URL with GTIN, Batch, Expiry, Mfg, MRP", () => {
  const url = "https://id.gs1.org/01/08901262010012/10/0NC26027?17=280131&11=260731&3922=61900";
  const parsed = parseGs1Barcode(url);

  assert.equal(parsed.isGs1, true);
  assert.equal(parsed.lookupBarcode, "8901262010012");
  assert.equal(parsed.batchNo, "0NC26027");
  assert.equal(parsed.mfgDate, "2026-07-31");
  assert.equal(parsed.expiryDate, "2028-01-31");
  assert.equal(parsed.mrp, 619);
});

test("parseGs1Barcode parses parenthesized GS1 human-readable string", () => {
  const code = "(01)08901719101014(17)270600(10)LOT-99(3922)7800";
  const parsed = parseGs1Barcode(code);

  assert.equal(parsed.isGs1, true);
  assert.equal(parsed.lookupBarcode, "8901719101014");
  assert.equal(parsed.expiryDate, "2027-06-30"); // day "00" = last day of June 2027
  assert.equal(parsed.batchNo, "LOT-99");
  assert.equal(parsed.mrp, 78);
});

test("parseGs1Barcode parses raw GS1 DataMatrix stream with FNC1 GS separator", () => {
  const stream = "]d201089010588524451727051510B2026\x1d39221400";
  const parsed = parseGs1Barcode(stream);

  assert.equal(parsed.isGs1, true);
  assert.equal(parsed.lookupBarcode, "8901058852445");
  assert.equal(parsed.expiryDate, "2027-05-15");
  assert.equal(parsed.batchNo, "B2026");
  assert.equal(parsed.mrp, 14);
});
