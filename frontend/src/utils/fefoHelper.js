// FEFO (First Expired, First Out) Inventory Engine
// Ensures stock with earliest expiry date is prioritized, picked, and sold first.

import { getExpiryStatus } from "./barcodeHelper.js";

/**
 * Normalizes product batches. Ensures every product has a valid batches array
 * sorted strictly by Expiry Date ascending (FEFO order).
 */
export function normalizeBatches(product) {
  if (!product) return [];

  let batches = [];
  if (Array.isArray(product.batches) && product.batches.length > 0) {
    batches = [...product.batches];
  } else {
    // Generate initial batch from product current stock and expiry date
    batches = [
      {
        id: `batch-${product.id}-default`,
        batchNo: product.barcode ? `LOT-${product.barcode.slice(-4)}` : "LOT-01",
        quantity: Math.max(0, Number(product.currentStock) || 0),
        expiryDate: product.expiryDate || "",
        receivedDate: product.lastRestockedDate || new Date().toISOString().split("T")[0],
        purchasePrice: product.purchasePrice || 0,
      },
    ];
  }

  // Sort by expiry date ascending:
  // Batches with earliest expiry come first (FEFO). Batches without expiry date come last.
  return batches.sort((a, b) => {
    if (!a.expiryDate && !b.expiryDate) return 0;
    if (!a.expiryDate) return 1;
    if (!b.expiryDate) return -1;
    return new Date(a.expiryDate) - new Date(b.expiryDate);
  });
}

/**
 * Get the active FEFO batch that must be sold FIRST.
 */
export function getFefoActiveBatch(product) {
  const batches = normalizeBatches(product);
  const activeBatches = batches.filter((b) => Number(b.quantity) > 0);
  if (!activeBatches.length) return null;

  return activeBatches[0]; // Earliest expiry batch with stock > 0
}

/**
 * Deduct units according to FEFO (First Expired, First Out).
 * Deducts from earliest expiring batch first. If quantity exceeds the first batch,
 * cascades into subsequent batches.
 * 
 * @param {object} product - The product record
 * @param {number} quantityToDeduct - Units sold
 * @returns {object} { updatedProduct, deductionLog, newTotalStock }
 */
function getTodayDateStr() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function isBatchExpired(expiryDate, todayStr = getTodayDateStr()) {
  if (!expiryDate) return false;
  const clean = String(expiryDate).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return false;
  return clean < todayStr;
}

/**
 * Returns total NON-EXPIRED (sellable) stock across all batches.
 * Expired stock is quarantined for distributor return/exchange and never listed online.
 */
export function getSellableStock(product, todayStr = getTodayDateStr()) {
  const batches = Array.isArray(product?.batches) ? product.batches : [];
  if (batches.length > 0) {
    return batches.reduce((sum, b) => {
      if (isBatchExpired(b?.expiryDate, todayStr)) return sum;
      return sum + Math.max(0, Number(b?.quantity) || 0);
    }, 0);
  }
  if (isBatchExpired(product?.expiryDate, todayStr)) {
    return 0;
  }
  return Math.max(0, Number(product?.currentStock) || 0);
}

