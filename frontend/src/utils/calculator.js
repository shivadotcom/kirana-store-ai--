// KiranaStock AI - Accurate Inventory & Restock Prediction Algorithm
import { getExpiryStatus } from "./barcodeHelper";
import { normalizeBatches, getFefoActiveBatch, getFefoShelfGuidance } from "./fefoHelper";

/**
 * Calculate Average Daily Sales (ADS) over various windows.
 * @param {Array} sales - List of sales transactions
 * @param {string} productId - Product ID to analyze
 * @param {number} windowDays - Number of days to look back (default 30)
 * @returns {object} { ads, totalSold, daysWithSales, ads7, ads30, trendPercent }
 */
export function calculateSalesMetrics(sales, productId, windowDays = 30) {
  const prodSales = sales.filter((s) => s.productId === productId && !s.voided);
  if (!prodSales.length) {
    return {
      ads: 0,
      totalSold: 0,
      daysWithSales: 0,
      ads7: 0,
      ads30: 0,
      trendPercent: 0,
      hasData: false,
    };
  }

  const now = new Date();
  const cutoffWindow = new Date(now);
  cutoffWindow.setDate(now.getDate() - windowDays);

  const cutoff7 = new Date(now);
  cutoff7.setDate(now.getDate() - 7);

  const cutoff30 = new Date(now);
  cutoff30.setDate(now.getDate() - 30);

  let totalSoldWindow = 0;
  let totalSold7 = 0;
  let totalSold30 = 0;
  const uniqueDatesWindow = new Set();
  const uniqueDates7 = new Set();
  const uniqueDates30 = new Set();

  prodSales.forEach((sale) => {
    const saleDate = new Date(sale.date);
    const qty = Number(sale.quantity) || 0;

    if (saleDate >= cutoffWindow) {
      totalSoldWindow += qty;
      uniqueDatesWindow.add(sale.date);
    }
    if (saleDate >= cutoff7) {
      totalSold7 += qty;
      uniqueDates7.add(sale.date);
    }
    if (saleDate >= cutoff30) {
      totalSold30 += qty;
      uniqueDates30.add(sale.date);
    }
  });

  // Calculate divisor: for active period, use window span or unique selling days (min 1)
  const windowDaysSpan = Math.max(1, Math.min(windowDays, 30));
  const ads = +(totalSoldWindow / windowDaysSpan).toFixed(2);
  const ads7 = +(totalSold7 / 7).toFixed(2);
  const ads30 = +(totalSold30 / 30).toFixed(2);

  // Trend: % change between 7-day velocity and 30-day baseline
  let trendPercent = 0;
  if (ads30 > 0) {
    trendPercent = Math.round(((ads7 - ads30) / ads30) * 100);
  }

  return {
    ads,
    totalSold: totalSoldWindow,
    daysWithSales: uniqueDatesWindow.size,
    ads7,
    ads30,
    trendPercent,
    hasData: totalSoldWindow > 0,
  };
}

/**
 * Predict restock requirements and risk analysis for a product
 * @param {object} product - Product record
 * @param {Array} sales - All sales records
 * @param {number} targetCoverageDays - Target days of stock coverage (default 14)
 * @param {Array} existingOrders - Active pending supplier purchase orders
 */
