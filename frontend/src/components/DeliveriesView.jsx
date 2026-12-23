import React, { useState, useEffect, useMemo } from "react";
import {
  Truck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Phone,
  MessageSquare,
  IndianRupee,
  Package,
  RefreshCw,
  Navigation,
  XCircle,
  X,
} from "lucide-react";
import { formatINR } from "../utils/calculator";
import {
  getOrderSlaInfo,
  formatDistance,
  buildGoogleMapsDirectionsUrl,
} from "../utils/deliveryHelper";

const CANCEL_REASONS = {
  shop: [
    "Item out of stock",
    "Shop closed / closing soon",
    "Delivery boy unavailable",
    "Outside delivery radius",
    "Price / billing issue",
  ],
  customer: [
    "Customer requested cancellation",
    "Customer not answering phone",
    "Wrong / incomplete address",
    "Duplicate / fake order",
    "Customer refused delivery",
  ],
};

const FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "delayed", label: "Delayed" },
  { id: "delivered", label: "Delivered" },
  { id: "unpaid", label: "Payment Pending" },
];

const STATUS_BADGE = {
  new: { label: "New Order", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  packing: { label: "Packing", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  out_for_delivery: { label: "Out for Delivery", cls: "bg-purple-50 text-purple-700 border-purple-200" },
  delivered: { label: "Delivered", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancelled: { label: "Cancelled", cls: "bg-slate-100 text-slate-600 border-slate-200" },
};

const SLA_BADGE = {
  on_track: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border-amber-300",
  delayed: "bg-rose-50 text-rose-700 border-rose-300 font-black",
  delivered_on_time: "bg-emerald-50 text-emerald-700 border-emerald-200",
  delivered_delayed: "bg-rose-50 text-rose-700 border-rose-200",
  cancelled: "bg-slate-100 text-slate-500 border-slate-200",
};

export default function DeliveriesView({
  orders = [],
  profile = {},
  onUpdateOrder,
  onSyncDeliveredOrders,
  onOpenSettings,
  cloudSyncError = "",
}) {
  const [filter, setFilter] = useState("all");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [cancelTargetOrder, setCancelTargetOrder] = useState(null);
  const [cancelSide, setCancelSide] = useState("shop"); // 'shop' | 'customer'
  const [cancelReason, setCancelReason] = useState("");
  const [cancelNote, setCancelNote] = useState("");
  const [partialTargetOrder, setPartialTargetOrder] = useState(null);
  const [oosIds, setOosIds] = useState({}); // { itemKey: true }

  // Tick every 30s so active SLA countdowns stay accurate
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const enrichedOrders = useMemo(() => {
    return (orders || [])
      .map((order) => ({
        ...order,
        sla: getOrderSlaInfo(order, nowMs),
      }))
      .sort((a, b) => {
        const at = new Date(a.orderedAt || a.createdAt || 0).getTime();
        const bt = new Date(b.orderedAt || b.createdAt || 0).getTime();
        return bt - at;
      });
  }, [orders, nowMs]);

  const metrics = useMemo(() => {
    const nonCancelled = enrichedOrders.filter((o) => o.status !== "cancelled");
    const active = nonCancelled.filter((o) => o.status !== "delivered");
    const delivered = nonCancelled.filter((o) => o.status === "delivered");
    const delayed = nonCancelled.filter((o) => o.sla.isDelayed);
    const onTimeDelivered = delivered.filter((o) => !o.sla.isDelayed);
    const onTimeRate =
      delivered.length > 0
        ? Math.round((onTimeDelivered.length / delivered.length) * 100)
        : 100;
    const avgDeliveryMin =
      delivered.length > 0
        ? Math.round(
            delivered.reduce((sum, o) => sum + (o.sla.elapsedMinutes || 0), 0) /
              delivered.length
          )
        : Number(profile?.deliveryTimeMinutes) || 15;
    const collectedTotal = nonCancelled
      .filter((o) => o.paymentStatus === "collected")
      .reduce((sum, o) => sum + (Number(o.grandTotal) || 0), 0);

    return {
      total: nonCancelled.length,
      activeCount: active.length,
      deliveredCount: delivered.length,
      delayedCount: delayed.length,
      onTimeRate,
      avgDeliveryMin,
      collectedTotal,
    };
  }, [enrichedOrders, profile?.deliveryTimeMinutes]);

  const filteredOrders = useMemo(() => {
    return enrichedOrders.filter((o) => {
      if (filter === "active") return o.status !== "delivered" && o.status !== "cancelled";
      if (filter === "delayed") return o.sla.isDelayed && o.status !== "cancelled";
      if (filter === "delivered") return o.status === "delivered";
      if (filter === "unpaid") return o.paymentStatus !== "collected" && o.status !== "cancelled";
      return true;
    });
  }, [enrichedOrders, filter]);

  const handleStatusChange = (order, nextStatus) => {
    if (nextStatus === "cancelled") {
      setCancelTargetOrder(order);
      setCancelSide("shop");
      setCancelReason(CANCEL_REASONS.shop[0]);
      setCancelNote("");
      return;
    }
    const patch = { status: nextStatus };
    if (nextStatus === "delivered") {
      patch.deliveredAt = new Date().toISOString();
    }
    onUpdateOrder(order.orderId || order.id, patch);
  };

  const handleOpenPartialModal = (order) => {
    const preset = {};
    (order.unavailableItems || []).forEach((u) => {
      preset[u.id || u.name] = true;
    });
    setOosIds(preset);
    setPartialTargetOrder(order);
  };

  const handleConfirmPartialOrder = () => {
    if (!partialTargetOrder) return;
    const allItems = partialTargetOrder.items || [];
    const available = allItems.filter((item) => !oosIds[item.id || item.name]);
    const unavailable = allItems.filter((item) => oosIds[item.id || item.name]);

    if (available.length === 0) {
      // Every item marked OOS -> redirect straight to Cancel Full Order
      const target = partialTargetOrder;
      setPartialTargetOrder(null);
      setCancelTargetOrder(target);
      setCancelSide("shop");
      setCancelReason("Item out of stock");
      setCancelNote("All ordered items are currently out of stock.");
      return;
    }

    const newSubtotal = available.reduce(
      (sum, i) => sum + (Number(i.sellingPrice) || 0) * (Number(i.qty) || 0),
      0
    );
    const keepFree =
      newSubtotal >= Number(profile?.freeDeliveryMinAmount ?? 200) ||
      Number(partialTargetOrder.deliveryFee) === 0;
    const newDeliveryFee = keepFree ? 0 : Number(partialTargetOrder.deliveryFee || 0);
    const newHandlingFee = keepFree ? 0 : Number(partialTargetOrder.handlingFee || 0);
    const newGrandTotal = newSubtotal + newDeliveryFee + newHandlingFee;

    onUpdateOrder(partialTargetOrder.orderId || partialTargetOrder.id, {
      status: partialTargetOrder.status === "new" ? "packing" : partialTargetOrder.status,
      isPartial: unavailable.length > 0,
      unavailableItems: unavailable,
      originalGrandTotal:
        partialTargetOrder.originalGrandTotal ?? partialTargetOrder.grandTotal,
      subtotal: newSubtotal,
      deliveryFee: newDeliveryFee,
      handlingFee: newHandlingFee,
      grandTotal: newGrandTotal,
    });
    setPartialTargetOrder(null);
  };

  const buildPartialWhatsAppUrl = (order) => {
    const cleanPhone = String(order.customerPhone || "").replace(/[^0-9]/g, "");
    const intl = cleanPhone
      ? cleanPhone.startsWith("91")
        ? cleanPhone
        : `91${cleanPhone}`
      : "";
    const unavailable = order.unavailableItems || [];
    const unavailableKeys = new Set(unavailable.map((u) => u.id || u.name));
    const available = (order.items || []).filter((i) => !unavailableKeys.has(i.id || i.name));

    const msg = [
      `⚠️ *Update on Order #${order.orderId || order.id}*`,
      `Hi ${order.customerName || ""}, these items are currently *Out of Stock*:`,
      ...unavailable.map((i) => `❌ ${i.name} × ${i.qty} (${formatINR(i.sellingPrice * i.qty)})`),
      ``,
      `✅ *Available Items (${available.length}):*`,
      ...available.map((i) => `• ${i.name} × ${i.qty} = ${formatINR(i.sellingPrice * i.qty)}`),
      ``,
      `*Updated Total: ${formatINR(order.grandTotal)}* (was ${formatINR(order.originalGrandTotal || order.grandTotal)})`,
      `Should we deliver the available items or cancel the full order? Reply *YES* to deliver.`,
    ].join("\n");

    return intl
      ? `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const handleConfirmCancel = (e) => {
    e.preventDefault();
    if (!cancelTargetOrder || !cancelReason) return;
    onUpdateOrder(cancelTargetOrder.orderId || cancelTargetOrder.id, {
      status: "cancelled",
      cancelledAt: new Date().toISOString(),
      cancelledBy: cancelSide,
      cancelReason,
      cancelNote: cancelNote.trim(),
    });
    setCancelTargetOrder(null);
    setCancelNote("");
  };

  const handleTogglePayment = (order) => {
    const next = order.paymentStatus === "collected" ? "pending" : "collected";
    onUpdateOrder(order.orderId || order.id, {
      paymentStatus: next,
      paymentCollectedAt: next === "collected" ? new Date().toISOString() : null,
    });
  };

  const unsyncedDeliveredCount = useMemo(
    () =>
      enrichedOrders.filter(
        (o) =>
          o.status === "delivered" &&
          (!o.syncedToSales || !o.syncedToCrm || !o.syncedToInventory)
      ).length,
    [enrichedOrders]
  );

  const serviceRadius = Number(profile?.freeDeliveryRadiusMeters || 500);
  const committedTarget = Number(profile?.deliveryTimeMinutes || 15);

  return (
    <div className="w-full max-w-6xl min-w-0 space-y-5 pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Truck className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Delivery Dashboard</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Committed SLA: <strong>{committedTarget} min</strong> • Service Radius:{" "}
            <strong>{serviceRadius}m</strong> • Track on-time vs delayed orders live.
          </p>
        </div>

        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="self-start sm:self-auto px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            <span>Edit Time / Fees / Pin</span>
          </button>
        )}
      </div>

      {cloudSyncError && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <div className="min-w-0">
            <strong>Live cloud sync waiting on Firestore rules:</strong> Showing orders saved locally on this device. Publish the updated <code>firestore.rules</code> in Firebase Console to receive orders from customer phones in real time.
          </div>
        </div>
      )}

      {/* 1-Click Sync Banner for Existing Delivered Orders not yet in Sales/CRM/Inventory */}
      {unsyncedDeliveredCount > 0 && onSyncDeliveredOrders && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="min-w-0">
            <div className="font-bold text-emerald-950">
              {unsyncedDeliveredCount} delivered order{unsyncedDeliveredCount === 1 ? "" : "s"} not yet synced to Sales, CRM &amp; Stock
            </div>
            <div className="text-[11px] text-emerald-800">
              Sync now to update Revenue, Demand (ADS), Hero VIP ratings, and FEFO stock counts.
            </div>
          </div>
          <button
            type="button"
            onClick={onSyncDeliveredOrders}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shrink-0 cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync {unsyncedDeliveredCount} Orders Now</span>
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        {[
          { label: "Total Orders", value: metrics.total, color: "text-slate-900", icon: Package },
          { label: "Active Now", value: metrics.activeCount, color: "text-blue-700", icon: Truck },
          { label: "On-Time Rate", value: `${metrics.onTimeRate}%`, color: "text-emerald-700", icon: CheckCircle2 },
          { label: "Delayed", value: metrics.delayedCount, color: metrics.delayedCount > 0 ? "text-rose-600" : "text-slate-700", icon: AlertTriangle },
          { label: "Avg Time", value: `${metrics.avgDeliveryMin}m`, color: "text-indigo-700", icon: Clock },
          { label: "Collected", value: formatINR(metrics.collectedTotal), color: "text-emerald-700", icon: IndianRupee },
        ].map(({ label, value, color, icon: Icon }) => (
          <div
            key={label}
            className="bg-white rounded-2xl border border-slate-200/90 p-3 shadow-2xs min-w-0"
          >
            <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-slate-500">
              <span className="truncate">{label}</span>
              <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
            <div className={`text-base sm:text-lg font-black mt-1 truncate ${color}`}>
              {value}
            </div>
          </div>
        ))}
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
              filter === f.id
                ? "bg-slate-900 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
            }`}
          >
            {f.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setNowMs(Date.now())}
          className="ml-auto px-2.5 py-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          title="Refresh SLA timers"
        >
          <RefreshCw className="w-3 h-3" />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center space-y-2">
          <Truck className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-700">No orders in this view</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            When customers place orders through your storefront link, they appear here automatically with Order ID, SLA timer, distance pin, and payment tracking.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const statusInfo = STATUS_BADGE[order.status] || STATUS_BADGE.new;
            const slaCls = SLA_BADGE[order.sla.state] || SLA_BADGE.on_track;
            const orderTime = (order.orderedAt || order.createdAt)
              ? new Date(order.orderedAt || order.createdAt).toLocaleString("en-IN", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";
            const isPaid = order.paymentStatus === "collected";
            const cleanPhone = String(order.customerPhone || "").replace(/[^0-9]/g, "");
            const waPhone = cleanPhone
              ? cleanPhone.startsWith("91")
                ? cleanPhone
                : `91${cleanPhone}`
              : "";
            const mapsUrl =
              order.customerLat && order.customerLng
                ? buildGoogleMapsDirectionsUrl(order.customerLat, order.customerLng)
                : "";
            const outsideZone =
              order.distanceMeters !== null &&
              order.distanceMeters !== undefined &&
              Number(order.distanceMeters) > serviceRadius;

            return (
              <div
                key={order.id || order.orderId}
                className={`bg-white rounded-2xl border p-4 shadow-2xs space-y-3 min-w-0 ${
                  order.sla.state === "delayed"
                    ? "border-rose-300 ring-1 ring-rose-100"
                    : "border-slate-200/90"
                }`}
              >
                {/* Top Row: Order ID, Badges, Total */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <span className="text-sm font-black text-slate-900">
                        #{order.orderId || order.id}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          order.channel === "pos"
                            ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                            : "bg-teal-50 text-teal-700 border-teal-200"
                        }`}
                      >
                        {order.channel === "pos" ? "IN-STORE POS" : "ONLINE"}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusInfo.cls}`}
                      >
                        {statusInfo.label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1 ${slaCls}`}
                      >
                        <Clock className="w-3 h-3" />
                        <span>{order.sla.label}</span>
                      </span>
                      {order.status === "delivered" &&
                        order.syncedToSales &&
                        order.syncedToCrm && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Synced to Sales &amp; CRM ✓
                          </span>
                        )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Ordered: {orderTime} • Target: {order.committedMinutes || committedTarget}m
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                    <div
                      className={`text-base font-black ${
                        order.status === "cancelled"
                          ? "text-slate-400 line-through"
                          : "text-emerald-700"
                      }`}
                    >
                      {order.isPartial && order.originalGrandTotal > order.grandTotal && (
                        <span className="text-xs font-semibold text-slate-400 line-through mr-1.5">
                          {formatINR(order.originalGrandTotal)}
                        </span>
                      )}
                      {formatINR(order.grandTotal)}
                    </div>
                    {order.status === "cancelled" ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                        {isPaid ? "Refund Needed" : "No Payment Due"}
                      </span>
                    ) : order.paymentStatus === "khata" ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        Khata • Due on Ledger
                      </span>
                    ) : (
                      (() => {
                        const cleanMode = String(order.paymentMode || order.paymentPref || "COD")
                          .replace(/\s*\(Paid at Counter\)\s*/i, "")
                          .trim();
                        if (isPaid) {
                          return (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              {order.isPrepaid || order.channel === "pos"
                                ? `Prepaid • ${cleanMode} ✓`
                                : `Paid • ${cleanMode} ✓`}
                            </span>
                          );
                        }
                        return (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            {cleanMode.toLowerCase().includes("delivery") || cleanMode.toLowerCase().includes("cod")
                              ? cleanMode
                              : `Pay on Delivery (${cleanMode})`}
                          </span>
                        );
                      })()
                    )}
                  </div>
                </div>

                {/* Customer Details + Distance Pin */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="font-bold text-slate-900">
                      {order.customerName || "Customer"}{" "}
                      {order.customerVerified && (
                        <span className="text-[10px] font-semibold text-emerald-700">
                          • Verified ({order.customerProvider || "Account"})
                        </span>
                      )}
                    </div>
                    {order.customerAddress && (
                      <div className="text-slate-600 flex items-start gap-1 break-words">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{order.customerAddress}</span>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {cleanPhone && (
                        <a
                          href={`tel:${cleanPhone}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-[11px]"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{order.customerPhone}</span>
                        </a>
                      )}
                      {waPhone && (
                        <a
                          href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                            `Hi ${order.customerName || ""}, update on your order #${order.orderId} from ${profile?.storeName || "our store"}:`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-[11px]"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      {order.distanceMeters !== null && order.distanceMeters !== undefined && (
                        <span
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                            outsideZone
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                          }`}
                        >
                          {formatDistance(order.distanceMeters)} from store
                          {outsideZone ? " (Outside Zone)" : ""}
                        </span>
                      )}
                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px]"
                        >
                          <Navigation className="w-3 h-3" />
                          <span>Directions</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Items Summary */}
                  <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-2.5 space-y-1 text-[11px]">
                    {order.isPartial && (order.unavailableItems || []).length > 0 && (
                      <div className="mb-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold inline-block">
                        Partial Order • {order.unavailableItems.length} item(s) OOS
                      </div>
                    )}
                    {(order.items || []).map((item, idx) => {
                      const isOos = (order.unavailableItems || []).some(
                        (u) => (u.id || u.name) === (item.id || item.name)
                      );
                      const qty = Number(item.qty ?? item.quantity ?? 1);
                      const unitPrice = Number(item.sellingPrice ?? item.price ?? 0);
                      const lineTotal = Number(item.lineTotal ?? unitPrice * qty);
                      return (
                        <div
                          key={idx}
                          className={`flex items-center justify-between gap-2 ${
                            isOos ? "line-through text-rose-500" : "text-slate-700"
                          }`}
                        >
                          <span className="truncate">
                            {item.name} × {qty}
                            {unitPrice > 0 && (
                              <span className="text-slate-400 font-normal ml-1">
                                (@ {formatINR(unitPrice)})
                              </span>
                            )}
                            {isOos ? " (OOS)" : ""}
                          </span>
                          <span className={`font-semibold shrink-0 ${isOos ? "text-rose-500" : "text-slate-900"}`}>
                            {formatINR(lineTotal)}
                          </span>
                        </div>
                      );
                    })}
                    <div className="pt-1 mt-1 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
                      <span>
                        Subtotal {formatINR(order.subtotal || order.grandTotal)} • Delivery{" "}
                        {order.deliveryFee > 0 ? formatINR(order.deliveryFee) : "FREE"} • Handling{" "}
                        {order.handlingFee > 0 ? formatINR(order.handlingFee) : "₹0"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Cancellation Reason Banner */}
                {order.status === "cancelled" && (order.cancelReason || order.cancelNote) && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-start gap-2">
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="font-bold">
                        Cancelled ({order.cancelledBy === "customer" ? "Customer Side" : "Shop Side"}):
                      </span>{" "}
                      <span>{order.cancelReason}</span>
                      {order.cancelNote && (
                        <div className="text-rose-700 mt-0.5">Note: {order.cancelNote}</div>
                      )}
                    </div>
                  </div>
                )}

                {/* Action Bar */}
                {order.status !== "cancelled" && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    {order.status === "new" && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order, "packing")}
                        className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Start Packing
                      </button>
                    )}
                    {(order.status === "new" || order.status === "packing") && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order, "out_for_delivery")}
                        className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Out for Delivery
                      </button>
                    )}
                    {order.status !== "delivered" && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order, "delivered")}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Mark Delivered
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleTogglePayment(order)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        isPaid
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : "bg-white border-slate-300 text-slate-800 hover:bg-slate-50"
                      }`}
                    >
                      {isPaid ? "Payment Collected ✓" : "Mark Payment Collected"}
                    </button>

                    {order.status !== "delivered" && (
                      <button
                        type="button"
                        onClick={() => handleOpenPartialModal(order)}
                        className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold cursor-pointer"
                      >
                        {order.isPartial ? "Edit OOS Items" : "Mark OOS / Partial"}
                      </button>
                    )}

                    {order.isPartial && order.status !== "delivered" && (
                      <a
                        href={buildPartialWhatsAppUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Ask Customer</span>
                      </a>
                    )}

                    {order.status !== "delivered" && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order, "cancelled")}
                        className="ml-auto px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Partial Order / Mark OOS Items Modal */}
      {partialTargetOrder && (() => {
        const allItems = partialTargetOrder.items || [];
        const available = allItems.filter((i) => !oosIds[i.id || i.name]);
        const unavailable = allItems.filter((i) => oosIds[i.id || i.name]);
        const newSubtotal = available.reduce(
          (sum, i) => sum + (Number(i.sellingPrice) || 0) * (Number(i.qty) || 0),
          0
        );
        const origTotal = Number(
          partialTargetOrder.originalGrandTotal ?? partialTargetOrder.grandTotal
        );

        return (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
            <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
              <div className="p-4 sm:p-5 bg-amber-600 text-white flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-base font-bold truncate">
                    Partial Order • #{partialTargetOrder.orderId || partialTargetOrder.id}
                  </h3>
                  <p className="text-[11px] text-amber-100">
                    Tap any out-of-stock item to remove it &amp; recalculate the bill.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPartialTargetOrder(null)}
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-3 overflow-y-auto text-xs">
                <div className="space-y-1.5">
                  {allItems.map((item) => {
                    const key = item.id || item.name;
                    const markedOos = Boolean(oosIds[key]);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setOosIds((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className={`w-full px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          markedOos
                            ? "bg-rose-50 border-rose-300 text-rose-800"
                            : "bg-emerald-50/60 border-emerald-200 text-slate-900"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className={`font-semibold truncate ${markedOos ? "line-through" : ""}`}>
                            {item.name} × {item.qty}
                          </div>
                          <div className="text-[10px] font-bold mt-0.5">
                            {markedOos ? "Marked OUT OF STOCK" : "In Stock — Will Deliver"}
                          </div>
                        </div>
                        <span className="font-bold shrink-0">
                          {formatINR(item.sellingPrice * item.qty)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Recalculated Bill */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex justify-between text-slate-500">
                    <span>Original Order Total</span>
                    <span className="line-through">{formatINR(origTotal)}</span>
                  </div>
                  <div className="flex justify-between text-rose-600 font-semibold">
                    <span>Removed ({unavailable.length} OOS item{unavailable.length === 1 ? "" : "s"})</span>
                    <span>
                      -{" "}
                      {formatINR(
                        unavailable.reduce((s, i) => s + i.sellingPrice * i.qty, 0)
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between font-black text-sm pt-1 border-t border-slate-200 text-emerald-700">
                    <span>Updated Bill ({available.length} available)</span>
                    <span>{formatINR(newSubtotal)}</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const target = partialTargetOrder;
                      setPartialTargetOrder(null);
                      setCancelTargetOrder(target);
                      setCancelSide("shop");
                      setCancelReason("Item out of stock");
                      setCancelNote("");
                    }}
                    className="sm:flex-1 min-h-[42px] px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold cursor-pointer"
                  >
                    Cancel Full Order
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmPartialOrder}
                    className="sm:flex-1 min-h-[42px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs cursor-pointer"
                  >
                    {available.length === 0
                      ? "Cancel Full Order"
                      : `Deliver ${available.length} Items`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Cancel Order Reason Modal */}
      {cancelTargetOrder && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
          <form
            onSubmit={handleConfirmCancel}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="p-4 sm:p-5 bg-rose-600 text-white flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-base font-bold truncate">
                  Cancel Order #{cancelTargetOrder.orderId || cancelTargetOrder.id}
                </h3>
                <p className="text-[11px] text-rose-100">
                  Select a reason — shown to both shop and customer records.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelTargetOrder(null)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Close cancel modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto text-xs">
              {/* Toggle Shop Side / Customer Side */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
                {[
                  { id: "shop", label: "Shop Side" },
                  { id: "customer", label: "Customer Side" },
                ].map((side) => (
                  <button
                    key={side.id}
                    type="button"
                    onClick={() => {
                      setCancelSide(side.id);
                      setCancelReason(CANCEL_REASONS[side.id][0]);
                    }}
                    className={`py-2 rounded-lg font-bold transition-all cursor-pointer ${
                      cancelSide === side.id
                        ? "bg-white text-rose-700 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {side.label}
                  </button>
                ))}
              </div>

              {/* Reason Pills */}
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-700">Select Reason *</label>
                <div className="space-y-1.5">
                  {CANCEL_REASONS[cancelSide].map((reason) => {
                    const active = cancelReason === reason;
                    return (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setCancelReason(reason)}
                        className={`w-full text-left px-3 py-2.5 rounded-xl border font-semibold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          active
                            ? "border-rose-500 bg-rose-50 text-rose-900"
                            : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span>{reason}</span>
                        <span
                          className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                            active ? "border-rose-600 bg-rose-600" : "border-slate-300"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Extra Note (Optional)
                </label>
                <input
                  type="text"
                  value={cancelNote}
                  onChange={(e) => setCancelNote(e.target.value)}
                  placeholder="e.g., Amul milk will restock tomorrow morning"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCancelTargetOrder(null)}
                  className="flex-1 min-h-[42px] rounded-xl border border-slate-300 bg-white text-slate-700 font-bold cursor-pointer"
                >
                  Keep Order
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-xs cursor-pointer"
                >
                  Confirm Cancel
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