export function deductStockFefo(product, quantityToDeduct) {
  const qtyToDeduct = Math.max(0, Number(quantityToDeduct) || 0);
  const batches = normalizeBatches(product);
  const todayStr = getTodayDateStr();

  let remainingToDeduct = qtyToDeduct;
  const deductionLog = [];

  const updatedBatches = batches.map((batch) => {
    if (remainingToDeduct <= 0) return batch;
    // Skip expired batches so they are NEVER picked for customer orders
    if (isBatchExpired(batch.expiryDate, todayStr)) return batch;

    const available = Math.max(0, Number(batch.quantity) || 0);
    if (available <= 0) return batch;

    if (available >= remainingToDeduct) {
      deductionLog.push({
        batchId: batch.id,
        batchNo: batch.batchNo || "Main Batch",
        expiryDate: batch.expiryDate,
        deductedQty: remainingToDeduct,
        remainingInBatch: available - remainingToDeduct,
      });
      const newQty = available - remainingToDeduct;
      remainingToDeduct = 0;
      return { ...batch, quantity: newQty };
    } else {
      // Partially fulfill from this batch and exhaust it
      deductionLog.push({
        batchId: batch.id,
        batchNo: batch.batchNo || "Main Batch",
        expiryDate: batch.expiryDate,
        deductedQty: available,
        remainingInBatch: 0,
      });
      remainingToDeduct -= available;
      return { ...batch, quantity: 0 };
    }
  });

  // Calculate new total stock
  const newTotalStock = updatedBatches.reduce((acc, b) => acc + (Number(b.quantity) || 0), 0);

  // Active batches remaining
  const remainingActiveBatches = updatedBatches.filter((b) => b.quantity > 0);
  const earliestExpiry = remainingActiveBatches.length > 0 && remainingActiveBatches[0].expiryDate
    ? remainingActiveBatches[0].expiryDate
    : product.expiryDate || "";

  const updatedProduct = {
    ...product,
    currentStock: newTotalStock,
    expiryDate: earliestExpiry,
    batches: updatedBatches,
  };

  return {
    updatedProduct,
    deductionLog,
    newTotalStock,
    unfulfilledQty: remainingToDeduct, // If stock ran negative
  };
}

/**
 * Add a new restocked batch and maintain FEFO ordering.
 */
export function addBatchFefo(product, newBatch) {
  const existingBatches = normalizeBatches(product);

  const formattedBatch = {
    id: newBatch.id || `batch-${Date.now()}`,
    batchNo: newBatch.batchNo || `LOT-${Math.floor(1000 + Math.random() * 9000)}`,
    quantity: Math.max(0, Number(newBatch.quantity) || 0),
    expiryDate: newBatch.expiryDate || "",
    receivedDate: newBatch.receivedDate || new Date().toISOString().split("T")[0],
    purchasePrice: Number(newBatch.purchasePrice) || product.purchasePrice || 0,
  };

  const allBatches = [...existingBatches, formattedBatch].sort((a, b) => {
    if (!a.expiryDate && !b.expiryDate) return 0;
    if (!a.expiryDate) return 1;
    if (!b.expiryDate) return -1;
    return new Date(a.expiryDate) - new Date(b.expiryDate);
  });

  const newTotalStock = allBatches.reduce((acc, b) => acc + (Number(b.quantity) || 0), 0);
  const activeBatches = allBatches.filter((b) => b.quantity > 0);
  const earliestExpiry = activeBatches.length > 0 ? activeBatches[0].expiryDate : "";

  return {
    ...product,
    currentStock: newTotalStock,
    expiryDate: earliestExpiry,
    batches: allBatches,
    lastRestockedDate: newBatch.receivedDate || new Date().toISOString().split("T")[0],
  };
}

/**
 * Generate FEFO shelf rotation instructions for the storekeeper.
 * Identifies which batch should be placed at the front of the shelf vs back.
 */
export function getFefoShelfGuidance(product) {
  const batches = normalizeBatches(product).filter((b) => Number(b.quantity) > 0);
  if (!batches.length) {
    return {
      hasMultipleBatches: false,
      frontBatch: null,
      backBatches: [],
      shelfAdvice: "No active stock available to display on shelf.",
    };
  }

  const frontBatch = batches[0];
  const backBatches = batches.slice(1);
  const frontExpiryInfo = getExpiryStatus(frontBatch.expiryDate);

  let shelfAdvice = `Keep Batch ${frontBatch.batchNo} (${frontBatch.quantity} ${product.unit}) at the FRONT of the shelf (Sell 1st - ${frontExpiryInfo.badge}).`;
  if (backBatches.length > 0) {
    const nextBatch = backBatches[0];
    const nextExpiryInfo = getExpiryStatus(nextBatch.expiryDate);
    shelfAdvice += ` Store Batch ${nextBatch.batchNo} (${nextBatch.quantity} ${product.unit}, ${nextExpiryInfo.badge}) BEHIND it.`;
  }

  return {
    hasMultipleBatches: batches.length > 1,
    batchCount: batches.length,
    frontBatch: {
      ...frontBatch,
      expiryInfo: frontExpiryInfo,
    },
    backBatches: backBatches.map((b) => ({
      ...b,
      expiryInfo: getExpiryStatus(b.expiryDate),
    })),
    shelfAdvice,
  };
}
