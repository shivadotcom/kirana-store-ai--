import React, { useState, useEffect, useRef, useMemo } from "react";
import { X, ShoppingCart, ScanBarcode, Search, Trash2, Plus, AlertTriangle } from "lucide-react";
import { formatINR } from "../utils/calculator";
import { normalizeBatches } from "../utils/fefoHelper";
import { getExpiryStatus } from "../utils/barcodeHelper";
import CameraBarcodeScanner from "./CameraBarcodeScanner";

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
  // Multi-item cart: [{ productId, quantity }]
  const [cart, setCart] = useState([]);
  const [productQuery, setProductQuery] = useState("");
  const [showBrowseSelect, setShowBrowseSelect] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerMsg, setScannerMsg] = useState("");
  const searchInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [saleDate, setSaleDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentMode, setPaymentMode] = useState("");
  const [cashReceived, setCashReceived] = useState("");
  const [deliveryType, setDeliveryType] = useState("counter"); // 'counter' | 'home_delivery'
  const [deliveryNote, setDeliveryNote] = useState("");
  const [deliveryLandmark, setDeliveryLandmark] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerLookup, setCustomerLookup] = useState("");
  const [custListOpen, setCustListOpen] = useState(false);
  const [addingNewCust, setAddingNewCust] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");
  const [newCustAddress, setNewCustAddress] = useState("");
  const [newCustLandmark, setNewCustLandmark] = useState("");
  const [error, setError] = useState("");

  const normPhone10 = (val) => {
    const digits = String(val || "").replace(/\D/g, "");
    return digits.length >= 10 ? digits.slice(-10) : digits;
  };

  const duplicateCustomer = useMemo(() => {
    const p = normPhone10(newCustPhone);
    if (p.length < 10) return null;
    return customers.find((c) => normPhone10(c.phone) === p) || null;
  }, [newCustPhone, customers]);

  const matchedCustomers = useMemo(() => {
    const raw = customerLookup.trim().toLowerCase();
    const digits = raw.replace(/\D/g, "");
    if (!raw) return customers.slice(0, 6);
    return customers
      .filter((c) => {
        const nameMatch = (c.name || "").toLowerCase().includes(raw);
        const phoneDigits = String(c.phone || "").replace(/\D/g, "");
        const phoneMatch = digits.length >= 2 && phoneDigits.includes(digits);
        return nameMatch || phoneMatch;
      })
      .slice(0, 8);
  }, [customerLookup, customers]);

  const selectExistingCustomer = (cust) => {
    if (!cust) return;
    setSelectedCustomerId(cust.id);
    setAddingNewCust(false);
    setCustListOpen(false);
    setCustomerLookup("");
    setNewCustPhone("");
    setNewCustName("");
    setError("");
    setDeliveryNote(cust.address || "");
    setDeliveryLandmark(cust.landmark || "");
  };

  const freeDeliveryEnabled = profile?.freeDeliveryEnabled ?? true;
  const freeDeliveryMin = Number(profile?.freeDeliveryMinAmount ?? 200);
  const freeDeliveryRadius = Number(profile?.freeDeliveryRadiusMeters ?? 500);

  const stopCameraScanner = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScannerOpen(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCameraScanner();
      return;
    }
    if (preselectedProductId) {
      setCart([{ productId: preselectedProductId, quantity: 1 }]);
    } else {
      setCart([]);
    }
    setProductQuery("");
    setShowBrowseSelect(false);
    setScannerMsg("");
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
    setTimeout(() => searchInputRef.current?.focus(), 80);
  }, [isOpen, preselectedProductId]);

  useEffect(() => {
    return () => stopCameraScanner();
  }, []);

  if (!isOpen) return null;

  const addProductToCart = (prod) => {
    if (!prod) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === prod.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === prod.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { productId: prod.id, quantity: 1 }];
    });
    setProductQuery("");
    setShowBrowseSelect(false);
    setError("");
    searchInputRef.current?.focus();
  };

  const updateCartQty = (pid, nextQty) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== pid));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.productId === pid ? { ...i, quantity: nextQty } : i))
    );
  };

  const removeFromCart = (pid) => {
    setCart((prev) => prev.filter((i) => i.productId !== pid));
  };

  const handleProductSearchChange = (val) => {
    setProductQuery(val);
    const trimmed = val.trim().toLowerCase();
    if (trimmed.length >= 4) {
      const exactCode = products.find(
        (p) =>
          (p.barcode && p.barcode.trim().toLowerCase() === trimmed) ||
          (p.sku && p.sku.trim().toLowerCase() === trimmed)
      );
      if (exactCode) {
        addProductToCart(exactCode);
      }
    }
  };

  const matchingProducts = (() => {
    const q = productQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          (p.barcode && p.barcode.toLowerCase().includes(q)) ||
          (p.category && p.category.toLowerCase().includes(q))
      )
      .slice(0, 6);
  })();

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (matchingProducts.length === 1) {
        addProductToCart(matchingProducts[0]);
      } else if (matchingProducts.length > 1) {
        addProductToCart(matchingProducts[0]);
      }
    }
  };

  const handleScannedPosBarcode = (raw) => {
    const code = String(raw || "").trim();
    if (!code) return;
    const match = products.find(
      (p) =>
        (p.barcode && p.barcode.trim().toLowerCase() === code.toLowerCase()) ||
        (p.sku && p.sku.trim().toLowerCase() === code.toLowerCase())
    );
    if (match) {
      addProductToCart(match);
      setScannerMsg("");
    } else {
      setProductQuery(code);
      setScannerMsg(`Scanned "${code}" — not linked to any product yet.`);
    }
    setScannerOpen(false);
  };

  const startCameraScanner = () => {
    setScannerMsg("");
    setScannerOpen((prev) => !prev);
  };

  // Resolve cart items with product details & FEFO preview
  const resolvedCart = cart
    .map((item) => {
      const prod = products.find((p) => p.id === item.productId);
      if (!prod) return null;
      const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
      const batches = normalizeBatches(prod).filter((b) => Number(b.quantity) > 0);
      const fefoBreakdown = [];
      let rem = qty;
      for (const b of batches) {
        if (rem <= 0) break;
        const take = Math.min(Number(b.quantity) || 0, rem);
        const expInfo = getExpiryStatus(b.expiryDate);
        fefoBreakdown.push({
          batchNo: b.batchNo || "Main Batch",
          expiryDate: b.expiryDate,
          take,
          isExpired: expInfo.isExpired,
          badge: expInfo.badge,
        });
        rem -= take;
      }
      const prodExp = getExpiryStatus(prod.expiryDate);
      const expiredBatch = fefoBreakdown.find((b) => b.isExpired);
      const isExpired = Boolean(expiredBatch) || (fefoBreakdown.length === 0 && prodExp.isExpired);
      const expiredBadge = expiredBatch ? expiredBatch.badge : prodExp.isExpired ? prodExp.badge : "";

      return {
        product: prod,
        quantity: qty,
        sellingPrice: Number(prod.sellingPrice) || 0,
        lineTotal: qty * (Number(prod.sellingPrice) || 0),
        fefoBreakdown,
        isExpired,
        expiredBadge,
      };
    })
    .filter(Boolean);

  const hasExpiredItems = resolvedCart.some((item) => item.isExpired);
  const totalAmount = resolvedCart.reduce((sum, item) => sum + item.lineTotal, 0);
  const totalUnits = resolvedCart.reduce((sum, item) => sum + item.quantity, 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (resolvedCart.length === 0) {
      setError("Please add at least one product to the bill");
      searchInputRef.current?.focus();
      return;
    }
    if (hasExpiredItems) {
      setError("Cannot bill expired item(s) — please remove flagged item(s) to protect customer quality.");
      return;
    }
    if (!paymentMode) {
      setError("Please select a Payment Method (UPI / Cash / Khata)");
      return;
    }
    if (addingNewCust && duplicateCustomer) {
      setError(
        `Phone ${duplicateCustomer.phone} already exists (${duplicateCustomer.name}). Select the existing customer instead.`
      );
      return;
    }

    const cashNum = Number(cashReceived) || 0;
    const changeToReturn = paymentMode === "Cash" && cashNum >= totalAmount ? cashNum - totalAmount : 0;

    const linkedCust = customers.find((c) => c.id === selectedCustomerId);
    const fullDeliveryAddress = [deliveryNote.trim(), deliveryLandmark.trim() ? `Landmark: ${deliveryLandmark.trim()}` : ""]
      .filter(Boolean)
      .join(" • ");

    onRecordSale({
      items: resolvedCart.map((c) => ({
        productId: c.product.id,
        productName: c.product.name,
        quantity: c.quantity,
        sellingPrice: c.sellingPrice,
        totalAmount: c.lineTotal,
      })),
      date: saleDate,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Sticky Minimal Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 shrink-0 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-xl bg-emerald-100 text-emerald-800">
              <ShoppingCart className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 leading-tight">Log Customer Sale</h3>
              <p className="text-[11px] text-slate-500">Multi-item POS • Search, SKU or Barcode</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              required
              value={saleDate}
              onChange={(e) => setSaleDate(e.target.value)}
              className="px-2 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
              title="Sale Date"
            />
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          {/* Scrollable Body */}
          <div className="p-4 space-y-3 overflow-y-auto text-xs flex-1">
            {/* Product Search / SKU / Barcode Scanner (or Empty Store Quick Start) */}
            {products.length === 0 ? (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-center">
                <div className="text-xs font-bold text-amber-950">
                  Your store has 0 products right now!
                </div>
                <p className="text-[11px] text-amber-800">
                  Load Top 18 Kirana Items in 1 click or add a product first.
                </p>
                <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
                  {onLoadStarterPack && (
                    <button
                      type="button"
                      onClick={() => onLoadStarterPack()}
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
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">
                    Add Products * <span className="text-[11px] font-normal text-slate-400">(2–3 letters, SKU, or Barcode)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowBrowseSelect(!showBrowseSelect)}
                    className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    {showBrowseSelect ? "Hide list" : "Browse all"}
                  </button>
                </div>

                {/* Search + Scan Bar */}
                <div className="relative flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={productQuery}
                      onChange={(e) => handleProductSearchChange(e.target.value)}
                      onKeyDown={handleSearchKeyDown}
                      placeholder="Type 'mag', SKU, or scan barcode..."
                      className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-medium text-slate-800"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={startCameraScanner}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                      scannerOpen
                        ? "bg-rose-50 border-rose-300 text-rose-700"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800"
                    }`}
                    title="Scan Barcode with Camera"
                  >
                    <ScanBarcode className="w-4 h-4" />
                    <span>{scannerOpen ? "Stop" : "Scan"}</span>
                  </button>
                </div>

                {/* Live Camera Barcode Scanner (html5-qrcode — works on Android & iOS) */}
                {scannerOpen && (
                  <CameraBarcodeScanner
                    continuous={false}
                    onDetected={handleScannedPosBarcode}
                    onClose={() => setScannerOpen(false)}
                  />
                )}

                {scannerMsg && (
                  <p className="text-[11px] text-amber-700 font-medium">{scannerMsg}</p>
                )}

                {/* Instant Search Results Dropdown (2+ chars) */}
                {matchingProducts.length > 0 && (
                  <div className="border border-emerald-200 rounded-xl bg-white shadow-md divide-y divide-slate-100 max-h-40 overflow-y-auto">
                    {matchingProducts.map((p) => {
                      const activeBatches = normalizeBatches(p).filter((b) => Number(b.quantity) > 0);
                      const earliestExp = activeBatches[0]?.expiryDate || p.expiryDate;
                      const expInfo = getExpiryStatus(earliestExp);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => addProductToCart(p)}
                          className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer ${
                            expInfo.isExpired ? "bg-rose-50/70 hover:bg-rose-100/70" : "hover:bg-emerald-50"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-800 truncate flex items-center gap-1.5">
                              <span className="truncate">{p.name}</span>
                              {expInfo.isExpired && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold shrink-0">
                                  EXPIRED
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              Stock: {p.currentStock} {p.unit}
                              {p.sku ? ` • SKU: ${p.sku}` : ""}
                              {p.barcode ? ` • ${p.barcode}` : ""}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold text-emerald-700">{formatINR(p.sellingPrice)}</span>
                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center gap-0.5">
                              <Plus className="w-3 h-3" /> Add
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {productQuery.trim().length >= 2 && matchingProducts.length === 0 && (
                  <p className="text-[11px] text-slate-500 px-1">
                    No product found matching "{productQuery.trim()}".
                  </p>
                )}

                {/* Optional Browse-All Select */}
                {showBrowseSelect && (
                  <select
                    value=""
                    onChange={(e) => {
                      const prod = products.find((p) => p.id === e.target.value);
                      if (prod) addProductToCart(prod);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium"
                  >
                    <option value="">-- Pick a product to add to bill --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.currentStock} {p.unit} • ₹{p.sellingPrice})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* Multi-Item Cart List */}
            {resolvedCart.length > 0 && (
              <div className="space-y-1.5">
                {hasExpiredItems && (
                  <div className="px-2.5 py-2 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 flex items-center gap-2 text-[11px] font-bold">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      Expired batch flagged! Remove expired item(s) below before billing customer.
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                  <span>Bill Items ({resolvedCart.length})</span>
                  <span>{totalUnits} units</span>
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
                  {resolvedCart.map((item) => (
                    <div
                      key={item.product.id}
                      className={`p-2 rounded-xl border space-y-1 ${
                        item.isExpired
                          ? "bg-rose-50/70 border-rose-300"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-slate-800 truncate flex items-center gap-1.5">
                            <span className="truncate">{item.product.name}</span>
                          </div>
                          <div className="text-[10px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                            <span>{formatINR(item.sellingPrice)}/{item.product.unit} • Stock: {item.product.currentStock}</span>
                            {item.isExpired && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-bold text-[9px]">
                                🚫 {item.expiredBadge} — DO NOT SELL
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Qty Stepper */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.product.id, item.quantity - 1)}
                            className="w-6 h-6 rounded-md bg-white border border-slate-200 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) =>
                              updateCartQty(item.product.id, Math.max(1, parseInt(e.target.value, 10) || 1))
                            }
                            className="w-10 text-center py-0.5 text-xs font-bold bg-white border border-slate-200 rounded-md"
                          />
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.product.id, item.quantity + 1)}
                            className="w-6 h-6 rounded-md bg-white border border-slate-200 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <div className="text-right shrink-0 min-w-[46px] font-bold text-emerald-700">
                          {formatINR(item.lineTotal)}
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.product.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Compact 1-Line FEFO & Stock Warning */}
                      {item.fefoBreakdown.length > 0 && (
                        <div
                          className={`px-2 py-0.5 rounded-md text-[10px] flex items-center justify-between ${
                            item.isExpired
                              ? "bg-rose-100 text-rose-900 font-semibold"
                              : "bg-purple-50 text-purple-800"
                          }`}
                        >
                          <span className="truncate">
                            <b className={item.isExpired ? "text-rose-700" : "text-purple-700"}>FEFO:</b>{" "}
                            {item.fefoBreakdown
                              .map((b) => `${b.batchNo}${b.expiryDate ? ` (${b.expiryDate})` : ""}`)
                              .join(" → ")}
                          </span>
                          <span className={`font-bold shrink-0 ml-1 ${item.isExpired ? "text-rose-700" : "text-purple-700"}`}>
                            -{item.quantity} {item.product.unit}
                          </span>
                        </div>
                      )}
                      {item.quantity > item.product.currentStock && (
                        <p className="text-[10px] text-amber-700 font-medium">
                          ⚠️ Exceeds stock ({item.product.currentStock} {item.product.unit})
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Order Type + 500m Delivery Status (Compact) */}
            {freeDeliveryEnabled && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">Order Type</label>
                  {totalAmount >= freeDeliveryMin ? (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      ✓ Free {freeDeliveryRadius}m Unlocked
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                      +₹{Math.max(0, freeDeliveryMin - totalAmount)} for Free {freeDeliveryRadius}m
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryType("counter")}
                    className={`py-1.5 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      deliveryType === "counter"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    🏪 Counter Pickup
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryType("home_delivery")}
                    className={`py-1.5 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      deliveryType === "home_delivery"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    🚲 Home Delivery
                  </button>
                </div>

                {deliveryType === "home_delivery" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                    <input
                      type="text"
                      value={deliveryNote}
                      onChange={(e) => setDeliveryNote(e.target.value)}
                      placeholder="House / Flat / Gali"
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
                    />
                    <input
                      type="text"
                      value={deliveryLandmark}
                      onChange={(e) => setDeliveryLandmark(e.target.value)}
                      placeholder="Landmark (Near Mandir/Gate)"
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Customer CRM Link (Compact Side-by-Side) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="font-semibold text-slate-700">Customer (CRM / Khata)</label>
                <div className="flex items-center gap-2">
                  {customers.length === 0 && onLoadSampleCustomers && !addingNewCust && (
                    <button
                      type="button"
                      onClick={onLoadSampleCustomers}
                      className="text-[11px] font-bold text-amber-700 hover:underline cursor-pointer"
                    >
                      ⚡ Sample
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
                <div className="space-y-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="tel"
                      value={newCustPhone}
                      onChange={(e) => {
                        setNewCustPhone(e.target.value);
                        setError("");
                      }}
                      placeholder="10-digit Phone (Unique) *"
                      className={`px-2.5 py-1.5 text-xs bg-slate-50 border rounded-xl ${
                        duplicateCustomer
                          ? "border-rose-400 bg-rose-50/60 focus:ring-2 focus:ring-rose-400"
                          : "border-slate-200 focus:ring-2 focus:ring-emerald-500"
                      }`}
                    />
                    <input
                      type="text"
                      value={newCustName}
                      onChange={(e) => setNewCustName(e.target.value)}
                      placeholder="Customer Name *"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                    />
                    <input
                      type="text"
                      value={newCustAddress}
                      onChange={(e) => setNewCustAddress(e.target.value)}
                      placeholder="House / Flat / Gali"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                    />
                    <input
                      type="text"
                      value={newCustLandmark}
                      onChange={(e) => setNewCustLandmark(e.target.value)}
                      placeholder="Landmark"
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  {duplicateCustomer && (
                    <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-800">
                      <div className="min-w-0 truncate">
                        <strong>Already exists:</strong> {duplicateCustomer.name} ({duplicateCustomer.phone})
                      </div>
                      <button
                        type="button"
                        onClick={() => selectExistingCustomer(duplicateCustomer)}
                        className="shrink-0 px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] cursor-pointer"
                      >
                        Use Existing →
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {selectedCustomerId ? (
                    (() => {
                      const sel = customers.find((c) => c.id === selectedCustomerId);
                      return sel ? (
                        <div className="px-2.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 truncate">
                              <span className="font-bold text-emerald-900">
                                {sel.name} {sel.rating >= 5 ? "⭐" : ""}
                              </span>
                              {sel.phone && (
                                <span className="text-emerald-700 ml-1.5 font-medium">{sel.phone}</span>
                              )}
                              {Number(sel.khataBalance) > 0 && (
                                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                                  Due ₹{sel.khataBalance}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCustomerId("");
                                setCustomerLookup("");
                                setCustListOpen(true);
                                setDeliveryNote("");
                                setDeliveryLandmark("");
                              }}
                              className="shrink-0 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                            >
                              Change
                            </button>
                          </div>
                          {sel.address || sel.landmark ? (
                            <div className="text-[11px] text-emerald-800/90 truncate">
                              📍 {[sel.address, sel.landmark ? `Landmark: ${sel.landmark}` : ""].filter(Boolean).join(" • ")}
                            </div>
                          ) : (
                            <div className="text-[11px] text-amber-700 font-medium">
                              ⚠ No saved address on file{deliveryType === "home_delivery" ? " — enter address above" : ""}
                            </div>
                          )}
                        </div>
                      ) : null;
                    })()
                  ) : (
                    <div className="relative">
                      <input
                        type="text"
                        value={customerLookup}
                        onFocus={() => setCustListOpen(true)}
                        onChange={(e) => {
                          setCustomerLookup(e.target.value);
                          setCustListOpen(true);
                        }}
                        placeholder="🔍 Search phone or name (leave empty = Walk-in)"
                        className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500"
                      />
                      {custListOpen && customers.length > 0 && (
                        <div className="mt-1 max-h-44 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-100">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCustomerId("");
                              setCustomerLookup("");
                              setCustListOpen(false);
                            }}
                            className="w-full text-left px-2.5 py-2 text-xs text-slate-600 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                          >
                            <span className="font-semibold">Walk-in Customer</span>
                            <span className="text-[10px] text-slate-400">No CRM link</span>
                          </button>
                          {matchedCustomers.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => selectExistingCustomer(c)}
                              className="w-full text-left px-2.5 py-2 text-xs hover:bg-emerald-50 flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="truncate">
                                  <span className="font-semibold text-slate-900">
                                    {c.name} {c.rating >= 5 ? "⭐" : ""}
                                  </span>
                                  {c.phone && (
                                    <span className="text-slate-500 ml-1.5">{c.phone}</span>
                                  )}
                                </div>
                                <div className={`text-[10px] truncate ${c.address || c.landmark ? "text-slate-500" : "text-amber-600"}`}>
                                  {c.address || c.landmark
                                    ? `📍 ${[c.address, c.landmark].filter(Boolean).join(" • ")}`
                                    : "No saved address"}
                                </div>
                              </div>
                              {Number(c.khataBalance) > 0 && (
                                <span className="shrink-0 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                                  Due ₹{c.khataBalance}
                                </span>
                              )}
                            </button>
                          ))}
                          {customerLookup.trim() && matchedCustomers.length === 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const raw = customerLookup.trim();
                                const digits = raw.replace(/\D/g, "");
                                setAddingNewCust(true);
                                setCustListOpen(false);
                                if (digits.length >= 6) {
                                  setNewCustPhone(digits);
                                } else {
                                  setNewCustName(raw);
                                }
                              }}
                              className="w-full text-left px-2.5 py-2 text-xs font-bold text-emerald-700 bg-emerald-50/70 hover:bg-emerald-100 cursor-pointer"
                            >
                              + Add “{customerLookup.trim()}” as New Customer
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Payment Mode (Required - No Default) */}
            <div className="space-y-2">
              <label className="block font-semibold text-slate-700">
                Payment Method * <span className="text-[11px] font-normal text-slate-400">(Pick one)</span>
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
                    className={`py-2 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      paymentMode === mode
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-500/30"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {mode === "UPI" && "📱 UPI / QR"}
                    {mode === "Cash" && "💵 Cash"}
                    {mode === "Khata" && "📒 Khata"}
                  </button>
                ))}
              </div>

              {/* Cash Received & Change Return Calculator */}
              {paymentMode === "Cash" && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-slate-700">Cash Given (₹)</span>
                    <div className="flex gap-1">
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
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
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

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      value={cashReceived}
                      onChange={(e) => setCashReceived(e.target.value)}
                      placeholder="Note e.g. 500"
                      className="w-32 px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    />
                    {cashReceived !== "" && Number(cashReceived) >= totalAmount && (
                      <div className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-100 border border-emerald-300 flex items-center justify-between">
                        <span className="text-[11px] font-bold text-emerald-900">Return:</span>
                        <span className="text-sm font-black text-emerald-800">
                          {formatINR(Number(cashReceived) - totalAmount)}
                        </span>
                      </div>
                    )}
                    {cashReceived !== "" && Number(cashReceived) > 0 && Number(cashReceived) < totalAmount && (
                      <div className="flex-1 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-300 flex items-center justify-between">
                        <span className="text-[11px] font-bold text-amber-900">Short:</span>
                        <span className="text-xs font-black text-amber-800">
                          {formatINR(totalAmount - Number(cashReceived))}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {error && <p className="text-rose-600 font-semibold text-[11px]">{error}</p>}
          </div>

          {/* Sticky Bottom Bill & Action Bar */}
          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between gap-3 shrink-0">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Total Bill {resolvedCart.length > 0 ? `(${resolvedCart.length} item${resolvedCart.length > 1 ? "s" : ""})` : ""}
              </div>
              <div className="text-lg font-black text-emerald-700 leading-tight">
                {formatINR(totalAmount)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-xl text-xs text-slate-600 hover:bg-slate-200/60 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Record Sale
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
