import test from "node:test";
import assert from "node:assert/strict";
import { parseProductLabelText, parseIndianStampDate } from "./labelOcrHelper.js";

test("parseIndianStampDate parses JAN-2028 and 31.07.2026 formats", () => {
  assert.equal(parseIndianStampDate("JAN-2028"), "2028-01-31");
  assert.equal(parseIndianStampDate("JUL-2026"), "2026-07-31");
  assert.equal(parseIndianStampDate("31.07.2026"), "2026-07-31");
});

test("parseProductLabelText extracts Batch, Expiry, and MRP from ON Creatine jar label", () => {
  const sampleOcr = `
    Batch No.: 0NC26027
    Mfg. Date: JUL-2026
    Exp. Date: JAN-2028
    MRP ₹: 619.00
    (incl. of all taxes)
    USP Rs. per g: 6.19
    PKD on: 31.07.2026 15:04
  `;
  const parsed = parseProductLabelText(sampleOcr);
  assert.equal(parsed.batchNo, "0NC26027");
  assert.equal(parsed.expiryDate, "2028-01-31");
  assert.equal(parsed.mrp, 619);
});

test("parseProductLabelText handles split-column dot-matrix OCR output without confusing USP", () => {
  const splitOcr = `
    Batch No.:
    Mfg. Date:
    Exp. Date:
    MRP:
    0NC26027
    JUL-2026
    JAN-2028
    619.00
    6.19
  `;
  const parsed = parseProductLabelText(splitOcr);
  assert.equal(parsed.batchNo, "0NC26027");
  assert.equal(parsed.expiryDate, "2028-01-31");
  assert.equal(parsed.mrp, 619);
});
