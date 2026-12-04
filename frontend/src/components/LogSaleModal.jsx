import React, { useState, useEffect } from "react";
import { X, ShoppingCart, IndianRupee, CreditCard, Banknote, Calendar, Layers, Zap } from "lucide-react";
import { formatINR } from "../utils/calculator";
import { normalizeBatches } from "../utils/fefoHelper";

export default function LogSaleModal({
  isOpen,
  onClose,
  products,
  onRecordSale,
  preselectedProductId,
}) {
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [saleDate, setSaleDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentMode, setPaymentMode] = useState("UPI");
  const [error, setError] = useState("");

  useEffect(() => {
    if (preselectedProductId) {
      setProductId(preselectedProductId);
    } else if (products.length > 0 && !productId) {
      setProductId(products[0].id);
    }
    setQuantity(1);
    setError("");
  }, [isOpen, preselectedProductId, products]);

  if (!isOpen) return null;

  const selectedProduct = products.find((p) => p.id === productId);
  const unitPrice = selectedProduct ? selectedProduct.sellingPrice : 0;
  const currentStock = selectedProduct ? selectedProduct.currentStock : 0;
  const totalAmount = (Number(quantity) || 0) * unitPrice;

  // FEFO (First Expired, First Out) batch breakdown
  const batches = selectedProduct ? normalizeBatches(selectedProduct) : [];
  const activeBatches = batches.filter((b) => Number(b.quantity) > 0);

  let fefoBreakdown = [];
  let tempQty = Number(quantity) || 0;
  for (const b of activeBatches) {
    if (tempQty <= 0) break;
    const take = Math.min(Number(b.quantity) || 0, tempQty);
    fefoBreakdown.push({
      batchNo: b.batchNo || "Main Batch",
      expiryDate: b.expiryDate,
      take,
      remaining: (Number(b.quantity) || 0) - take,
    });
    tempQty -= take;
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    const qty = parseInt(quantity, 10);
    if (!selectedProduct) {
      setError("Please select a product");
      return;
    }
    if (isNaN(qty) || qty <= 0) {
      setError("Please enter a valid positive quantity");
      return;
    }

    onRecordSale({
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantity: qty,
      date: saleDate,
      sellingPrice: selectedProduct.sellingPrice,
      totalAmount,
      paymentMode,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Log Daily Customer Sale</h3>
              <p className="text-xs text-slate-500">Record sold units &amp; update physical stock</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Product Select */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select Product *</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-medium text-slate-800"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Stock: {p.currentStock} {p.unit})
                </option>
              ))}
            </select>
          </div>

          {/* Stock Context banner */}
          {selectedProduct && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-slate-500">Current Shelf Stock:</span>
                <span className="font-bold text-slate-900 ml-1.5">
                  {selectedProduct.currentStock} {selectedProduct.unit}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500">Rate:</span>
                <span className="font-bold text-emerald-700 ml-1.5">
                  {formatINR(selectedProduct.sellingPrice)}
                </span>
              </div>
            </div>
          )}

          {/* Quantity & Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Quantity Sold *
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, Number(quantity) - 1))}
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full text-center px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 font-bold text-sm"
                />
                <button
                  type="button"
                  onClick={() => setQuantity(Number(quantity) + 1)}
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  +
                </button>
              </div>
              {selectedProduct && Number(quantity) > selectedProduct.currentStock && (
                <p className="text-amber-600 text-[10px] mt-1 font-medium">
                  Note: Sale quantity exceeds recorded stock ({selectedProduct.currentStock})
                </p>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Sale Date *</label>
              <input
                type="date"
                required
                value={saleDate}
                onChange={(e) => setSaleDate(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 text-slate-700 font-medium"
              />
            </div>
          </div>

          {/* FEFO Auto-Deduction Preview Box */}
          {activeBatches.length > 0 && (
            <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200 space-y-1.5">
              <div className="flex items-center justify-between text-purple-900 font-bold text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse"></span>
                  <span>FEFO Auto-Deduction (First Expired, First Out)</span>
                </div>
                <span className="text-[10px] bg-purple-200/80 text-purple-900 px-1.5 py-0.5 rounded font-mono">
                  Earliest Expiry First
                </span>
              </div>
              <p className="text-[10px] text-purple-800">
                Units will be deducted automatically from the earliest expiring shelf batch:
              </p>
              <div className="space-y-1 pt-0.5">
                {fefoBreakdown.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-white px-2 py-1 rounded border border-purple-100 text-[10px]">
                    <span className="font-semibold text-slate-800">
                      {idx === 0 ? "👉 Pick 1st:" : "Pick 2nd:"} Batch {item.batchNo} ({item.expiryDate ? `Exp: ${item.expiryDate}` : "No Expiry"})
                    </span>
                    <span className="font-bold text-purple-700">
                      -{item.take} {selectedProduct?.unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Payment Mode */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Payment Method</label>
            <div className="grid grid-cols-3 gap-2">
              {["UPI", "Cash", "Khata"].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentMode(mode)}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                    paymentMode === mode
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {mode === "UPI" && "📱 UPI / QR"}
                  {mode === "Cash" && "💵 Cash"}
                  {mode === "Khata" && "📒 Khata (Udhar)"}
                </button>
              ))}
            </div>
          </div>

          {/* Total calculation bar */}
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-900">Total Customer Bill:</span>
            <span className="text-base font-bold text-emerald-800">
              {formatINR(totalAmount)}
            </span>
          </div>

          {error && <p className="text-rose-600 font-medium text-[11px]">{error}</p>}

          {/* Actions */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs cursor-pointer"
            >
              Record &amp; Deduct Stock
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
