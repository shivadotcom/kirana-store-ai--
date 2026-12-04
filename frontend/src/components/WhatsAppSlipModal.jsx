import React, { useState, useMemo } from "react";
import { X, MessageSquare, Copy, Check, ExternalLink, Phone, Store } from "lucide-react";
import { formatINR } from "../utils/calculator";

export default function WhatsAppSlipModal({
  isOpen,
  onClose,
  items,
  customQuantities,
  profile,
}) {
  const [selectedSupplier, setSelectedSupplier] = useState("all");
  const [copied, setCopied] = useState(false);

  // Extract suppliers
  const suppliers = useMemo(() => {
    const list = Array.from(new Set(items.map((i) => i.supplierName).filter(Boolean)));
    return ["all", ...list];
  }, [items]);

  // Filter items by supplier
  const targetItems = useMemo(() => {
    if (selectedSupplier === "all") return items;
    return items.filter((i) => i.supplierName === selectedSupplier);
  }, [items, selectedSupplier]);

  // Selected supplier contact phone
  const supplierPhone = useMemo(() => {
    if (selectedSupplier === "all") return "";
    const found = items.find((i) => i.supplierName === selectedSupplier);
    return found ? (found.supplierPhone || "").replace(/[^0-9]/g, "") : "";
  }, [items, selectedSupplier]);

  // Generate slip text
  const slipText = useMemo(() => {
    const today = new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    let text = `🛒 *PURCHASE ORDER / सामान की मांग*\n`;
    text += `🏪 *${profile.storeName}*\n`;
    text += `👤 *Shopkeeper:* ${profile.ownerName} (${profile.phone})\n`;
    text += `📅 *Date:* ${today}\n`;
    if (profile.address) {
      text += `📍 *Delivery Address:* ${profile.address}\n`;
    }
    text += `------------------------------------\n`;

    if (selectedSupplier !== "all") {
      text += `📦 *Distributor:* ${selectedSupplier}\n`;
    }
    text += `*Please dispatch the following items:*\n\n`;

    let totalCost = 0;
    targetItems.forEach((item, idx) => {
      const qty = customQuantities[item.productId] || item.recommendedOrderQty || 10;
      const cost = qty * item.purchasePrice;
      totalCost += cost;
      text += `${idx + 1}. *${item.productName}* - ${qty} ${item.unit} (Est: ${formatINR(cost)})\n`;
    });

    text += `\n------------------------------------\n`;
    text += `💰 *Total Estimated Value:* ${formatINR(totalCost)}\n`;
    text += `⏰ *Kindly confirm dispatch & delivery time.*\n`;
    text += `Thank you! / धन्यवाद! 🙏`;

    return text;
  }, [targetItems, selectedSupplier, profile, customQuantities]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(slipText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleOpenWhatsApp = () => {
    const encoded = encodeURIComponent(slipText);
    const targetUrl = supplierPhone
      ? `https://wa.me/91${supplierPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(targetUrl, "_blank");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-5 sm:p-6 space-y-4 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <MessageSquare className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">WhatsApp Restock Slip</h3>
              <p className="text-xs text-slate-500">
                Ready-to-send purchase order for your distributors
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

        {/* Supplier Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Filter by Distributor / Agency
          </label>
          <select
            value={selectedSupplier}
            onChange={(e) => setSelectedSupplier(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 text-slate-800 font-medium"
          >
            <option value="all">All Restock Items ({items.length} Products)</option>
            {suppliers
              .filter((s) => s !== "all")
              .map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
          </select>
        </div>

        {/* Slip Preview Box */}
        <div className="relative">
          <div className="font-mono text-[11px] leading-relaxed text-slate-800 bg-slate-50 p-4 rounded-xl border border-slate-200 whitespace-pre-wrap max-h-64 overflow-y-auto">
            {slipText}
          </div>
        </div>

        {/* Actions */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-2">
          <button
            onClick={handleCopy}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? "Copied to Clipboard!" : "Copy Text"}</span>
          </button>

          <button
            onClick={handleOpenWhatsApp}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Send on WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
}