export function predictProductRestock(product, sales, targetCoverageDays = 14, existingOrders = []) {
  const currentStock = Math.max(0, Number(product.currentStock) || 0);
  const minStock = Math.max(0, Number(product.minStock) || 0); // Safety Stock
  const deliveryDays = Math.max(1, Number(product.deliveryDays) || 1); // Lead time
  const purchasePrice = Number(product.purchasePrice) || 0;
  const sellingPrice = Number(product.sellingPrice) || 0;

  const metrics = calculateSalesMetrics(sales, product.id, 30);
  const { ads, ads7, ads30, trendPercent, hasData } = metrics;

  // Check if an order is already placed
  const pendingOrder = existingOrders.find(
    (o) => o.productId === product.id && o.status === "ordered"
  );

  // 1. Lead Time Demand (LTD): Demand during supplier delivery
  const leadTimeDemand = +(ads * deliveryDays).toFixed(1);

  // 2. Reorder Point (ROP): Lead Time Demand + Safety Stock
  // Formula: ROP = (ADS * Lead Time) + Safety Stock
  const reorderPoint = +(leadTimeDemand + minStock).toFixed(1);

  // 3. Days Remaining until stock runs out: Current Stock / ADS
  let daysRemaining = Infinity;
  let daysRemainingFormatted = "Stable / No sales";
  if (ads > 0) {
    daysRemaining = +(currentStock / ads).toFixed(1);
    daysRemainingFormatted = `${daysRemaining} days`;
  } else if (currentStock === 0) {
    daysRemaining = 0;
    daysRemainingFormatted = "0 days (Out of stock)";
  }

  // 4. Critical Lead Time Risk: Will stock run out BEFORE delivery arrives?
  // If currentStock < LeadTimeDemand, shop will face a stockout even if order is placed right now!
  const willRunOutBeforeDelivery = ads > 0 && currentStock < leadTimeDemand;

  // 5. Recommended Reorder Date
  let recommendedReorderDate = "Order Today";
  let daysUntilReorder = 0;
  if (currentStock <= reorderPoint || willRunOutBeforeDelivery) {
    recommendedReorderDate = "Order Today";
    daysUntilReorder = 0;
  } else if (ads > 0) {
    // Days until stock hits the reorder point
    daysUntilReorder = Math.max(0, Math.floor((currentStock - reorderPoint) / ads));
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + daysUntilReorder);
    recommendedReorderDate = targetDate.toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } else {
    recommendedReorderDate = "Sufficient stock";
  }

  // 6. Recommended Order Quantity:
  // Formula: Target Demand (Target Days * ADS) + Lead Time Demand + Safety Stock - Current Stock
  // (Minus any quantity already on order to avoid double ordering)
  const incomingQty = pendingOrder ? Number(pendingOrder.quantity) || 0 : 0;
  let recommendedOrderQty = 0;

  if (ads > 0) {
    const targetStock = (ads * targetCoverageDays) + leadTimeDemand + minStock;
    const rawOrderQty = targetStock - (currentStock + incomingQty);
    recommendedOrderQty = Math.max(0, Math.ceil(rawOrderQty));
  } else {
    // Fallback if no sales data: replenish up to 2x safety stock
    if (currentStock < minStock) {
      recommendedOrderQty = Math.max(0, (minStock * 2) - currentStock - incomingQty);
    }
  }

  // 7. Demand Forecast for 7 and 30 days
  // Use recent 7d trend acceleration if high
  const trendMultiplier = trendPercent > 15 ? 1.15 : 1.0;
  const predictedDemand7 = Math.round(ads * 7 * trendMultiplier);
  const predictedDemand30 = Math.round(ads * 30 * trendMultiplier);

  // 8. Urgency Level and Stock Health Status
  let urgency = "LOW"; // "CRITICAL", "HIGH", "MEDIUM", "LOW"
  let healthStatus = "healthy"; // "out_of_stock", "critical", "reorder_needed", "healthy", "overstocked"
  let healthBadge = "Healthy";

  // FEFO (First Expired, First Out) calculations
  const batches = normalizeBatches(product);
  const fefoActiveBatch = getFefoActiveBatch(product);
  const fefoGuidance = getFefoShelfGuidance(product);

  // Expiry & Fast-Expirable Clearance analysis (Milk, Bread, Buttermilk, etc.)
  // Use earliest expiry from active FEFO batch if available
  const effectiveExpiryDate = fefoActiveBatch?.expiryDate || product.expiryDate || "";
  const expiryInfo = getExpiryStatus(effectiveExpiryDate);
  const isFastExpirable = !!product.isFastExpirable ||
    ["Dairy & Cold", "Bakery & Bread"].includes(product.category) ||
    (expiryInfo.daysLeft !== null && expiryInfo.daysLeft <= 5);

  const clearanceDiscountPrice = product.clearanceDiscountPrice || Math.max(1, Math.round(sellingPrice * 0.88));

  // Clearance calculations: how many units will remain unsold at current sales velocity when expiry date hits
  let expectedSalesBeforeExpiry = 0;
  let clearanceDeficit = 0;
  let clearanceRiskValue = 0;
  let clearanceUrgency = "SAFE";

  if (expiryInfo.daysLeft !== null && currentStock > 0) {
    if (expiryInfo.isExpired) {
      clearanceDeficit = currentStock;
      clearanceRiskValue = currentStock * purchasePrice;
      clearanceUrgency = "EXPIRED";
    } else {
      expectedSalesBeforeExpiry = Math.floor(ads * Math.max(0, expiryInfo.daysLeft));
      clearanceDeficit = Math.max(0, currentStock - expectedSalesBeforeExpiry);
      clearanceRiskValue = clearanceDeficit * purchasePrice;

      if (expiryInfo.daysLeft <= 2) {
        clearanceUrgency = "IMMEDIATE_CLEARANCE";
      } else if (clearanceDeficit > 0 || expiryInfo.daysLeft <= 4) {
        clearanceUrgency = "CLEARANCE_NEEDED";
      }
    }
  }

  let unitsAtExpiryRisk = clearanceDeficit;

  if (currentStock === 0) {
    urgency = "CRITICAL";
    healthStatus = "out_of_stock";
    healthBadge = "Out of Stock";
  } else if (expiryInfo.isExpired) {
    urgency = "CRITICAL";
    healthStatus = "expired";
    healthBadge = "Expired!";
  } else if (willRunOutBeforeDelivery || daysRemaining <= 2) {
    urgency = "CRITICAL";
    healthStatus = "critical";
    healthBadge = "Critical / Runout Risk";
  } else if (currentStock <= reorderPoint || daysRemaining <= 4) {
    urgency = "HIGH";
    healthStatus = "reorder_needed";
    healthBadge = "Reorder Now";
  } else if (daysRemaining <= 7) {
    urgency = "MEDIUM";
    healthStatus = "reorder_soon";
    healthBadge = "Reorder Soon";
  } else if (ads > 0 && daysRemaining > 45) {
    urgency = "LOW";
    healthStatus = "overstocked";
    healthBadge = "Overstocked";
  } else {
    urgency = "LOW";
    healthStatus = "healthy";
    healthBadge = "Optimal Stock";
  }

  // Estimated restock cost
  const estimatedRestockCost = recommendedOrderQty * purchasePrice;
  const estimatedInventoryValue = currentStock * purchasePrice;
  const estimatedRetailValue = currentStock * sellingPrice;

  return {
    productId: product.id,
    productName: product.name,
    category: product.category,
    unit: product.unit,
    currentStock,
    minStock,
    deliveryDays,
    purchasePrice,
    sellingPrice,
    supplierName: product.supplierName,
    supplierPhone: product.supplierPhone,
    barcode: product.barcode || "",
    expiryDate: effectiveExpiryDate,
    expiryInfo,
    batches,
    fefoActiveBatch,
    fefoGuidance,
    hasMultipleBatches: batches.filter(b => b.quantity > 0).length > 1,
    isFastExpirable,
    clearanceDiscountPrice,
    expectedSalesBeforeExpiry,
    clearanceDeficit,
    clearanceRiskValue,
    clearanceUrgency,
    unitsAtExpiryRisk,
    hasPendingOrder: !!pendingOrder,
    pendingOrder,

    // Sales metrics
    ads,
    ads7,
    ads30,
    trendPercent,
    hasSalesData: hasData,

    // Predictive insights
    leadTimeDemand,
    reorderPoint,
    daysRemaining,
    daysRemainingFormatted,
    willRunOutBeforeDelivery,
    recommendedReorderDate,
    daysUntilReorder,
    recommendedOrderQty,
    predictedDemand7,
    predictedDemand30,

    // Financials & Status
    estimatedRestockCost,
    estimatedInventoryValue,
    estimatedRetailValue,
    urgency,
    healthStatus,
    healthBadge,
  };
}

