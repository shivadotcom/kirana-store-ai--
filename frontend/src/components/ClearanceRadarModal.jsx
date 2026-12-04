import React, { useState } from "react";
import {
  X,
  Zap,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Share2,
  Tag,
  Truck,
  IndianRupee,
  Calendar,
  MessageSquare,
  Copy,
  Check,
} from "lucide-react";
import { formatINR } from "../utils/calculator";

export default function ClearanceRadarModal({
  isOpen,
  onClose,
  clearanceItems,
  profile,
  onOpenLogSale,
  onApplyClearanceDiscount,
}) {
  const [copiedBroadcast, setCopiedBroadcast] = useState(false);
  const [copiedReturnSlip, setCopiedReturnSlip] = useState(false);
  const [activeTab, setActiveTab] = useState("items"); // 'items' | 'broadcast' | 'return_slip'

  if (!isOpen) return null;

  // Filter items needing clearance (fast expirable or expiring in <= 4 days)
  const sortedItems = [...clearanceItems].sort((a, b) => {
    return (a.expiryInfo?.daysLeft ?? 99) - (b.expiryInfo?.daysLeft ?? 99);
  });

  const totalAtRiskUnits = sortedItems.reduce((acc, i) => acc + (i.clearanceDeficit || 0), 0);
  const totalAtRiskValue = sortedItems.reduce((acc, i) => acc + (i.clearanceRiskValue || 0), 0);

  // Generate WhatsApp customer clearance broadcast message
  const broadcastText = `⚡ *SPECIAL FRESH CLEARANCE - ${profile.storeName}*\n` +
    `📍 ${profile.address || "Main Market"}\n` +
    `📅 Valid for Today Evening Only!\n` +
    `------------------------------------\n` +
    `Grab fresh daily items before closing:\n\n` +
    sortedItems.slice(0, 5).map((item) => {
      const disc = item.clearanceDiscountPrice || Math.round(item.sellingPrice * 0.88);
      return `🥛 *${item.productName.split("(")[0].trim()}*\n   Offer Price: ~${formatINR(item.sellingPrice)}~ 👉 *${formatINR(disc)}* only! (Stock: ${item.currentStock} ${item.unit})\n`;
    }).join("\n") +
    `------------------------------------\n` +
    `📞 Call or WhatsApp ${profile.phone} to reserve your items!\n` +
    `First come, first served. Thank you! 🙏`;

  // Generate distributor return slip
  const returnSlipText = `📋 *UNSOLD POUCH / EXPIRY RETURN NOTE*\n` +
    `🏪 *Store:* ${profile.storeName}\n` +
    `👤 *Shopkeeper:* ${profile.ownerName} (${profile.phone})\n` +
    `📅 *Date:* ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}\n` +
    `------------------------------------\n` +
    `To Distributor / Delivery Vehicle Driver:\n` +
    `Please credit / replace the following unsold sealed pouches:\n\n` +
    sortedItems.map((item, idx) => {
      return `${idx + 1}. *${item.productName}*\n   Unsold Units: ${item.currentStock} ${item.unit} | Expiry: ${item.expiryInfo?.formattedDate || item.expiryDate}\n   Distributor: ${item.supplierName || "Dairy Depot"}\n`;
    }).join("\n") +
    `------------------------------------\n` +
    `Signature of Shopkeeper: _____________\n` +
    `Driver Confirmation Signature: _____________`;

  const handleCopyBroadcast = () => {
    navigator.clipboard.writeText(broadcastText);
    setCopiedBroadcast(true);
    setTimeout(() => setCopiedBroadcast(false), 2500);
  };

  const handleOpenBroadcastWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(broadcastText)}`;
    window.open(url, "_blank");
  };

  const handleCopyReturnSlip = () => {
    navigator.clipboard.writeText(returnSlipText);
    setCopiedReturnSlip(true);
    setTimeout(() => setCopiedReturnSlip(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full p-5 sm:p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
              <Zap className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Fast-Expirable Clearance Radar (त्वरित निकासी)
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 uppercase">
                  Milk • Bread • Chaas • Curd
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Action center to clear ultra-perishable products before expiration date
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-200">
            <div className="text-[11px] text-amber-800 font-medium">Fast-Expirable Stock</div>
            <div className="text-lg font-bold text-amber-900 mt-0.5">
              {sortedItems.length} Products
            </div>
            <div className="text-[10px] text-amber-700">Short shelf-life items tracked</div>
          </div>

          <div className="bg-rose-50/70 p-3 rounded-xl border border-rose-200">
            <div className="text-[11px] text-rose-800 font-medium">Units at Spoilage Risk</div>
            <div className="text-lg font-bold text-rose-900 mt-0.5">
              {totalAtRiskUnits} Units
            </div>
            <div className="text-[10px] text-rose-700">Will exceed sales before expiry</div>
          </div>

          <div className="bg-purple-50/70 p-3 rounded-xl border border-purple-200">
            <div className="text-[11px] text-purple-800 font-medium">Capital at Risk</div>
            <div className="text-lg font-bold text-purple-900 mt-0.5">
              {formatINR(totalAtRiskValue)}
            </div>
            <div className="text-[10px] text-purple-700">Loss if not cleared in time</div>
          </div>
        </div>

        {/* Sub-Tabs: Items Radar vs WhatsApp Broadcast vs Distributor Return */}
        <div className="flex items-center gap-2 border-b border-slate-200 text-xs">
          <button
            onClick={() => setActiveTab("items")}
            className={`pb-2.5 font-bold transition-all border-b-2 ${
              activeTab === "items"
                ? "border-amber-600 text-amber-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Perishable Stock Clearance ({sortedItems.length})
          </button>
          <button
            onClick={() => setActiveTab("broadcast")}
            className={`pb-2.5 font-bold transition-all border-b-2 flex items-center gap-1 ${
              activeTab === "broadcast"
                ? "border-amber-600 text-amber-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Customer WhatsApp Clearance Broadcast</span>
          </button>
          <button
            onClick={() => setActiveTab("return_slip")}
            className={`pb-2.5 font-bold transition-all border-b-2 flex items-center gap-1 ${
              activeTab === "return_slip"
                ? "border-amber-600 text-amber-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Distributor Return Note</span>
          </button>
        </div>

        {/* TAB 1: ITEMS CLEARANCE RADAR */}
        {activeTab === "items" && (
          <div className="space-y-3">
            {sortedItems.length === 0 ? (
              <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-800">All perishable stock is safe!</p>
                <p className="text-xs text-slate-500 mt-0.5">No fast-expiring items at spoilage risk.</p>
              </div>
            ) : (
              sortedItems.map((item) => {
                const daysLeft = item.expiryInfo?.daysLeft ?? 99;
                const isCritical = daysLeft <= 2;
                const discPrice = item.clearanceDiscountPrice || Math.round(item.sellingPrice * 0.88);

                return (
                  <div
                    key={item.productId}
                    className={`p-4 rounded-xl border transition-all ${
                      isCritical
                        ? "bg-rose-50/40 border-rose-300"
                        : "bg-white border-slate-200/80 shadow-2xs"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">
                            {item.productName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${item.expiryInfo?.colorClass}`}
                          >
                            {item.expiryInfo?.badge || "Expires Soon"}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1">
                          <span>Shelf Stock: <b className="text-slate-900">{item.currentStock} {item.unit}</b></span>
                          <span>Daily Sales: <b className="text-slate-900">{item.ads} {item.unit}/day</b></span>
                          <span>
                            Clearance At Risk:{" "}
                            <b className={item.clearanceDeficit > 0 ? "text-rose-600 font-bold" : "text-emerald-700"}>
                              {item.clearanceDeficit > 0 ? `${item.clearanceDeficit} units` : "0 (Will sell)"}
                            </b>
                          </span>
                        </div>

                        {item.clearanceDeficit > 0 && (
                          <div className="mt-1.5 text-[11px] text-rose-700 font-medium flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              At ~{item.ads}/day, {item.clearanceDeficit} {item.unit.toLowerCase()} will remain unsold by {item.expiryInfo?.formattedDate}!
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            onApplyClearanceDiscount(item.productId, discPrice);
                          }}
                          title={`Reduce selling price to ${formatINR(discPrice)} for quick sale`}
                          className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs flex items-center gap-1 transition-colors"
                        >
                          <Tag className="w-3 h-3 text-amber-700" />
                          <span>Clearance Rate: {formatINR(discPrice)}</span>
                        </button>

                        <button
                          onClick={() => {
                            onOpenLogSale(item.productId);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors"
                        >
                          Log Sale
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: WHATSAPP CUSTOMER CLEARANCE BROADCAST */}
        {activeTab === "broadcast" && (
          <div className="space-y-3">
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900">
              <b>Kirana Pro-Tip:</b> Send this broadcast to your neighbourhood WhatsApp group or regular customers in the evening (5:00 PM - 7:00 PM) to clear bread and milk before day end.
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-800 whitespace-pre-wrap max-h-56 overflow-y-auto">
              {broadcastText}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={handleCopyBroadcast}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5"
              >
                {copiedBroadcast ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedBroadcast ? "Copied!" : "Copy Broadcast Text"}</span>
              </button>

              <button
                onClick={handleOpenBroadcastWhatsApp}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
              >
                <Share2 className="w-4 h-4" />
                <span>Send via WhatsApp</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: DISTRIBUTOR RETURN SLIP */}
        {activeTab === "return_slip" && (
          <div className="space-y-3">
            <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-xs text-blue-900">
              <b>Distributor Replacement Protocol:</b> Amul, Britannia and local dairies credit unsold pouches when handed over with crate delivery before 12:00 PM on expiry day.
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-800 whitespace-pre-wrap max-h-56 overflow-y-auto">
              {returnSlipText}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={handleCopyReturnSlip}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5"
              >
                {copiedReturnSlip ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedReturnSlip ? "Copied Return Note!" : "Copy Return Note"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Close Button */}
        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors"
          >
            Close Radar
          </button>
        </div>
      </div>
    </div>
  );
}
