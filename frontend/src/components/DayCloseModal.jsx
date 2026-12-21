import React, { useState, useMemo } from "react";
import {
  X,
  Lock,
  Unlock,
  Copy,
  Check,
  MessageSquare,
  AlertTriangle,
  TrendingUp,
  Package,
  Users,
  ReceiptIndianRupee,
} from "lucide-react";
import { formatINR } from "../utils/calculator";
import { getExpiryStatus } from "../utils/barcodeHelper";

export default function DayCloseModal({
  isOpen,
  onClose,
  sales = [],
  products = [],
  predictions = [],
  customers = [],
  profile = {},
}) {
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [tab, setTab] = useState("cashier"); // 'cashier' | 'owner'
  const [pinInput, setPinInput] = useState("");
  const [ownerUnlocked, setOwnerUnlocked] = useState(false);
  const [pinError, setPinError] = useState("");
  const [copied, setCopied] = useState(false);

  const expectedPin = String(profile?.ownerPin || "1234");

  const report = useMemo(() => {
    const productById = {};
    products.forEach((p) => {
      productById[p.id] = p;
    });

    const daySalesAll = sales.filter((s) => s.date === selectedDate);
    const activeSales = daySalesAll.filter((s) => !s.voided);
    const voidedSales = daySalesAll.filter((s) => s.voided);
    const editedSales = activeSales.filter((s) => Boolean(s.editedAt));

    let cashTotal = 0;
    let upiTotal = 0;
    let khataTotal = 0;
    let totalRevenue = 0;
    let totalCost = 0;
    let totalUnits = 0;

    const saleProfitRows = activeSales.map((s) => {
      const prod = productById[s.productId];
      const qty = Number(s.quantity) || 0;
      const saleAmt = Number(s.totalAmount) || 0;
      const unitCost =
        s.purchasePrice !== undefined
          ? Number(s.purchasePrice) || 0
          : Number(prod?.purchasePrice) || 0;
      const costAmt = qty * unitCost;
      const profit = saleAmt - costAmt;
      const marginPct = saleAmt > 0 ? Math.round((profit / saleAmt) * 100) : 0;

      totalUnits += qty;
      totalRevenue += saleAmt;
      totalCost += costAmt;

      const mode = String(s.paymentMode || "Cash").toLowerCase();
      if (mode.includes("upi")) upiTotal += saleAmt;
      else if (mode.includes("khata")) khataTotal += saleAmt;
      else cashTotal += saleAmt;

      return {
        id: s.id,
        productName: s.productName || prod?.name || "Item",
        qty,
        paymentMode: s.paymentMode || "Cash",
        saleAmt,
        costAmt,
        profit,
        marginPct,
      };
    });

    const totalProfit = totalRevenue - totalCost;
    const overallMarginPct =
      totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0;

    const voidedValue = voidedSales.reduce(
      (sum, s) => sum + (Number(s.totalAmount) || 0),
      0
    );

    // Inbound stock received on selectedDate
    const inboundItems = [];
    let inboundValue = 0;
    let inboundUnits = 0;
    products.forEach((p) => {
      const batches = Array.isArray(p.batches) ? p.batches : [];
      const matchingBatches = batches.filter(
        (b) => b.receivedDate === selectedDate && (Number(b.quantity) || 0) > 0
      );
      if (matchingBatches.length > 0) {
        const qty = matchingBatches.reduce((sum, b) => sum + (Number(b.quantity) || 0), 0);
        const val = matchingBatches.reduce(
          (sum, b) => sum + (Number(b.quantity) || 0) * (Number(b.purchasePrice) || Number(p.purchasePrice) || 0),
          0
        );
        inboundItems.push({ name: p.name, qty, unit: p.unit, val });
        inboundUnits += qty;
        inboundValue += val;
      } else if (p.lastRestockedDate === selectedDate && (Number(p.currentStock) || 0) > 0) {
        const qty = Number(p.currentStock) || 0;
        const val = qty * (Number(p.purchasePrice) || 0);
        inboundItems.push({ name: p.name, qty, unit: p.unit, val });
        inboundUnits += qty;
        inboundValue += val;
      }
    });

    // Expiry status across store
    const expiredItems = [];
    const nearExpiryItems = [];
    products.forEach((p) => {
      if ((Number(p.currentStock) || 0) <= 0) return;
      const exp = getExpiryStatus(p.expiryDate);
      const val = (Number(p.currentStock) || 0) * (Number(p.purchasePrice) || 0);
      if (exp.isExpired) {
        expiredItems.push({ name: p.name, qty: p.currentStock, unit: p.unit, badge: exp.badge, val });
      } else if (exp.isExpiringSoon) {
        nearExpiryItems.push({ name: p.name, qty: p.currentStock, unit: p.unit, badge: exp.badge, val, supplier: p.supplierName || "" });
      }
    });

    const expiredValue = expiredItems.reduce((s, i) => s + i.val, 0);
    const nearExpiryValue = nearExpiryItems.reduce((s, i) => s + i.val, 0);

    // Khata pending & repeat buyers
    const pendingKhata = customers.reduce((s, c) => s + (Number(c.khataBalance) || 0), 0);
    const heroCount = customers.filter((c) => (Number(c.rating) || 0) >= 5).length;

    // Urgent Reorder items to prevent Out-of-Stock (OOS) & revenue loss
    const urgentReorders = (predictions || [])
      .filter(
        (p) =>
          p.urgency === "CRITICAL" ||
          p.urgency === "HIGH" ||
          p.willRunOutBeforeDelivery ||
          p.healthStatus === "out_of_stock"
      )
      .sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999));

    const reorderEstimatedCost = urgentReorders.reduce(
      (s, p) => s + (Number(p.estimatedRestockCost) || 0),
      0
    );
    const revenueAtRisk = urgentReorders.reduce((s, p) => {
      const qty = Math.max(0, Number(p.recommendedOrderQty) || 0);
      const mrp = Number(p.sellingPrice) || 0;
      const leadDays = Math.max(1, Number(p.deliveryDays) || 1);
      const ads = Number(p.ads) || 0;
      const lostUnits = ads > 0 ? Math.min(qty, Math.ceil(ads * leadDays)) : 0;
      return s + lostUnits * mrp;
    }, 0);

    return {
      activeCount: activeSales.length,
      totalUnits,
      cashTotal,
      upiTotal,
      khataTotal,
      totalRevenue,
      totalCost,
      totalProfit,
      overallMarginPct,
      voidedSales,
      voidedValue,
      editedSales,
      saleProfitRows,
      inboundItems,
      inboundUnits,
      inboundValue,
      expiredItems,
      expiredValue,
      nearExpiryItems,
      nearExpiryValue,
      pendingKhata,
      heroCount,
      urgentReorders,
      reorderEstimatedCost,
      revenueAtRisk,
    };
  }, [sales, products, predictions, customers, selectedDate]);

  if (!isOpen) return null;

  const handleUnlockOwner = (e) => {
    e.preventDefault();
    if (pinInput.trim() === expectedPin) {
      setOwnerUnlocked(true);
      setPinError("");
      setPinInput("");
    } else {
      setPinError("Incorrect Owner PIN. Profit & margins are locked to the store owner.");
    }
  };

  const buildSummaryText = (includeProfit = false) => {
    const lines = [
      `*${profile?.storeName || "KiranaStock Store"} — Day Close Report*`,
      `Date: ${selectedDate}`,
      ``,
      `💰 *Sales Reconciliation (${report.activeCount} bills, ${report.totalUnits} units)*`,
      `• Cash: ${formatINR(report.cashTotal)}`,
      `• UPI/QR: ${formatINR(report.upiTotal)}`,
      `• Khata: ${formatINR(report.khataTotal)}`,
      `• *Total Sales: ${formatINR(report.totalRevenue)}*`,
    ];
    if (includeProfit) {
      lines.push(`• Cost: ${formatINR(report.totalCost)}`);
      lines.push(`• *Gross Profit: ${formatINR(report.totalProfit)} (${report.overallMarginPct}% margin)*`);
    }
    if (report.voidedSales.length > 0 || report.editedSales.length > 0) {
      lines.push(``);
      lines.push(`⚠️ *Billing Differences*`);
      lines.push(`• Voided: ${report.voidedSales.length} (${formatINR(report.voidedValue)})`);
      lines.push(`• Edited: ${report.editedSales.length}`);
    }
    lines.push(``);
    lines.push(`📦 Inbound Today: ${report.inboundItems.length} SKUs (${formatINR(report.inboundValue)})`);
    lines.push(`🚫 Already Expired: ${report.expiredItems.length} SKUs (${formatINR(report.expiredValue)})`);
    lines.push(`⏰ Near Expiry: ${report.nearExpiryItems.length} SKUs (${formatINR(report.nearExpiryValue)})`);
    if (report.urgentReorders.length > 0) {
      lines.push(``);
      lines.push(`🛒 *Reorder Tonight (Avoid OOS — ${report.urgentReorders.length} SKUs)*`);
      lines.push(`• Est. Cost: ${formatINR(report.reorderEstimatedCost)} | Revenue Protected: ~${formatINR(report.revenueAtRisk)}`);
      report.urgentReorders.slice(0, 5).forEach((p, idx) => {
        lines.push(`${idx + 1}. ${p.productName} — Order *${p.recommendedOrderQty} ${p.unit}* (${p.daysRemainingFormatted || "Low"})`);
      });
    }
    lines.push(`📒 Pending Khata: ${formatINR(report.pendingKhata)} | Hero VIPs: ${report.heroCount}`);
    return lines.join("\n");
  };

  const buildUrgentReorderPo = () => {
    const lines = [
      `*Urgent Restock Order (Prevent OOS)*`,
      `From: *${profile?.storeName || "Kirana Store"}*`,
      `Date: ${selectedDate}`,
      ``,
      ...report.urgentReorders.map(
        (p, idx) => `${idx + 1}. ${p.productName} — *${p.recommendedOrderQty} ${p.unit}*`
      ),
      ``,
      `Est. Order Total: *${formatINR(report.reorderEstimatedCost)}*`,
      `Please confirm earliest delivery. Thank you!`,
    ];
    return lines.join("\n");
  };

  const buildDistributorReturnSlip = () => {
    const lines = [
      `*Near-Expiry Return / Exchange Request*`,
      `From: *${profile?.storeName || "Kirana Store"}*`,
      `Date: ${selectedDate}`,
      ``,
      `Please arrange return/replacement for:`,
      ...report.nearExpiryItems.map(
        (i, idx) => `${idx + 1}. ${i.name} — ${i.qty} ${i.unit} (${i.badge})`
      ),
      ``,
      `Total Cost Value: *${formatINR(report.nearExpiryValue)}*`,
      `Thank you!`,
    ];
    return lines.join("\n");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText(ownerUnlocked && tab === "owner"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0 bg-slate-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-emerald-600 text-white shrink-0">
              <ReceiptIndianRupee className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                End-of-Day (Day Close) Report
              </h3>
              <p className="text-[11px] text-slate-500">
                Cash drawer reconciliation &amp; owner profit margins
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-2 py-1 text-[11px] bg-white border border-slate-200 rounded-lg font-medium text-slate-700"
            />
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Tabs: Cashier vs Owner Profit & Margin */}
        <div className="px-4 sm:px-5 pt-3 flex items-center gap-2 border-b border-slate-100 shrink-0">
          <button
            type="button"
            onClick={() => setTab("cashier")}
            className={`px-3 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              tab === "cashier"
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Cashier Reconciliation
          </button>
          <button
            type="button"
            onClick={() => setTab("owner")}
            className={`px-3 py-2 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              tab === "owner"
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {ownerUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>Owner Profit &amp; Margin</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs flex-1">
          {tab === "cashier" ? (
            <>
              {/* Cash Drawer Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-[10px] font-semibold text-emerald-700 uppercase">Cash Drawer</div>
                  <div className="text-base font-black text-emerald-900 mt-0.5">{formatINR(report.cashTotal)}</div>
                </div>
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                  <div className="text-[10px] font-semibold text-blue-700 uppercase">UPI / QR</div>
                  <div className="text-base font-black text-blue-900 mt-0.5">{formatINR(report.upiTotal)}</div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-[10px] font-semibold text-amber-700 uppercase">Khata (Credit)</div>
                  <div className="text-base font-black text-amber-900 mt-0.5">{formatINR(report.khataTotal)}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 text-white">
                  <div className="text-[10px] font-semibold text-slate-300 uppercase">Total Sales</div>
                  <div className="text-base font-black mt-0.5">{formatINR(report.totalRevenue)}</div>
                  <div className="text-[10px] text-emerald-300">{report.activeCount} bills • {report.totalUnits} u</div>
                </div>
              </div>

              {/* Billing Differences */}
              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  report.voidedSales.length > 0 || report.editedSales.length > 0
                    ? "bg-rose-50 border-rose-200 text-rose-900"
                    : "bg-slate-50 border-slate-200 text-slate-700"
                }`}
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    <b>Billing Differences:</b> {report.voidedSales.length} voided ({formatINR(report.voidedValue)}) •{" "}
                    {report.editedSales.length} edited today
                  </span>
                </div>
              </div>

              {/* Inbound & Khata Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <Package className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Inbound Stock Today</span>
                  </div>
                  <div className="text-sm font-black text-slate-900">
                    {report.inboundItems.length} SKUs • {report.inboundUnits} units ({formatINR(report.inboundValue)})
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <Users className="w-3.5 h-3.5 text-blue-600" />
                    <span>Khata &amp; Repeat Buyers</span>
                  </div>
                  <div className="text-sm font-black text-slate-900">
                    Pending: {formatINR(report.pendingKhata)} • {report.heroCount} Hero VIPs
                  </div>
                </div>
              </div>

              {/* Expiry & Distributor Return Slip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200">
                  <div className="text-[11px] font-bold text-rose-800">Already Expired (Pull Off Shelf)</div>
                  <div className="text-base font-black text-rose-700 mt-0.5">
                    {report.expiredItems.length} SKUs • {formatINR(report.expiredValue)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-amber-900">Near Expiry (Exchange/Return)</div>
                    <div className="text-base font-black text-amber-800 mt-0.5">
                      {report.nearExpiryItems.length} SKUs • {formatINR(report.nearExpiryValue)}
                    </div>
                  </div>
                  {report.nearExpiryItems.length > 0 && (
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(buildDistributorReturnSlip())}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold shrink-0"
                    >
                      WhatsApp Return
                    </a>
                  )}
                </div>
              </div>

              {/* Urgent Reorder Tonight (Prevent OOS & Revenue Loss) */}
              <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-blue-950">
                      What to Reorder Tonight (Avoid OOS &amp; Revenue Loss)
                    </div>
                    <div className="text-[11px] text-blue-800">
                      <b>{report.urgentReorders.length} urgent SKUs</b> • Est. Order{" "}
                      <b>{formatINR(report.reorderEstimatedCost)}</b>
                      {report.revenueAtRisk > 0 && (
                        <span> • Revenue at Risk: ~<b>{formatINR(report.revenueAtRisk)}</b></span>
                      )}
                    </div>
                  </div>
                  {report.urgentReorders.length > 0 && (
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(buildUrgentReorderPo())}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold shrink-0"
                    >
                      WhatsApp PO (₹0)
                    </a>
                  )}
                </div>

                {report.urgentReorders.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                    {report.urgentReorders.slice(0, 6).map((p) => (
                      <div
                        key={p.productId}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-blue-100 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 truncate">{p.productName}</div>
                          <div className="text-[10px] text-rose-600 font-medium">
                            {p.daysRemainingFormatted || "Low stock"}
                          </div>
                        </div>
                        <span className="font-bold text-blue-800 shrink-0">
                          +{p.recommendedOrderQty} {p.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-emerald-700 font-semibold">
                    ✓ All products are well-stocked — zero OOS risk tonight!
                  </div>
                )}
              </div>
            </>
          ) : !ownerUnlocked ? (
            /* Owner PIN Lock Screen */
            <form
              onSubmit={handleUnlockOwner}
              className="max-w-xs mx-auto py-8 text-center space-y-3"
            >
              <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Owner / Admin Access Only</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Enter your Owner PIN to view per-sale cost, profit (₹), and margin %.
                </p>
              </div>
              <input
                type="password"
                inputMode="numeric"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter Owner PIN"
                className="w-full px-3 py-2 text-center tracking-widest font-bold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
              />
              {pinError && <p className="text-[11px] text-rose-600 font-semibold">{pinError}</p>}
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                Unlock Profit Report
              </button>
            </form>
          ) : (
            /* Unlocked Owner Profit & Margin Per Sale */
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">Total Revenue</div>
                  <div className="text-base font-black text-slate-900 mt-0.5">{formatINR(report.totalRevenue)}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">Total Cost</div>
                  <div className="text-base font-black text-slate-700 mt-0.5">{formatINR(report.totalCost)}</div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-[10px] font-semibold text-emerald-700 uppercase">Gross Profit</div>
                  <div className="text-base font-black text-emerald-800 mt-0.5">{formatINR(report.totalProfit)}</div>
                </div>
                <div className="p-3 rounded-xl bg-teal-600 text-white">
                  <div className="text-[10px] font-semibold text-teal-100 uppercase">Avg Margin</div>
                  <div className="text-base font-black mt-0.5 flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" />
                    <span>{report.overallMarginPct}%</span>
                  </div>
                </div>
              </div>

              {/* Per-Sale Profit Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto max-h-60">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Item</th>
                        <th className="py-2 px-2 text-center">Qty</th>
                        <th className="py-2 px-2 text-right">Sale ₹</th>
                        <th className="py-2 px-2 text-right">Cost ₹</th>
                        <th className="py-2 px-2 text-right">Profit ₹</th>
                        <th className="py-2 px-3 text-right">Margin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.saleProfitRows.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-400">
                            No sales recorded on {selectedDate}.
                          </td>
                        </tr>
                      ) : (
                        report.saleProfitRows.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-50/70">
                            <td className="py-2 px-3 font-semibold text-slate-800 max-w-[160px] truncate">
                              {row.productName}
                            </td>
                            <td className="py-2 px-2 text-center font-medium">{row.qty}</td>
                            <td className="py-2 px-2 text-right font-medium">{formatINR(row.saleAmt)}</td>
                            <td className="py-2 px-2 text-right text-slate-500">{formatINR(row.costAmt)}</td>
                            <td
                              className={`py-2 px-2 text-right font-bold ${
                                row.profit >= 0 ? "text-emerald-700" : "text-rose-600"
                              }`}
                            >
                              {formatINR(row.profit)}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <span
                                className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                                  row.marginPct >= 12
                                    ? "bg-emerald-100 text-emerald-800"
                                    : row.marginPct >= 0
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-rose-100 text-rose-700"
                                }`}
                              >
                                {row.marginPct}%
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied!" : "Copy Summary"}</span>
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                buildSummaryText(ownerUnlocked && tab === "owner")
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Send to WhatsApp (₹0)</span>
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