/**
 * Predict restock for all products
 */
export function predictAllProducts(products, sales, targetDays = 14, orders = []) {
  return products.map((prod) =>
    predictProductRestock(prod, sales, targetDays, orders)
  );
}

/**
 * Aggregate summary metrics across all products and sales
 */
export function calculateDashboardSummary(predictions, sales = []) {
  const totalProducts = predictions.length;
  
  // Products running low (critical + out of stock)
  const productsRunningLow = predictions.filter(
    (p) => p.healthStatus === "critical" || p.healthStatus === "out_of_stock"
  ).length;

  // Products needing reorder soon (reorder point reached or critical)
  const productsNeedingRestock = predictions.filter(
    (p) => p.urgency === "CRITICAL" || p.urgency === "HIGH" || p.urgency === "MEDIUM"
  ).length;

  // Products at risk before next delivery (Lead time risk)
  const productsAtDeliveryRisk = predictions.filter(
    (p) => p.willRunOutBeforeDelivery
  );

  // Total inventory capital value
  const totalInventoryValue = predictions.reduce(
    (acc, p) => acc + p.estimatedInventoryValue,
    0
  );

  // Total restock capital needed
  const totalRestockCost = predictions.reduce(
    (acc, p) => (p.urgency !== "LOW" ? acc + p.estimatedRestockCost : acc),
    0
  );

  // Today's sales calculations (excluding voided bills)
  const todayStr = new Date().toISOString().split("T")[0];
  const todaySalesRecords = sales.filter((s) => s.date === todayStr && !s.voided);
  const todayRevenue = todaySalesRecords.reduce((acc, s) => acc + (s.totalAmount || 0), 0);
  const todayUnitsSold = todaySalesRecords.reduce((acc, s) => acc + (Number(s.quantity) || 0), 0);

  // Yesterday's sales for comparison
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split("T")[0];
  const yesterdaySalesRecords = sales.filter((s) => s.date === yesterdayStr && !s.voided);
  const yesterdayRevenue = yesterdaySalesRecords.reduce((acc, s) => acc + (s.totalAmount || 0), 0);

  let salesGrowthPercent = 0;
  if (yesterdayRevenue > 0) {
    salesGrowthPercent = Math.round(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100);
  }

  // Expiry & Fast-Expirable Clearance counts + Rupee Reconciliation (Sellable vs Expiring vs Expired)
  const productsExpiringSoon = predictions.filter((p) => p.expiryInfo && p.expiryInfo.isExpiringSoon && !p.expiryInfo.isExpired);
  const productsExpired = predictions.filter((p) => p.expiryInfo && p.expiryInfo.isExpired && p.currentStock > 0);
  const totalExpiredValue = productsExpired.reduce((acc, p) => acc + (Number(p.estimatedInventoryValue) || 0), 0);
  const totalExpiringSoonValue = productsExpiringSoon.reduce((acc, p) => acc + (Number(p.estimatedInventoryValue) || 0), 0);
  const totalSellableValue = Math.max(0, totalInventoryValue - totalExpiredValue);
  const totalSellingValue = predictions.reduce(
    (acc, p) => acc + (Math.max(0, Number(p.currentStock) || 0) * (Number(p.sellingPrice) || 0)),
    0
  );
  const potentialGrossProfit = Math.max(0, totalSellingValue - totalInventoryValue);
  const fastExpirableItems = predictions.filter((p) => p.isFastExpirable && p.currentStock > 0);
  const clearanceUrgentItems = predictions.filter(
    (p) => p.currentStock > 0 && (p.clearanceUrgency === "IMMEDIATE_CLEARANCE" || p.clearanceUrgency === "CLEARANCE_NEEDED")
  );
  const totalClearanceLossAtRisk = clearanceUrgentItems.reduce((acc, p) => acc + (p.clearanceRiskValue || 0), 0);
  const unitsAtExpiryRiskTotal = predictions.reduce((acc, p) => acc + (p.unitsAtExpiryRisk || 0), 0);

  // Stock health breakdown counts
  const healthBreakdown = {
    outOfStock: predictions.filter((p) => p.healthStatus === "out_of_stock").length,
    critical: predictions.filter((p) => p.healthStatus === "critical").length,
    reorderNeeded: predictions.filter((p) => p.healthStatus === "reorder_needed").length,
    reorderSoon: predictions.filter((p) => p.healthStatus === "reorder_soon").length,
    healthy: predictions.filter((p) => p.healthStatus === "healthy").length,
    overstocked: predictions.filter((p) => p.healthStatus === "overstocked").length,
    expired: productsExpired.length,
    expiringSoon: productsExpiringSoon.length,
  };

  return {
    totalProducts,
    productsRunningLow,
    productsNeedingRestock,
    productsAtDeliveryRiskCount: productsAtDeliveryRisk.length,
    productsAtDeliveryRisk,
    productsExpiringSoonCount: productsExpiringSoon.length,
    productsExpiringSoon,
    productsExpiredCount: productsExpired.length,
    totalExpiredValue,
    totalExpiringSoonValue,
    totalSellableValue,
    totalSellingValue,
    potentialGrossProfit,
    fastExpirableItems,
    clearanceUrgentItems,
    totalClearanceLossAtRisk,
    unitsAtExpiryRiskTotal,
    totalInventoryValue,
    totalRestockCost,
    todayRevenue,
    yesterdayRevenue,
    todaySalesCount: todaySalesRecords.length,
    todayUnitsSold,
    salesGrowthPercent,
    healthBreakdown,
  };
}

/**
 * Format currency with Indian grouping (e.g. ₹1,45,200)
 */
export function formatINR(amount) {
  if (isNaN(amount) || amount === null || amount === undefined) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
