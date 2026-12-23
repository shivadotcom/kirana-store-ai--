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

  // Strictly separate sellable near-expiry items vs already-expired items
  // Expired items must NEVER appear in Clearance Rate, Log Sale, or WhatsApp Promo.
  const sortedAll = [...clearanceItems].sort((a, b) => {
    return (a.expiryInfo?.daysLeft ?? 99) - (b.expiryInfo?.daysLeft ?? 99);
  });
  const sellableItems = sortedAll.filter((i) => !i.expiryInfo?.isExpired);
  const expiredItems = sortedAll.filter((i) => Boolean(i.expiryInfo?.isExpired));

  const totalAtRiskValue = sortedAll.reduce((acc, i) => acc + (i.clearanceRiskValue || 0), 0);

  // Generate WhatsApp customer clearance broadcast message (SELLABLE near-expiry items ONLY)
  const broadcastText = sellableItems.length === 0
    ? ""
    : `⚡ *FRESH CLEARANCE - ${profile.storeName}*\n` +
      `📍 ${profile.address || "Main Market"}\n` +
      `📅 Valid today only!\n` +
      `------------------------------------\n` +
      sellableItems.slice(0, 5).map((item) => {
        const disc = item.clearanceDiscountPrice || Math.round(item.sellingPrice * 0.88);
        return `• *${item.productName.split("(")[0].trim()}*\n   ~${formatINR(item.sellingPrice)}~ → *${formatINR(disc)}* (${item.currentStock} ${item.unit})\n`;
      }).join("\n") +
      `------------------------------------\n` +
      `📞 Call / WhatsApp ${profile.phone || ""} to reserve!`;

  // Generate distributor return slip (expired items first, then near-expiry)
  const returnCandidates = expiredItems.length > 0 ? expiredItems : sortedAll;
  const returnSlipText = `📋 *SUPPLIER RETURN NOTE (RTV)*\n` +
    `🏪 *Store:* ${profile.storeName}\n` +
    `👤 *Contact:* ${profile.ownerName || ""} (${profile.phone || ""})\n` +
    `📅 *Date:* ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}\n` +
    `------------------------------------\n` +
    returnCandidates.map((item, idx) => {
      return `${idx + 1}. *${item.productName}*\n   Qty: ${item.currentStock} ${item.unit} | Exp: ${item.expiryInfo?.formattedDate || item.expiryDate}\n`;
    }).join("\n") +
    `------------------------------------\n` +
    `Store Sign: __________  Driver Sign: __________`;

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
              <h3 className="text-base font-bold text-slate-900">Clearance &amp; Returns</h3>
              <p className="text-xs text-slate-500">
                Clear near-expiry stock • Return expired lots
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Compact Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-amber-50/70 px-3 py-2 rounded-xl border border-amber-200">
            <div className="text-[10px] text-amber-800 font-semibold uppercase">Clear Soon</div>
            <div className="text-base font-black text-amber-900">{sellableItems.length}</div>
          </div>
          <div className="bg-rose-50/70 px-3 py-2 rounded-xl border border-rose-200">
            <div className="text-[10px] text-rose-800 font-semibold uppercase">Expired (RTV)</div>
            <div className="text-base font-black text-rose-700">{expiredItems.length}</div>
          </div>
          <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
            <div className="text-[10px] text-slate-600 font-semibold uppercase">Value at Risk</div>
            <div className="text-base font-black text-slate-900">{formatINR(totalAtRiskValue)}</div>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-4 border-b border-slate-200 text-xs overflow-x-auto">
          <button
            onClick={() => setActiveTab("items")}
            className={`pb-2.5 font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === "items"
                ? "border-amber-600 text-amber-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Clear Soon ({sellableItems.length})
          </button>
          <button
            onClick={() => setActiveTab("broadcast")}
            className={`pb-2.5 font-bold transition-all border-b-2 flex items-center gap-1 whitespace-nowrap cursor-pointer ${
              activeTab === "broadcast"
                ? "border-amber-600 text-amber-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>WhatsApp Promo</span>
          </button>
          <button
            onClick={() => setActiveTab("return_slip")}
            className={`pb-2.5 font-bold transition-all border-b-2 flex items-center gap-1 whitespace-nowrap cursor-pointer ${
              activeTab === "return_slip"
                ? "border-rose-600 text-rose-800"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Supplier Return ({expiredItems.length})</span>
          </button>
        </div>

        {/* TAB 1: NEAR-EXPIRY CLEARANCE (NEVER EXPIRED ITEMS) */}
        {activeTab === "items" && (
          <div className="space-y-3">
            {sellableItems.length === 0 ? (
              <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                <p className="text-sm font-bold text-slate-800">
                  {expiredItems.length > 0
                    ? "No near-expiry items to discount"
                    : "All stock is fresh!"}
                </p>
                {expiredItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("return_slip")}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                  >
                    View {expiredItems.length} Expired for Supplier Return →
                  </button>
                )}
              </div>
            ) : (
              sellableItems.map((item) => {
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

        {/* TAB 2: WHATSAPP PROMO (SELLABLE NEAR-EXPIRY ONLY) */}
        {activeTab === "broadcast" && (
          <div className="space-y-3">
            {sellableItems.length === 0 ? (
              <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
                No near-expiry sellable items for customer promo. Expired items are under <b>Supplier Return</b>.
              </div>
            ) : (
              <>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-800 whitespace-pre-wrap max-h-56 overflow-y-auto">
                  {broadcastText}
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    onClick={handleCopyBroadcast}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedBroadcast ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedBroadcast ? "Copied!" : "Copy Text"}</span>
                  </button>
                  <button
                    onClick={handleOpenBroadcastWhatsApp}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Send WhatsApp</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: SUPPLIER RETURN NOTE (RTV) */}
        {activeTab === "return_slip" && (
          <div className="space-y-3">
            {returnCandidates.length === 0 ? (
              <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
                No expired or at-risk items to return right now.
              </div>
            ) : (
              <>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-800 whitespace-pre-wrap max-h-56 overflow-y-auto">
                  {returnSlipText}
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    onClick={handleCopyReturnSlip}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedReturnSlip ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedReturnSlip ? "Copied!" : "Copy Return Note"}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Close Button */}
        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
