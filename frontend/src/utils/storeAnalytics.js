// Unified Store Analytics & Reconciliation Engine (₹0 client-side)
// Connects: Inbound Inventory + Outbound Sales (POS + Online) + Money In
//           + Orders Shipped (SLA / Partial OOS / Cancelled) + Channel Split
// Supports: Today, Yesterday, 7D, 15D, 30D, MTD, YTD

export const ANALYTICS_PERIODS = [
  { id: "today", label: "Today", shortLabel: "Today" },
  { id: "yesterday", label: "Yesterday", shortLabel: "Yesterday" },
  { id: "7d", label: "Last 7 Days", shortLabel: "7D" },
  { id: "15d", label: "Last 15 Days", shortLabel: "15D" },
  { id: "30d", label: "Last 30 Days", shortLabel: "30D" },
  { id: "mtd", label: "Month to Date", shortLabel: "MTD" },
  { id: "ytd", label: "Year to Date", shortLabel: "YTD" },
];

export const INBOUND_LOG_KEY = "kiranastock_inbound_log_v1";

export function toLocalDateStr(input = new Date()) {
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getDateRangeForPeriod(periodId = "today", now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(today);
  const end = new Date(today);

  if (periodId === "yesterday") {
    start.setDate(today.getDate() - 1);
    end.setDate(today.getDate() - 1);
  } else if (periodId === "7d") {
    start.setDate(today.getDate() - 6);
  } else if (periodId === "15d") {
    start.setDate(today.getDate() - 14);
  } else if (periodId === "30d") {
    start.setDate(today.getDate() - 29);
  } else if (periodId === "mtd") {
    start.setDate(1);
  } else if (periodId === "ytd") {
    start.setMonth(0, 1);
  }

  return {
    startStr: toLocalDateStr(start),
    endStr: toLocalDateStr(end),
  };
}

function isInRange(dateStr, startStr, endStr) {
  if (!dateStr) return false;
  const clean = String(dateStr).slice(0, 10);
  return clean >= startStr && clean <= endStr;
}

export function readInboundLog(uid = "default") {
  try {
    const raw = localStorage.getItem(`${INBOUND_LOG_KEY}_${uid}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveInboundLog(uid = "default", entries = []) {
  try {
    localStorage.setItem(
      `${INBOUND_LOG_KEY}_${uid}`,
      JSON.stringify((entries || []).slice(0, 5000))
    );
  } catch {}
}

export function computeStoreAnalytics({
  periodId = "today",
  sales = [],
  inboundLog = [],
  incomingOrders = [],
  customers = [],
  products = [],
}) {
  const { startStr, endStr } = getDateRangeForPeriod(periodId);

  // Build product purchase price fallback map
  const prodCostMap = new Map();
  (products || []).forEach((p) => {
    if (p?.id) prodCostMap.set(p.id, Number(p.purchasePrice) || 0);
  });

  // 1. Outbound Sales (non-voided) split by POS vs Online
  const periodSalesRaw = (sales || []).filter((s) => isInRange(s.date, startStr, endStr));
  const voidedSales = periodSalesRaw.filter((s) => s.voided);
  const activeSales = periodSalesRaw.filter((s) => !s.voided);

  let posRevenue = 0;
  let posUnits = 0;
  const posBillIds = new Set();

  let onlineSalesRevenue = 0;
  let onlineSalesUnits = 0;
  const onlineBillIds = new Set();

  let totalCogs = 0;
  let cashSales = 0;
  let upiSales = 0;
  let khataCreditSales = 0;

  activeSales.forEach((s) => {
    const qty = Number(s.quantity) || 0;
    const amt = Number(s.totalAmount) || 0;
    const unitCost =
      s.purchasePrice !== undefined && Number(s.purchasePrice) > 0
        ? Number(s.purchasePrice)
        : prodCostMap.get(s.productId) || 0;
    totalCogs += unitCost * qty;

    const isOnline = s.source === "online" || String(s.orderId || "").startsWith("ON-");
    const billKey = s.orderId || s.billGroupId || s.id;
    if (isOnline) {
      onlineSalesRevenue += amt;
      onlineSalesUnits += qty;
      onlineBillIds.add(billKey);
    } else {
      posRevenue += amt;
      posUnits += qty;
      posBillIds.add(billKey);
    }

    const mode = String(s.paymentMode || "").toLowerCase();
    if (mode.includes("upi") || mode.includes("qr") || mode.includes("online")) {
      upiSales += amt;
    } else if (mode.includes("khata") || mode.includes("credit") || mode.includes("udhar")) {
      khataCreditSales += amt;
    } else {
      cashSales += amt;
    }
  });

  // 2. Incoming Storefront Orders (shipped / partial OOS / cancelled / SLA)
  const periodIncomingOrders = (incomingOrders || []).filter((o) =>
    isInRange(o.deliveredAt || o.orderedAt || o.createdAt, startStr, endStr)
  );
  const deliveredOrders = periodIncomingOrders.filter((o) => o.status === "delivered");
  const cancelledOrders = periodIncomingOrders.filter((o) => o.status === "cancelled");
  const partialOrders = deliveredOrders.filter((o) => o.isPartial);

  // If any delivered online orders aren't synced into `sales` yet, show their revenue separately (zero double-counting)
  const unsyncedDelivered = deliveredOrders.filter(
    (o) => !o.syncedToSales && !onlineBillIds.has(o.orderId || o.id)
  );
  const unsyncedRevenue = unsyncedDelivered.reduce(
    (sum, o) => sum + (Number(o.grandTotal) || 0),
    0
  );
  const unsyncedUnits = unsyncedDelivered.reduce((sum, o) => {
    const oosKeys = new Set((o.unavailableItems || []).map((u) => u.id || u.name));
    const avail = (o.items || []).filter((i) => !oosKeys.has(i.id || i.name));
    return sum + avail.reduce((a, i) => a + (Number(i.qty) || 0), 0);
  }, 0);

  const oosLostValue = partialOrders.reduce((sum, o) => {
    return (
      sum +
      (o.unavailableItems || []).reduce(
        (s, u) => s + (Number(u.sellingPrice) || 0) * (Number(u.qty) || 0),
        0
      )
    );
  }, 0);

  let onTimeDelivered = 0;
  let totalDeliveryMinutes = 0;
  deliveredOrders.forEach((o) => {
    const orderedMs = new Date(o.orderedAt || o.createdAt || Date.now()).getTime();
    const deliveredMs = new Date(o.deliveredAt || Date.now()).getTime();
    const committed = Number(o.committedMinutes) || 15;
    const dueMs = o.dueAt ? new Date(o.dueAt).getTime() : orderedMs + committed * 60000;
    if (deliveredMs <= dueMs) onTimeDelivered += 1;
    totalDeliveryMinutes += Math.max(1, Math.round((deliveredMs - orderedMs) / 60000));
  });

  const onTimeRate =
    deliveredOrders.length > 0
      ? Math.round((onTimeDelivered / deliveredOrders.length) * 100)
      : 100;
  const avgDeliveryMinutes =
    deliveredOrders.length > 0
      ? Math.round(totalDeliveryMinutes / deliveredOrders.length)
      : 0;

  // 3. Khata Payments Collected in period
  let khataCollected = 0;
  let totalKhataPendingAll = 0;
  (customers || []).forEach((c) => {
    totalKhataPendingAll += Number(c.khataBalance) || 0;
    (c.khataPayments || []).forEach((p) => {
      if (isInRange(p.date, startStr, endStr)) {
        khataCollected += Number(p.amount) || 0;
      }
    });
  });

  // 4. Inbound Inventory (purchases / GRN / stock added)
  const periodInbound = (inboundLog || []).filter((e) =>
    isInRange(e.date, startStr, endStr)
  );
  const inboundUnits = periodInbound.reduce((sum, e) => sum + (Number(e.qty) || 0), 0);
  const inboundValue = periodInbound.reduce(
    (sum, e) => sum + (Number(e.totalCost) || 0),
    0
  );

  // Combine channel totals
  const onlineRevenue = onlineSalesRevenue + unsyncedRevenue;
  const onlineUnits = onlineSalesUnits + unsyncedUnits;
  const onlineOrdersCount = onlineBillIds.size + unsyncedDelivered.length;
  const posOrdersCount = posBillIds.size;

  const netSales = posRevenue + onlineRevenue;
  const outboundUnits = posUnits + onlineUnits;
  const totalOrdersCount = posOrdersCount + onlineOrdersCount;

  // Money In = Cash + UPI + Khata collected (for unsynced paid online orders, add collected value)
  const unsyncedCollected = unsyncedDelivered
    .filter((o) => o.paymentStatus === "collected")
    .reduce((sum, o) => sum + (Number(o.grandTotal) || 0), 0);
  const moneyIn = cashSales + upiSales + khataCollected + unsyncedCollected;

  const grossProfit = netSales - totalCogs;
  const marginPct = netSales > 0 ? Math.round((grossProfit / netSales) * 100) : 0;

  const voidedValue = voidedSales.reduce((sum, s) => sum + (Number(s.totalAmount) || 0), 0);
  const cancelledValue = cancelledOrders.reduce(
    (sum, o) => sum + (Number(o.grandTotal) || 0),
    0
  );

  return {
    periodId,
    startStr,
    endStr,
    moneyIn,
    netSales,
    totalCogs,
    grossProfit,
    marginPct,
    inboundUnits,
    inboundValue,
    inboundEntriesCount: periodInbound.length,
    outboundUnits,
    netStockChange: inboundUnits - outboundUnits,
    totalOrdersCount,
    channels: {
      pos: {
        orders: posOrdersCount,
        units: posUnits,
        revenue: posRevenue,
        sharePct: netSales > 0 ? Math.round((posRevenue / netSales) * 100) : 0,
        aov: posOrdersCount > 0 ? Math.round(posRevenue / posOrdersCount) : 0,
      },
      online: {
        orders: onlineOrdersCount,
        units: onlineUnits,
        revenue: onlineRevenue,
        sharePct: netSales > 0 ? Math.round((onlineRevenue / netSales) * 100) : 0,
        aov: onlineOrdersCount > 0 ? Math.round(onlineRevenue / onlineOrdersCount) : 0,
      },
    },
    shipped: {
      delivered: deliveredOrders.length,
      partial: partialOrders.length,
      oosLostValue,
      cancelled: cancelledOrders.length,
      cancelledValue,
      onTimeRate,
      avgDeliveryMinutes,
      unsyncedCount: unsyncedDelivered.length,
    },
    payments: {
      cash: cashSales,
      upi: upiSales + unsyncedCollected,
      khataCredit: khataCreditSales,
      khataCollected,
      totalKhataPendingAll,
    },
    audit: {
      voidedCount: voidedSales.length,
      voidedValue,
      cancelledCount: cancelledOrders.length,
      cancelledValue,
    },
  };
}

export function buildAnalyticsCsv(data) {
  const rows = [
    ["Metric", "Value"],
    ["Period", `${data.startStr} to ${data.endStr}`],
    ["Money In (INR)", data.moneyIn],
    ["Net Sales (INR)", data.netSales],
    ["COGS (INR)", data.totalCogs],
    ["Gross Profit (INR)", data.grossProfit],
    ["Margin (%)", data.marginPct],
    ["Inbound Units", data.inboundUnits],
    ["Inbound Value (INR)", data.inboundValue],
    ["Outbound Units", data.outboundUnits],
    ["Net Stock Change (Units)", data.netStockChange],
    ["In-Store Orders", data.channels.pos.orders],
    ["In-Store Revenue (INR)", data.channels.pos.revenue],
    ["Online Orders", data.channels.online.orders],
    ["Online Revenue (INR)", data.channels.online.revenue],
    ["Delivered Orders", data.shipped.delivered],
    ["Partial OOS Orders", data.shipped.partial],
    ["OOS Value Lost (INR)", data.shipped.oosLostValue],
    ["Cancelled Orders", data.shipped.cancelled],
    ["On-Time Rate (%)", data.shipped.onTimeRate],
    ["Avg Delivery Time (min)", data.shipped.avgDeliveryMinutes],
    ["Cash Sales (INR)", data.payments.cash],
    ["UPI / Online Collected (INR)", data.payments.upi],
    ["Khata Collected (INR)", data.payments.khataCollected],
    ["Khata Pending Total (INR)", data.payments.totalKhataPendingAll],
    ["Voided Bills Count", data.audit.voidedCount],
    ["Voided Bills Value (INR)", data.audit.voidedValue],
  ];
  return rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
}
