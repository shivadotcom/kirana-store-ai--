// FEFO (First Expired, First Out) Inventory Engine
// Ensures stock with earliest expiry date is prioritized, picked, and sold first.

import { getExpiryStatus } from "./barcodeHelper.js";

/**
 * Sort comparator: FEFO first (earliest expiryDate), then FIFO tie-breaker (earliest receivedDate).
 */
export function compareBatchesFefoFifo(a, b) {
  const aExp = a?.expiryDate ? String(a.expiryDate).slice(0, 10) : "";
  const bExp = b?.expiryDate ? String(b.expiryDate).slice(0, 10) : "";
  if (aExp !== bExp) {
    if (!aExp) return 1;
    if (!bExp) return -1;
    return aExp.localeCompare(bExp);
  }
  const aRec = a?.receivedDate ? String(a.receivedDate).slice(0, 10) : "";
  const bRec = b?.receivedDate ? String(b.receivedDate).slice(0, 10) : "";
  if (aRec !== bRec) {
    if (!aRec) return 1;
    if (!bRec) return -1;
    return aRec.localeCompare(bRec);
  }
  return 0;
}

/**
 * Normalizes product batches. Ensures every product has a valid batches array
 * sorted strictly by FEFO (Expiry Date asc) with FIFO tie-breaker (Received Date asc).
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

  // Auto-consolidate any existing duplicate lots with the exact same batchNo + expiryDate
  // (keeps oldest receivedDate for FIFO and weighted average purchasePrice).
  const mergedMap = new Map();
  batches.forEach((b) => {
    const cleanNo = String(b?.batchNo || "").trim();
    const cleanExp = b?.expiryDate ? String(b.expiryDate).slice(0, 10) : "";
    const key = `${cleanNo.toLowerCase()}::${cleanExp}`;
    const qty = Math.max(0, Number(b?.quantity) || 0);
    const cost = Number(b?.purchasePrice) || Number(product.purchasePrice) || 0;
    const rec = b?.receivedDate ? String(b.receivedDate).slice(0, 10) : "";

    if (!mergedMap.has(key)) {
      mergedMap.set(key, {
        ...b,
        batchNo: cleanNo || "LOT-01",
        expiryDate: cleanExp,
        quantity: qty,
        purchasePrice: cost,
        receivedDate: rec,
      });
    } else {
      const existing = mergedMap.get(key);
      const totalQty = existing.quantity + qty;
      const weightedCost =
        totalQty > 0
          ? Math.round(((existing.quantity * existing.purchasePrice + qty * cost) / totalQty) * 100) / 100
          : existing.purchasePrice;
      const earliestRec =
        existing.receivedDate && rec
          ? existing.receivedDate <= rec
            ? existing.receivedDate
            : rec
          : existing.receivedDate || rec;
      mergedMap.set(key, {
        ...existing,
        quantity: totalQty,
        purchasePrice: weightedCost,
        receivedDate: earliestRec,
        quarantined: Boolean(existing.quarantined && b?.quarantined),
      });
    }
  });

  return Array.from(mergedMap.values()).sort(compareBatchesFefoFifo);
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
 * Add a restocked batch and maintain strict FEFO + FIFO ordering.
 * If a batch with the exact same Batch/Lot No. AND Expiry Date already exists,
 * merges quantities (with weighted average cost) instead of creating a duplicate lot.
 */
