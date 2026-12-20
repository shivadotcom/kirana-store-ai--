import test from "node:test";
import assert from "node:assert/strict";
import {
  lookupBarcodeForInbound,
  searchCatalogWithRegion,
  upsertGrnQueueRow,
  commitGrnBatch,
  mergeOrCreateFefoBatch,
} from "./inboundEngine.js";
import { MASTER_CATALOG_SKUS } from "../data/masterCatalog.js";

test("lookupBarcodeForInbound matches known EAN-13 barcode in < 300ms", () => {
  const start = performance.now();
  const res = lookupBarcodeForInbound("8901262010012", [], "all");
  const elapsed = performance.now() - start;

  assert.equal(res.found, true);
  assert.equal(res.source, "catalog");
  assert.equal(res.category, "Dairy & Cold");
  assert.equal(res.isFastExpirable, true);
  assert.ok(elapsed < 300, `Expected lookup < 300ms, got ${elapsed}ms`);
});

test("lookupBarcodeForInbound prefers existing store product cost/MRP over catalog defaults", () => {
  const storeProducts = [
    {
      id: "store-1",
      name: "Parle-G Gluco Biscuits (800g)",
      category: "Snacks & Biscuits",
      unit: "Packets",
      barcode: "8901719101014",
      purchasePrice: 66,
      sellingPrice: 75,
      currentStock: 10,
    },
  ];
  const res = lookupBarcodeForInbound("8901719101014", storeProducts, "all");
  assert.equal(res.found, true);
  assert.equal(res.source, "store");
  assert.equal(res.purchasePrice, 66);
  assert.equal(res.sellingPrice, 75);
});

test("searchCatalogWithRegion boosts regional SKUs correctly", () => {
  const delhiResults = searchCatalogWithRegion("milk", [], "delhi_ncr", 10);
  const motherDairyIdx = delhiResults.findIndex((r) => r.name.includes("Mother Dairy"));
  assert.ok(motherDairyIdx >= 0, "Mother Dairy should appear in Delhi NCR milk search");

  const gujaratResults = searchCatalogWithRegion("wafers", [], "gujarat_west", 10);
  assert.equal(gujaratResults[0]?.name.includes("Balaji"), true);
});

test("scanning same barcode 5 times increments queue row to quantity 5", () => {
  let queue = [];
  for (let i = 0; i < 5; i += 1) {
    queue = upsertGrnQueueRow(queue, {
      barcode: "8901058852445",
      name: "Maggi 2-Minute Masala Noodles (70g)",
      category: "Instant Food",
      unit: "Packets",
      quantity: 1,
      purchasePrice: 12,
      sellingPrice: 14,
      expiryDate: "2027-06-01",
    });
  }
  assert.equal(queue.length, 1);
  assert.equal(queue[0].quantity, 5);
});

test("mergeOrCreateFefoBatch keeps existing batches sorted earliest-expiry-first", () => {
  const existing = {
    id: "prod-milk",
    name: "Amul Milk",
    currentStock: 5,
    expiryDate: "2026-12-25",
    batches: [
      { id: "b1", batchNo: "LOT-1", quantity: 5, expiryDate: "2026-12-25", purchasePrice: 25 },
    ],
  };
  const updated = mergeOrCreateFefoBatch(existing, {
    quantity: 10,
    expiryDate: "2026-12-22",
    purchasePrice: 25,
  });
  assert.equal(updated.currentStock, 15);
  assert.equal(updated.expiryDate, "2026-12-22");
  assert.equal(updated.batches[0].expiryDate, "2026-12-22");
  assert.equal(updated.batches[1].expiryDate, "2026-12-25");
});

test("commitGrnBatch handles 10-item GRN with unknown SKU and is idempotent on retry", () => {
  const nineKnown = MASTER_CATALOG_SKUS.slice(0, 9).map((sku) => ({
    barcode: sku.barcode,
    catalogSkuId: sku.catalogSkuId,
    name: sku.name,
    category: sku.category,
    unit: sku.unit,
    quantity: 4,
    purchasePrice: sku.defaultCost,
    sellingPrice: sku.defaultMrp,
    expiryDate: "2027-05-01",
    isFastExpirable: sku.isFastExpirable,
    needsEnrichment: false,
  }));

  const unknownRow = {
    barcode: "8909999000123",
    name: "Local Khakhra (200g)",
    category: "Snacks & Biscuits",
    unit: "Packets",
    quantity: 6,
    purchasePrice: 35,
    sellingPrice: 45,
    expiryDate: "",
    isFastExpirable: false,
    needsEnrichment: true,
  };

  const queueRows = [...nineKnown, unknownRow];
  const commitId = "grn-test-001";

  const first = commitGrnBatch({
    commitId,
    processedCommitIds: [],
    storeProducts: [],
    queueRows,
  });

  assert.equal(first.skippedDuplicate, false);
  assert.equal(first.committedCount, 10);
  assert.equal(first.updatedProducts.length, 10);
  assert.equal(first.enrichmentQueued, 1);

  const retry = commitGrnBatch({
    commitId,
    processedCommitIds: first.processedCommitIds,
    storeProducts: first.updatedProducts,
    queueRows,
  });

  assert.equal(retry.skippedDuplicate, true);
  assert.equal(retry.updatedProducts.length, 10);
  const maggiOrMilk = retry.updatedProducts.find((p) => p.barcode === nineKnown[0].barcode);
  assert.equal(maggiOrMilk.currentStock, 4);
});
