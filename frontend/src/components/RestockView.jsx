import React, { useState, useMemo } from "react";
import {
  ClipboardList,
  Truck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Phone,
  MessageSquare,
  IndianRupee,
  Package,
  Layers,
  ArrowRight,
  Filter,
  ExternalLink,
} from "lucide-react";
import { formatINR } from "../utils/calculator";
import { buildWhatsAppSupplierUrl } from "../data/supplierData";

export default function RestockView({
  predictions,
  orders,
  suppliers = [],
  profile,
  onNavigateToSuppliers,
  onMarkAsOrdered,
  onMarkAsRestocked,
  onOpenWhatsAppModal,
  hinglishMode,
}) {
  const [filterSupplier, setFilterSupplier] = useState("all");
  const [filterUrgency, setFilterUrgency] = useState("all"); // 'all', 'critical', 'high', 'ordered'
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("urgency"); // 'urgency', 'cost', 'stock_asc', 'name'
  const [visibleLimit, setVisibleLimit] = useState(25);
  const [customQuantities, setCustomQuantities] = useState({});
  const [receiveTarget, setReceiveTarget] = useState(null);
  const [receivedQty, setReceivedQty] = useState("");
  const [receivedCost, setReceivedCost] = useState("");
  const [receivedExpiry, setReceivedExpiry] = useState("");
  const [receivedBatchNo, setReceivedBatchNo] = useState("");
  const [receivedNote, setReceivedNote] = useState("");

  const openReceiveModal = (item, orderedQty) => {
    setReceiveTarget({ item, orderedQty });
    setReceivedQty(String(orderedQty));
    setReceivedCost(String(item.purchasePrice || 0));
    setReceivedExpiry("");
    setReceivedBatchNo("");
    setReceivedNote("");
  };

  const handleConfirmReceive = (e) => {
    e.preventDefault();
    if (!receiveTarget) return;
    const qtyNum = Math.max(0, Number(receivedQty) || 0);
    const costNum = Math.max(0, Number(receivedCost) || receiveTarget.item.purchasePrice || 0);
    onMarkAsRestocked(receiveTarget.item.productId, qtyNum, {
      orderedQty: receiveTarget.orderedQty,
      unitCost: costNum,
      expiryDate: receivedExpiry,
      batchNo: receivedBatchNo.trim(),
      note: receivedNote.trim(),
    });
    setReceiveTarget(null);
  };

  // Products that need restocking (urgency != LOW or has pending order)
  const restockItems = useMemo(() => {
    return predictions.filter(
      (p) => p.urgency === "CRITICAL" || p.urgency === "HIGH" || p.urgency === "MEDIUM" || p.hasPendingOrder
    );
  }, [predictions]);

  // Extract supplier names for filter dropdown
  const supplierFilterOptions = useMemo(() => {
    const list = Array.from(new Set(restockItems.map((p) => p.supplierName).filter(Boolean)));
    return ["all", ...list];
  }, [restockItems]);

  // Filtered & sorted restock list
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = restockItems.filter((item) => {
      if (filterSupplier !== "all" && item.supplierName !== filterSupplier) return false;
      if (filterUrgency === "critical" && item.urgency !== "CRITICAL") return false;
      if (filterUrgency === "high" && item.urgency !== "HIGH" && item.urgency !== "CRITICAL") return false;
      if (filterUrgency === "ordered" && !item.hasPendingOrder) return false;
      if (
        q &&
        !String(item.productName || "").toLowerCase().includes(q) &&
        !String(item.supplierName || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const urgencyRank = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
    return [...filtered].sort((a, b) => {
      if (sortBy === "stock_asc") return (Number(a.currentStock) || 0) - (Number(b.currentStock) || 0);
      if (sortBy === "name") return String(a.productName || "").localeCompare(String(b.productName || ""));
      if (sortBy === "cost") {
        const aCost = (Number(customQuantities[a.productId] ?? a.recommendedOrderQty) || 0) * (Number(a.purchasePrice) || 0);
        const bCost = (Number(customQuantities[b.productId] ?? b.recommendedOrderQty) || 0) * (Number(b.purchasePrice) || 0);
        return bCost - aCost;
      }
      return (urgencyRank[a.urgency] ?? 9) - (urgencyRank[b.urgency] ?? 9);
    });
  }, [restockItems, filterSupplier, filterUrgency, searchQuery, sortBy, customQuantities]);

  // Handle custom qty adjustments
  const handleQtyChange = (productId, val) => {
    const num = Math.max(1, parseInt(val, 10) || 1);
    setCustomQuantities((prev) => ({
      ...prev,
      [productId]: num,
    }));
  };

  const getEffectiveQty = (item) => {
    return customQuantities[item.productId] !== undefined
      ? customQuantities[item.productId]
      : item.recommendedOrderQty || 10;
  };

  // Aggregated totals
  const totalReorderCost = filteredItems.reduce((acc, item) => {
    if (item.hasPendingOrder) return acc;
    const qty = getEffectiveQty(item);
    return acc + qty * item.purchasePrice;
  }, 0);

  const pendingOrderCount = restockItems.filter((p) => p.hasPendingOrder).length;

  return (
    <div className="space-y-6">
      {/* Top Header & Fast Supplier PO Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Restock Recommendations</h2>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800">
              {restockItems.length} Products Needing Action
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Review suggested reorder quantities, estimate purchase costs, and issue supplier orders
          </p>
          {hinglishMode && (
            <p className="text-xs text-amber-700 font-medium mt-0.5">
              सामान मंगाने की सूची: यहाँ से सप्लायर को व्हाट्सएप पर आर्डर भेजें या माल आने पर स्टॉक अपडेट करें।
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenWhatsAppModal(filteredItems, customQuantities)}
            disabled={filteredItems.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Generate WhatsApp Order Slip</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Estimated Restock Budget</div>
            <div className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
              {formatINR(totalReorderCost)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">For {filteredItems.filter(i => !i.hasPendingOrder).length} un-ordered items</div>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Critical Runout Risks</div>
            <div className="text-xl sm:text-2xl font-bold text-rose-600 mt-1">
              {restockItems.filter((p) => p.urgency === "CRITICAL").length} Items
            </div>
            <div className="text-[11px] text-rose-500 mt-0.5">Will empty in ≤ 2 days or before delivery</div>
          </div>
          <div className="p-3 rounded-xl bg-rose-50 text-rose-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Orders Already In Transit</div>
            <div className="text-xl sm:text-2xl font-bold text-blue-600 mt-1">
              {pendingOrderCount} Placed
            </div>
            <div className="text-[11px] text-blue-500 mt-0.5">Awaiting supplier delivery</div>
          </div>
          <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
            <Truck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Urgency Filter */}
          <button
            onClick={() => setFilterUrgency("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              filterUrgency === "all"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            All Needing Restock ({restockItems.length})
          </button>
          <button
            onClick={() => setFilterUrgency("critical")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              filterUrgency === "critical"
                ? "bg-rose-600 text-white"
                : "bg-rose-50 text-rose-700 hover:bg-rose-100"
            }`}
          >
            Critical Only
          </button>
          <button
            onClick={() => setFilterUrgency("ordered")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              filterUrgency === "ordered"
                ? "bg-blue-600 text-white"
                : "bg-blue-50 text-blue-700 hover:bg-blue-100"
            }`}
          >
            In Transit ({pendingOrderCount})
          </button>
        </div>

        {/* Search + Sort + Supplier Selector */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search product / supplier..."
            className="w-full sm:w-48 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-700"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort restock items"
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 cursor-pointer"
          >
            <option value="urgency">Sort: Urgency</option>
            <option value="cost">Sort: Highest Cost</option>
            <option value="stock_asc">Sort: Lowest Stock</option>
            <option value="name">Sort: Name (A–Z)</option>
          </select>
          <select
            value={filterSupplier}
            onChange={(e) => setFilterSupplier(e.target.value)}
            className="w-full sm:w-48 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-700"
          >
            <option value="all">All Suppliers (सभी सप्लायर)</option>
            {supplierFilterOptions.filter((s) => s !== "all").map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Compact Scalable Table (1,500–2,000 SKU ready) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <p className="text-base font-bold text-slate-800">All products have sufficient stock!</p>
            <p className="text-xs text-slate-500 mt-1">No pending restock orders matching this filter.</p>
          </div>
        ) : (
          <>
            <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span>
                Showing <b className="text-slate-900">{Math.min(visibleLimit, filteredItems.length)}</b> of{" "}
                <b className="text-slate-900">{filteredItems.length}</b> items needing restock
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-white">
                    <th className="py-2.5 px-4">Product &amp; Urgency</th>
                    <th className="py-2.5 px-3">Stock / ADS / Lead</th>
                    <th className="py-2.5 px-3">Order Qty</th>
                    <th className="py-2.5 px-3 text-right">Restock Cost</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredItems.slice(0, visibleLimit).map((item) => {
                    const effectiveQty = getEffectiveQty(item);
                    const lineCost = effectiveQty * item.purchasePrice;
                    const isCritical = item.urgency === "CRITICAL";
                    const matchedSup = suppliers.find(
                      (s) =>
                        (item.supplierPhone && s.phone === item.supplierPhone) ||
                        (item.supplierName && s.name.toLowerCase().includes(item.supplierName.toLowerCase())) ||
                        (Array.isArray(s.brandsSupplied) &&
                          s.brandsSupplied.some((b) => item.productName.toLowerCase().includes(b.toLowerCase())))
                    );
                    const rawPhone = item.supplierPhone || matchedSup?.phone || "";
                    const directPhone = String(rawPhone).replace(/[^0-9+\-\s]/g, "").trim();
                    const supplierDisplayName = item.supplierName || matchedSup?.name || "";
                    const waLink = directPhone
                      ? buildWhatsAppSupplierUrl(directPhone, profile?.storeName, [
                          { productName: item.productName, quantity: effectiveQty, unit: item.unit },
                        ])
                      : null;

                    return (
                      <tr
                        key={item.productId}
                        className={`transition-colors ${
                          item.hasPendingOrder
                            ? "bg-blue-50/30 hover:bg-blue-50/60"
                            : isCritical
                              ? "hover:bg-rose-50/40"
                              : "hover:bg-slate-50/80"
                        }`}
                      >
                        <td className="py-2.5 px-4 max-w-[280px]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-slate-900 truncate">{item.productName}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                                isCritical
                                  ? "bg-rose-100 text-rose-700"
                                  : item.urgency === "HIGH"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {item.urgency}
                            </span>
                            {item.willRunOutBeforeDelivery && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-600 text-white">
                                Empty Risk
                              </span>
                            )}
                            {item.hasPendingOrder && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-100 text-blue-800">
                                In Transit ({item.pendingOrder?.quantity})
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[10px] text-slate-500">
                            {supplierDisplayName ? (
                              <span className="font-medium text-slate-600 truncate">
                                {supplierDisplayName}
                              </span>
                            ) : onNavigateToSuppliers ? (
                              <button
                                type="button"
                                onClick={() => onNavigateToSuppliers()}
                                className="text-emerald-700 hover:underline font-semibold cursor-pointer"
                              >
                                + Add Supplier
                              </button>
                            ) : null}
                            {directPhone && (
                              <a
                                href={`tel:${directPhone}`}
                                className="text-blue-600 hover:underline inline-flex items-center gap-0.5 font-semibold"
                              >
                                <Phone className="w-2.5 h-2.5" /> Call
                              </a>
                            )}
                            {waLink && (
                              <a
                                href={waLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-emerald-700 hover:underline inline-flex items-center gap-0.5 font-semibold"
                              >
                                <MessageSquare className="w-2.5 h-2.5" /> WA PO
                              </a>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap text-[11px] text-slate-600">
                          <div>
                            <b className="text-slate-900">{item.currentStock}</b> {item.unit}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {item.ads}/day • Lead {item.deliveryDays}d
                          </div>
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleQtyChange(item.productId, effectiveQty - 5)}
                              className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-300 font-bold text-slate-700 cursor-pointer"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              value={effectiveQty}
                              onChange={(e) => handleQtyChange(item.productId, e.target.value)}
                              className="w-12 text-center py-0.5 font-bold text-slate-900 bg-white border border-slate-300 rounded-md text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleQtyChange(item.productId, effectiveQty + 5)}
                              className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-300 font-bold text-slate-700 cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <div className="font-black text-emerald-700">{formatINR(lineCost)}</div>
                          <div className="text-[10px] text-slate-400">@ {formatINR(item.purchasePrice)}</div>
                        </td>

                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {item.hasPendingOrder ? (
                              <button
                                type="button"
                                onClick={() => openReceiveModal(item, item.pendingOrder?.quantity || effectiveQty)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Receive</span>
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onMarkAsOrdered(item.productId, effectiveQty)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Truck className="w-3 h-3 text-emerald-400" />
                                  <span>Order</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openReceiveModal(item, effectiveQty)}
                                  title={`Receive actual qty & expiry into stock`}
                                  className="px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10px] font-bold cursor-pointer"
                                >
                                  +{effectiveQty}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredItems.length > visibleLimit && (
              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((n) => n + 25)}
                  className="px-4 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 font-bold text-slate-800 cursor-pointer"
                >
                  Show 25 More ({filteredItems.length - visibleLimit} left)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleLimit(filteredItems.length)}
                  className="px-3 py-1.5 rounded-xl text-emerald-700 hover:bg-emerald-50 font-semibold cursor-pointer"
                >
                  Show All
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Actual Receipt Modal (handles short delivery, actual cost & expiry batch) */}
      {receiveTarget && (() => {
        const orderedNum = Number(receiveTarget.orderedQty) || 0;
        const actualNum = Math.max(0, Number(receivedQty) || 0);
        const diff = actualNum - orderedNum;
        const invoiceVal = actualNum * (Number(receivedCost) || 0);

        return (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
            <form
              onSubmit={handleConfirmReceive}
              className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden"
            >
              <div className="p-4 sm:p-5 bg-emerald-700 text-white flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-base font-bold truncate">
                    Receive Actual Stock
                  </h3>
                  <p className="text-[11px] text-emerald-100 truncate">
                    {receiveTarget.item.productName} • Ordered: {orderedNum} {receiveTarget.item.unit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiveTarget(null)}
                  className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Actual Received Qty *
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={receivedQty}
                      onChange={(e) => setReceivedQty(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-black bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Actual Cost / Unit (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={receivedCost}
                      onChange={(e) => setReceivedCost(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-bold bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {diff !== 0 && (
                  <div
                    className={`p-2.5 rounded-xl border text-[11px] font-bold ${
                      diff < 0
                        ? "bg-amber-50 border-amber-300 text-amber-900"
                        : "bg-blue-50 border-blue-200 text-blue-800"
                    }`}
                  >
                    {diff < 0
                      ? `Short delivery: ${Math.abs(diff)} ${receiveTarget.item.unit} not received — only ${actualNum} will be added to stock.`
                      : `Extra received: +${diff} ${receiveTarget.item.unit} above ordered qty.`}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Expiry Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={receivedExpiry}
                      onChange={(e) => setReceivedExpiry(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Batch No. (Optional)
                    </label>
                    <input
                      type="text"
                      value={receivedBatchNo}
                      onChange={(e) => setReceivedBatchNo(e.target.value)}
                      placeholder="e.g., B-104"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Note (e.g., short supply reason)
                  </label>
                  <input
                    type="text"
                    value={receivedNote}
                    onChange={(e) => setReceivedNote(e.target.value)}
                    placeholder="e.g., 3 packets unavailable with distributor"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between font-bold">
                  <span>Actual Invoice Value</span>
                  <span className="text-sm text-emerald-700">{formatINR(invoiceVal)}</span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setReceiveTarget(null)}
                    className="flex-1 min-h-[42px] rounded-xl border border-slate-300 bg-white text-slate-700 font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs cursor-pointer"
                  >
                    Confirm Receipt ({actualNum})
                  </button>
                </div>
              </div>
            </form>
          </div>
        );
      })()}
    </div>
  );
}