export function addBatchFefo(product, newBatch) {
  const existingBatches = normalizeBatches(product);
  const cleanBatchNo = String(
    newBatch.batchNo || `LOT-${Math.floor(1000 + Math.random() * 9000)}`
  ).trim();
  const cleanExpiry = newBatch.expiryDate ? String(newBatch.expiryDate).slice(0, 10) : "";
  const cleanReceived =
    newBatch.receivedDate ? String(newBatch.receivedDate).slice(0, 10) : new Date().toISOString().split("T")[0];
  const addQty = Math.max(0, Number(newBatch.quantity) || 0);
  const addCost = Number(newBatch.purchasePrice) > 0 ? Number(newBatch.purchasePrice) : Number(product.purchasePrice) || 0;

  const mergeIdx = existingBatches.findIndex(
    (b) =>
      String(b.batchNo || "").trim().toLowerCase() === cleanBatchNo.toLowerCase() &&
      String(b.expiryDate || "").slice(0, 10) === cleanExpiry
  );

  let updatedList;
  if (mergeIdx >= 0 && addQty > 0) {
    updatedList = existingBatches.map((b, idx) => {
      if (idx !== mergeIdx) return b;
      const oldQty = Math.max(0, Number(b.quantity) || 0);
      const oldCost = Number(b.purchasePrice) || addCost;
      const totalQty = oldQty + addQty;
      const weightedCost = totalQty > 0 ? Math.round(((oldQty * oldCost + addQty * addCost) / totalQty) * 100) / 100 : addCost;
      return {
        ...b,
        quantity: totalQty,
        purchasePrice: weightedCost,
        receivedDate: b.receivedDate || cleanReceived,
      };
    });
  } else {
    const formattedBatch = {
      id: newBatch.id || `batch-${Date.now()}`,
      batchNo: cleanBatchNo,
      quantity: addQty,
      expiryDate: cleanExpiry,
      receivedDate: cleanReceived,
      purchasePrice: addCost,
    };
    updatedList = [...existingBatches, formattedBatch];
  }

  const allBatches = updatedList.sort(compareBatchesFefoFifo);

  const newTotalStock = allBatches.reduce((acc, b) => acc + (Number(b.quantity) || 0), 0);
  const activeBatches = allBatches.filter((b) => Number(b.quantity) > 0);
  const earliestExpiry = activeBatches.length > 0 ? activeBatches[0].expiryDate : "";

  return {
    ...product,
    currentStock: newTotalStock,
    expiryDate: earliestExpiry,
    batches: allBatches,
    lastRestockedDate: cleanReceived,
  };
}

/**
 * Generate FEFO shelf rotation instructions for the storekeeper.
 * Strictly EXCLUDES expired batches so expired stock is NEVER recommended for sale (FSSAI compliant).
 */
export function getFefoShelfGuidance(product) {
  const todayStr = getTodayDateStr();
  const activeBatches = normalizeBatches(product).filter((b) => Number(b.quantity) > 0);
  if (!activeBatches.length) {
    return {
      hasMultipleBatches: false,
      allExpired: false,
      expiredBatches: [],
      sellableBatches: [],
      frontBatch: null,
      backBatches: [],
      shelfAdvice: "No active stock available to display on shelf.",
    };
  }

  const expiredBatches = activeBatches.filter((b) => isBatchExpired(b.expiryDate, todayStr));
  const sellableBatches = activeBatches.filter((b) => !isBatchExpired(b.expiryDate, todayStr));

  // Case 1: ALL active stock is EXPIRED — hard Stop-Sale (FSSAI Compliance)
  if (sellableBatches.length === 0) {
    const totalExpQty = expiredBatches.reduce((sum, b) => sum + (Number(b.quantity) || 0), 0);
    return {
      hasMultipleBatches: expiredBatches.length > 1,
      batchCount: activeBatches.length,
      allExpired: true,
      expiredBatches: expiredBatches.map((b) => ({
        ...b,
        expiryInfo: getExpiryStatus(b.expiryDate),
      })),
      sellableBatches: [],
      frontBatch: null,
      backBatches: [],
      shelfAdvice: `All ${totalExpQty} ${product.unit || "units"} expired — pull off-shelf for supplier return (RTV) or write-off.`,
    };
  }

  const frontBatch = sellableBatches[0];
  const backBatches = sellableBatches.slice(1);
  const frontExpiryInfo = getExpiryStatus(frontBatch.expiryDate, product);
  const nearExpiryBatches = sellableBatches
    .map((b) => ({ ...b, expiryInfo: getExpiryStatus(b.expiryDate, product) }))
    .filter((b) => b.expiryInfo.isExpiringSoon && !b.expiryInfo.isExpired);

  let shelfAdvice = `Keep fresh Batch ${frontBatch.batchNo} (${frontBatch.quantity} ${product.unit}) at the FRONT (Sell 1st - ${frontExpiryInfo.badge}).`;
  if (backBatches.length > 0) {
    const nextBatch = backBatches[0];
    const nextExpiryInfo = getExpiryStatus(nextBatch.expiryDate, product);
    shelfAdvice += ` Store Batch ${nextBatch.batchNo} (${nextBatch.quantity} ${product.unit}, ${nextExpiryInfo.badge}) behind it.`;
  }

  return {
    hasMultipleBatches: sellableBatches.length > 1,
    batchCount: activeBatches.length,
    allExpired: false,
    expiredBatches: expiredBatches.map((b) => ({
      ...b,
      expiryInfo: getExpiryStatus(b.expiryDate, product),
    })),
    nearExpiryBatches,
    sellableBatches,
    frontBatch: {
      ...frontBatch,
      expiryInfo: frontExpiryInfo,
    },
    backBatches: backBatches.map((b) => ({
      ...b,
      expiryInfo: getExpiryStatus(b.expiryDate, product),
    })),
    shelfAdvice,
  };
}
