import React, { useState, useEffect } from "react";
import { X, ShoppingCart, IndianRupee, CreditCard, Banknote, Calendar, Layers, Zap } from "lucide-react";
import { formatINR } from "../utils/calculator";
import { normalizeBatches } from "../utils/fefoHelper";

export default function LogSaleModal({
  isOpen,
  onClose,
  products,
  profile = {},
  customers = [],
  onRecordSale,
  preselectedProductId,
  onOpenAddProduct,
  onLoadStarterPack,
  onLoadSampleCustomers,
}) {
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [saleDate, setSaleDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentMode, setPaymentMode] = useState("");
  const [cashReceived, setCashReceived] = useState("");
  const [deliveryType, setDeliveryType] = useState("counter"); // 'counter' | 'home_delivery'
  const [deliveryNote, setDeliveryNote] = useState("");
  const [deliveryLandmark, setDeliveryLandmark] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerLookup, setCustomerLookup] = useState("");
  const [addingNewCust, setAddingNewCust] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");
  const [newCustAddress, setNewCustAddress] = useState("");
  const [newCustLandmark, setNewCustLandmark] = useState("");
  const [error, setError] = useState("");

  const freeDeliveryEnabled = profile?.freeDeliveryEnabled ?? true;
  const freeDeliveryMin = Number(profile?.freeDeliveryMinAmount ?? 200);
  const freeDeliveryRadius = Number(profile?.freeDeliveryRadiusMeters ?? 500);

  useEffect(() => {
    if (preselectedProductId) {
      setProductId(preselectedProductId);
    } else if (products.length > 0 && !productId) {
      setProductId(products[0].id);
    }
    setQuantity(1);
    setPaymentMode("");
    setCashReceived("");
    setDeliveryType("counter");
    setDeliveryNote("");
    setDeliveryLandmark("");
    setSelectedCustomerId("");
    setCustomerLookup("");
    setAddingNewCust(false);
    setNewCustName("");
    setNewCustPhone("");
    setNewCustAddress("");
    setNewCustLandmark("");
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
    if (!paymentMode) {
      setError("Please select a Payment Method (UPI / Cash / Khata)");
      return;
    }

    const cashNum = Number(cashReceived) || 0;
    const changeToReturn = paymentMode === "Cash" && cashNum >= totalAmount ? cashNum - totalAmount : 0;

    const linkedCust = customers.find((c) => c.id === selectedCustomerId);
    const fullDeliveryAddress = [deliveryNote.trim(), deliveryLandmark.trim() ? `Landmark: ${deliveryLandmark.trim()}` : ""]
      .filter(Boolean)
      .join(" • ");

    onRecordSale({
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantity: qty,
      date: saleDate,
      sellingPrice: selectedProduct.sellingPrice,
      totalAmount,
      paymentMode,
      cashReceived: paymentMode === "Cash" && cashNum > 0 ? cashNum : undefined,
      changeReturned: paymentMode === "Cash" && cashNum > 0 ? changeToReturn : undefined,
      deliveryType,
      deliveryFee: 0,
      deliveryNote: deliveryType === "home_delivery" ? fullDeliveryAddress : "",
      customerId: linkedCust?.id || "",
      customerName: linkedCust?.name || (addingNewCust ? newCustName.trim() : ""),
      newCustomer:
        addingNewCust && newCustName.trim()
          ? {
              name: newCustName.trim(),
              phone: newCustPhone.replace(/[^0-9+\-\s]/g, "").trim(),
              address: (newCustAddress || deliveryNote).trim(),
              landmark: (newCustLandmark || deliveryLandmark).trim(),
            }
          : null,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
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
          {/* Product Select (or Empty Store Quick Start) */}
          {products.length === 0 ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5 text-center">
              <div className="text-xs font-bold text-amber-950">
                Your store has 0 products right now!
              </div>
              <p className="text-[11px] text-amber-800">
                Load the Top 18 Kirana Items in 1 click or add your first product before recording a sale.
              </p>
              <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
                {onLoadStarterPack && (
                  <button
                    type="button"
                    onClick={() => {
                      onLoadStarterPack();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    ⚡ Load Top 18 Kirana Items
                  </button>
                )}
                {onOpenAddProduct && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAddProduct();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold cursor-pointer"
                  >
                    + Add Product
                  </button>
                )}
              </div>
            </div>
          ) : (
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
          )}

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

          {/* Local 500m Free Delivery vs Counter Pickup */}
          {freeDeliveryEnabled && (
            <div className="space-y-2">
              <label className="block font-semibold text-slate-700">Order Type</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDeliveryType("counter")}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    deliveryType === "counter"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  🏪 Counter Pickup
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryType("home_delivery")}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    deliveryType === "home_delivery"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  🚲 {freeDeliveryRadius}m Delivery (₹0)
                </button>
              </div>

              {totalAmount >= freeDeliveryMin ? (
                <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                  ✅ Free {freeDeliveryRadius}m Delivery Unlocked (Bill ≥ ₹{freeDeliveryMin}, ₹0 extra charge)
                </div>
              ) : (
                <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                  Add ₹{Math.max(0, freeDeliveryMin - totalAmount)} more to unlock Free {freeDeliveryRadius}m Delivery
                </div>
              )}

              {deliveryType === "home_delivery" && (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={deliveryNote}
                    onChange={(e) => setDeliveryNote(e.target.value)}
                    placeholder="House / Flat / Gali (within 500m)"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
                  />
                  <input
                    type="text"
                    value={deliveryLandmark}
                    onChange={(e) => setDeliveryLandmark(e.target.value)}
                    placeholder="Landmark for Delivery Boy (e.g. Near Shiv Mandir / Gate)"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}
            </div>
          )}

          {/* Optional Customer CRM Picker */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="block font-semibold text-slate-700">
                Customer (Optional — for CRM / Khata)
              </label>
              <div className="flex items-center gap-2">
                {customers.length === 0 && onLoadSampleCustomers && !addingNewCust && (
                  <button
                    type="button"
                    onClick={onLoadSampleCustomers}
                    className="text-[11px] font-bold text-amber-700 hover:underline cursor-pointer"
                  >
                    ⚡ Load Sample Customers
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAddingNewCust(!addingNewCust);
                    setSelectedCustomerId("");
                  }}
                  className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  {addingNewCust ? "Choose existing" : "+ New Customer"}
                </button>
              </div>
            </div>

            {addingNewCust ? (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    placeholder="Customer Name *"
                    className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                  <input
                    type="tel"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    placeholder="Phone (Unique ID) *"
                    className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newCustAddress}
                    onChange={(e) => setNewCustAddress(e.target.value)}
                    placeholder="House / Flat / Gali"
                    className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={newCustLandmark}
                    onChange={(e) => setNewCustLandmark(e.target.value)}
                    placeholder="Landmark (Near Mandir/Park)"
                    className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                {customers.length > 0 && (
                  <input
                    type="text"
                    value={customerLookup}
                    onChange={(e) => {
                      const q = e.target.value;
                      setCustomerLookup(q);
                      const digits = q.replace(/\D/g, "");
                      if (digits.length >= 4) {
                        const exactOrFirst = customers.find((c) =>
                          (c.phone || "").replace(/\D/g, "").includes(digits)
                        );
                        if (exactOrFirst) {
                          setSelectedCustomerId(exactOrFirst.id);
                          if (exactOrFirst.address) setDeliveryNote(exactOrFirst.address);
                          if (exactOrFirst.landmark) setDeliveryLandmark(exactOrFirst.landmark);
                        }
                      }
                    }}
                    placeholder="🔍 Find customer by phone number or name..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                )}
                <select
                  value={selectedCustomerId}
                  onChange={(e) => {
                    const cid = e.target.value;
                    setSelectedCustomerId(cid);
                    const found = customers.find((c) => c.id === cid);
                    if (found) {
                      if (found.address) setDeliveryNote(found.address);
                      if (found.landmark) setDeliveryLandmark(found.landmark);
                    }
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700"
                >
                  <option value="">
                    {customers.length === 0
                      ? "Walk-in Customer (No saved customers yet)"
                      : "Walk-in Customer (No CRM link)"}
                  </option>
                  {customers
                    .filter((c) => {
                      if (!customerLookup.trim()) return true;
                      const q = customerLookup.trim().toLowerCase();
                      return (
                        c.name.toLowerCase().includes(q) ||
                        (c.phone || "").toLowerCase().includes(q)
                      );
                    })
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.rating >= 5 ? "⭐ Hero" : ""} {c.phone ? `(${c.phone})` : ""}
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>

          {/* Payment Mode (Required - No Default) */}
          <div className="space-y-2.5">
            <label className="block font-semibold text-slate-700">
              Payment Method * <span className="text-[11px] font-normal text-slate-500">(Pick one)</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {["UPI", "Cash", "Khata"].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setPaymentMode(mode);
                    setError("");
                    if (mode !== "Cash") setCashReceived("");
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    paymentMode === mode
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs ring-1 ring-emerald-500/30"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {mode === "UPI" && "📱 UPI / QR"}
                  {mode === "Cash" && "💵 Cash"}
                  {mode === "Khata" && "📒 Khata (Udhar)"}
                </button>
              ))}
            </div>

            {/* Cash Received & Change Return Calculator */}
            {paymentMode === "Cash" && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold text-slate-700">
                    Cash Given by Customer (₹)
                  </label>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { label: "Exact", val: totalAmount },
                      { label: "₹100", val: 100 },
                      { label: "₹200", val: 200 },
                      { label: "₹500", val: 500 },
                      { label: "₹2000", val: 2000 },
                    ].map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => setCashReceived(String(chip.val))}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer transition-colors ${
                          Number(cashReceived) === chip.val
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="number"
                  min="0"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  placeholder={`Enter cash note (e.g. 500 for ₹${totalAmount} bill)`}
                  className="w-full px-3 py-2 text-sm font-bold bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />

                {cashReceived !== "" && Number(cashReceived) >= totalAmount && (
                  <div className="p-2.5 rounded-xl bg-emerald-100/80 border border-emerald-300 flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-950">
                      💵 Return Change to Customer:
                    </span>
                    <span className="text-base font-black text-emerald-800">
                      {formatINR(Number(cashReceived) - totalAmount)}
                    </span>
                  </div>
                )}

                {cashReceived !== "" && Number(cashReceived) > 0 && Number(cashReceived) < totalAmount && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-900">
                      ⚠️ Cash Short By:
                    </span>
                    <span className="text-sm font-black text-amber-800">
                      {formatINR(totalAmount - Number(cashReceived))}
                    </span>
                  </div>
                )}
              </div>
            )}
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
