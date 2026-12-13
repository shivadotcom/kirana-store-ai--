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
  const [customQuantities, setCustomQuantities] = useState({});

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

  // Filtered restock list
  const filteredItems = useMemo(() => {
    return restockItems.filter((item) => {
      if (filterSupplier !== "all" && item.supplierName !== filterSupplier) return false;
      if (filterUrgency === "critical" && item.urgency !== "CRITICAL") return false;
      if (filterUrgency === "high" && item.urgency !== "HIGH" && item.urgency !== "CRITICAL") return false;
      if (filterUrgency === "ordered" && !item.hasPendingOrder) return false;
      return true;
    });
  }, [restockItems, filterSupplier, filterUrgency]);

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

        {/* Supplier Selector */}
        <div className="w-full sm:w-64">
          <select
            value={filterSupplier}
            onChange={(e) => setFilterSupplier(e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-700"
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

      {/* Recommendations Cards / Table */}
      <div className="space-y-3">
        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <p className="text-base font-bold text-slate-800">All products have sufficient stock!</p>
            <p className="text-xs text-slate-500 mt-1">No pending restock orders matching this filter.</p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const effectiveQty = getEffectiveQty(item);
            const lineCost = effectiveQty * item.purchasePrice;
            const isCritical = item.urgency === "CRITICAL";

            return (
              <div
                key={item.productId}
                className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all ${
                  item.hasPendingOrder
                    ? "border-blue-200 bg-blue-50/20"
                    : isCritical
                    ? "border-rose-200 hover:border-rose-300 shadow-xs"
                    : "border-slate-200/80 hover:border-slate-300 shadow-xs"
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left Column: Product & Stock Context */}
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-base text-slate-900">
                        {item.productName}
                      </span>
                      {/* Urgency Badge */}
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isCritical
                            ? "bg-rose-100 text-rose-700"
                            : item.urgency === "HIGH"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {item.urgency} Urgency
                      </span>

                      {/* Lead Time warning badge */}
                      {item.willRunOutBeforeDelivery && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-600 text-white">
                          <AlertTriangle className="w-2.5 h-2.5" />
                          <span>Empty Before Delivery</span>
                        </span>
                      )}

                      {item.hasPendingOrder && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                          <Truck className="w-3 h-3" />
                          <span>Order Placed ({item.pendingOrder?.quantity} on the way)</span>
                        </span>
                      )}
                    </div>

                    {/* Stock status detail line */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span>
                        Current Stock: <b className="text-slate-900">{item.currentStock} {item.unit}</b>
                      </span>
                      <span>
                        Daily Sales (ADS): <b className="text-slate-900">{item.ads} {item.unit}/day</b>
                      </span>
                      <span>
                        Days Remaining:{" "}
                        <b className={isCritical ? "text-rose-600 font-bold" : "text-amber-600"}>
                          {item.daysRemainingFormatted}
                        </b>
                      </span>
                      <span>
                        Delivery Lead Time: <b className="text-slate-900">{item.deliveryDays} Days</b>
                      </span>
                    </div>

                    {/* Real Supplier Line & Direct Action Buttons (shown only when user has added a supplier) */}
                    {(() => {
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
                      const hasSupplier = Boolean(supplierDisplayName || directPhone);

                      if (!hasSupplier) {
                        if (!onNavigateToSuppliers) return null;
                        return (
                          <div className="text-xs text-slate-500 flex items-center pt-1.5">
                            <button
                              onClick={() => onNavigateToSuppliers()}
                              className="text-[11px] text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer"
                            >
                              + Add Your Supplier →
                            </button>
                          </div>
                        );
                      }

                      const waLink = directPhone
                        ? buildWhatsAppSupplierUrl(directPhone, profile?.storeName, [
                            { productName: item.productName, quantity: effectiveQty, unit: item.unit },
                          ])
                        : null;

                      return (
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 pt-1.5">
                          <span className="font-medium text-slate-700">
                            Distributor: <b>{supplierDisplayName}</b>
                          </span>

                          {directPhone && (
                            <a
                              href={`tel:${directPhone}`}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded transition-colors"
                              title="Call Distributor phone directly"
                            >
                              <Phone className="w-2.5 h-2.5 text-blue-600" />
                              <span>{directPhone}</span>
                            </a>
                          )}

                          {waLink && (
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded transition-colors"
                              title="Send 1-Click WhatsApp Purchase Order"
                            >
                              <MessageSquare className="w-2.5 h-2.5 text-emerald-600" />
                              <span>WhatsApp PO</span>
                            </a>
                          )}

                          {onNavigateToSuppliers && (
                            <button
                              onClick={() => onNavigateToSuppliers()}
                              className="text-[11px] text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer ml-auto"
                            >
                              Connect Mandi →
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Middle Column: Order Qty & Cost */}
                  <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200/60 shrink-0">
                    <div>
                      <div className="text-[11px] text-slate-500 font-medium mb-1">
                        Order Qty ({item.unit})
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleQtyChange(item.productId, effectiveQty - 5)}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          value={effectiveQty}
                          onChange={(e) => handleQtyChange(item.productId, e.target.value)}
                          className="w-16 text-center py-1 font-bold text-slate-900 bg-white border border-slate-300 rounded-lg text-sm"
                        />
                        <button
                          onClick={() => handleQtyChange(item.productId, effectiveQty + 5)}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="border-l border-slate-200 pl-4">
                      <div className="text-[11px] text-slate-500 font-medium">Restock Cost</div>
                      <div className="text-base font-bold text-emerald-700">
                        {formatINR(lineCost)}
                      </div>
                      <div className="text-[10px] text-slate-400">@ {formatINR(item.purchasePrice)}/unit</div>
                    </div>
                  </div>

                  {/* Right Column: Order / Restocked Actions */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-end gap-2 shrink-0">
                    {item.hasPendingOrder ? (
                      <button
                        onClick={() => onMarkAsRestocked(item.productId, item.pendingOrder?.quantity || effectiveQty)}
                        className="w-full px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Received Stock</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => onMarkAsOrdered(item.productId, effectiveQty)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Truck className="w-4 h-4 text-emerald-400" />
                        <span>Mark Ordered</span>
                      </button>
                    )}

                    {!item.hasPendingOrder && (
                      <button
                        onClick={() => onMarkAsRestocked(item.productId, effectiveQty)}
                        title="Directly receive and add quantity into inventory stock"
                        className="text-[11px] text-slate-500 hover:text-emerald-700 font-semibold transition-colors"
                      >
                        Direct Restock (+{effectiveQty})
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
