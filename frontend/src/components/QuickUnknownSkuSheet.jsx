import React, { useState, useEffect, useRef } from "react";
import { X, Sparkles, Barcode, Plus } from "lucide-react";
import { suggestUnknownSkuMeta } from "../utils/inboundEngine";

const CATEGORIES = [
  "Staples & Grains",
  "Dairy & Cold",
  "Bakery & Bread",
  "Snacks & Biscuits",
  "Staples & Spices",
  "Oils & Ghee",
  "Instant Food",
  "Personal Care",
  "Cleaning & Household",
  "Beverages",
  "Sweets & Chocolates",
  "Other",
];

export default function QuickUnknownSkuSheet({
  isOpen,
  barcode,
  onClose,
  onAddToQueue,
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Other");
  const [quantity, setQuantity] = useState(1);
  const [purchasePrice, setPurchasePrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [enrichLater, setEnrichLater] = useState(true);
  const [suggestion, setSuggestion] = useState({ category: "Other", isFastExpirable: false, matches: [] });
  const nameRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setName("");
    setCategory("Other");
    setQuantity(1);
    setPurchasePrice("");
    setSellingPrice("");
    setEnrichLater(true);
    setSuggestion({ category: "Other", isFastExpirable: false, matches: [] });
    setTimeout(() => nameRef.current?.focus(), 60);
  }, [isOpen, barcode]);

  if (!isOpen) return null;

  const handleNameChange = (val) => {
    setName(val);
    const meta = suggestUnknownSkuMeta(val);
    setSuggestion(meta);
    if (meta.category !== "Other" && category === "Other") {
      setCategory(meta.category);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddToQueue({
      barcode,
      name: name.trim(),
      category,
      unit: category === "Dairy & Cold" ? "Pouches" : "Packets",
      quantity: Math.max(1, parseInt(quantity, 10) || 1),
      purchasePrice: Number(purchasePrice) || 0,
      sellingPrice: Number(sellingPrice) || 0,
      expiryDate: "",
      isFastExpirable: ["Dairy & Cold", "Bakery & Bread"].includes(category),
      needsEnrichment: enrichLater,
      source: "unknown_fast_capture",
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-amber-50/70">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
              <Barcode className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 leading-tight">
                New Barcode Captured
              </h4>
              <p className="text-[11px] font-mono text-amber-800">{barcode}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Field Minimal Capture Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
          {/* Field 1: Name + Fuzzy Suggestion */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              1. Product Name &amp; Pack *
            </label>
            <input
              ref={nameRef}
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g., Local Khakhra (200g)"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-medium"
            />
            {suggestion.matches.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {suggestion.matches.map((m) => (
                  <button
                    key={m.catalogSkuId}
                    type="button"
                    onClick={() => {
                      setName(m.name);
                      setCategory(m.category);
                      setPurchasePrice(String(m.defaultCost));
                      setSellingPrice(String(m.defaultMrp));
                    }}
                    className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>{m.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Field 2: Category */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              2. Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 text-slate-800"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Field 3: Qty + Cost / MRP */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              3. Qty, Cost (₹) &amp; MRP (₹)
            </label>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Qty"
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-center"
              />
              <input
                type="number"
                min="0"
                step="0.5"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="Cost ₹"
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
              <input
                type="number"
                min="0"
                step="0.5"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="MRP ₹"
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer pt-0.5">
            <input
              type="checkbox"
              checked={enrichLater}
              onChange={(e) => setEnrichLater(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>Flag as <b>Enrich later</b> (keep scanning without stopping the queue)</span>
          </label>

          {/* Actions */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
            >
              Skip
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add to GRN Queue</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
