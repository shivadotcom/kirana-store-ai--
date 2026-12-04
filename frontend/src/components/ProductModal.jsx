import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Package,
  Calendar,
  Barcode,
  Camera,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Zap,
} from "lucide-react";
import { decodeBarcodeExpiry, getExpiryStatus, KIRANA_BARCODE_CATALOG } from "../utils/barcodeHelper";

const CATEGORIES = [
  "Staples & Grains",
  "Dairy & Cold",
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

const UNITS = ["Packets", "Pouches", "Pcs", "Bottles", "Bags", "Boxes", "Kg", "Litre", "Cans"];

export default function ProductModal({ isOpen, onClose, onSave, editingProduct, suppliers = [] }) {
  const [formData, setFormData] = useState({
    name: "",
    category: "Staples & Grains",
    unit: "Packets",
    currentStock: 10,
    minStock: 10,
    deliveryDays: 2,
    purchasePrice: 50,
    sellingPrice: 60,
    supplierName: "",
    supplierPhone: "",
    barcode: "",
    expiryDate: "",
    isFastExpirable: false,
    clearanceDiscountPrice: "",
  });

  const [expiryInputMode, setExpiryInputMode] = useState("manual"); // 'manual' | 'barcode'
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [barcodeFeedback, setBarcodeFeedback] = useState(null);
  const [errors, setErrors] = useState({});

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    if (editingProduct) {
      setFormData({
        name: editingProduct.name || "",
        category: editingProduct.category || "Staples & Grains",
        unit: editingProduct.unit || "Packets",
        currentStock: editingProduct.currentStock ?? 10,
        minStock: editingProduct.minStock ?? 10,
        deliveryDays: editingProduct.deliveryDays ?? 2,
        purchasePrice: editingProduct.purchasePrice ?? 50,
        sellingPrice: editingProduct.sellingPrice ?? 60,
        supplierName: editingProduct.supplierName || "",
        supplierPhone: editingProduct.supplierPhone || "",
        barcode: editingProduct.barcode || "",
        expiryDate: editingProduct.expiryDate || "",
        isFastExpirable: editingProduct.isFastExpirable ?? (["Dairy & Cold", "Bakery & Bread"].includes(editingProduct.category)),
        clearanceDiscountPrice: editingProduct.clearanceDiscountPrice ?? "",
      });
      if (editingProduct.barcode) {
        setExpiryInputMode("barcode");
      } else {
        setExpiryInputMode("manual");
      }
    } else {
      setFormData({
        name: "",
        category: "Staples & Grains",
        unit: "Packets",
        currentStock: 15,
        minStock: 10,
        deliveryDays: 2,
        purchasePrice: 50,
        sellingPrice: 60,
        supplierName: "",
        supplierPhone: "",
        barcode: "",
        expiryDate: "",
        isFastExpirable: false,
        clearanceDiscountPrice: "",
      });
      setExpiryInputMode("manual");
    }
    setErrors({});
    setBarcodeFeedback(null);
  }, [editingProduct, isOpen]);

  // Clean up camera stream if unmounted
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  if (!isOpen) return null;

  // Handle Barcode Entry or Scan
  const handleBarcodeChange = (val) => {
    const updated = { ...formData, barcode: val };
    const decoded = decodeBarcodeExpiry(val);

    if (decoded && decoded.expiryDate) {
      updated.expiryDate = decoded.expiryDate;
      // If catalog matched and fields are blank, autofill them!
      if (decoded.matchedCatalog && !formData.name) {
        updated.name = decoded.matchedCatalog.name;
        updated.category = decoded.matchedCatalog.category;
        updated.unit = decoded.matchedCatalog.unit;
        updated.purchasePrice = decoded.matchedCatalog.purchasePrice;
        updated.sellingPrice = decoded.matchedCatalog.sellingPrice;
        updated.supplierName = decoded.matchedCatalog.supplierName;
      }
      setBarcodeFeedback({
        success: true,
        message: `Extracted Expiry Date: ${decoded.expiryDate} via ${decoded.source}`,
      });
    } else if (val.trim()) {
      setBarcodeFeedback({
        success: false,
        message: "Barcode detected. Set expiry date manually below or choose a preset.",
      });
    } else {
      setBarcodeFeedback(null);
    }

    setFormData(updated);
  };

  // Quick Preset buttons for Expiry Date
  const applyExpiryPreset = (days, label) => {
    const target = new Date();
    target.setDate(target.getDate() + days);
    const dateStr = target.toISOString().split("T")[0];
    setFormData((prev) => ({ ...prev, expiryDate: dateStr }));
    setBarcodeFeedback({
      success: true,
      message: `Set Expiry to ${label} (${dateStr})`,
    });
  };

  // Camera Barcode Scanner
  const startCameraScanner = async () => {
    setScannerOpen(true);
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError("Camera access not supported on this browser. Use simulated scan or type barcode.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      setCameraError("Camera unavailable or permission denied. You can select sample barcodes below to test.");
    }
  };

  const stopCameraScanner = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setScannerOpen(false);
  };

  const handleSimulatedScan = (sampleBarcode) => {
    handleBarcodeChange(sampleBarcode);
    stopCameraScanner();
  };

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = "Product name is required";
    if (Number(formData.currentStock) < 0) errs.currentStock = "Stock cannot be negative";
    if (Number(formData.minStock) < 0) errs.minStock = "Safety stock cannot be negative";
    if (Number(formData.deliveryDays) < 1) errs.deliveryDays = "Delivery days must be at least 1";
    if (Number(formData.purchasePrice) < 0) errs.purchasePrice = "Invalid purchase price";
    if (Number(formData.sellingPrice) < 0) errs.sellingPrice = "Invalid selling price";
    if (Number(formData.sellingPrice) < Number(formData.purchasePrice)) {
      errs.sellingPrice = "Selling price should ideally be higher than purchase price";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSave({
      ...formData,
      currentStock: Number(formData.currentStock),
      minStock: Number(formData.minStock),
      deliveryDays: Number(formData.deliveryDays),
      purchasePrice: Number(formData.purchasePrice),
      sellingPrice: Number(formData.sellingPrice),
      barcode: formData.barcode?.trim() || "",
      expiryDate: formData.expiryDate || "",
      isFastExpirable: !!formData.isFastExpirable,
      clearanceDiscountPrice: formData.clearanceDiscountPrice
        ? Number(formData.clearanceDiscountPrice)
        : Math.round(Number(formData.sellingPrice) * 0.88),
    });
    onClose();
  };

  const expiryInfo = getExpiryStatus(formData.expiryDate);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {editingProduct ? "Edit Kirana Product" : "Add New Kirana Product"}
              </h3>
              <p className="text-xs text-slate-500">
                Configure item details, expiry date &amp; barcode, safety stock, and distributor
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

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Product Name */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Product Name &amp; Pack Size * (e.g. Parle-G 800g, Amul Milk 500ml)
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Fortune Mustard Oil (1L)"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-medium"
            />
            {errors.name && <p className="text-rose-600 text-[11px] mt-0.5">{errors.name}</p>}
          </div>

          {/* Category & Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 text-slate-700"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Unit of Measure</label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 text-slate-700"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 🌟 EXPIRY DATE & BARCODE SECTION (Requested Feature) */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50/60 to-teal-50/60 border border-emerald-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-700" />
                <span className="font-bold text-slate-900 text-xs">
                  Expiry Date &amp; Barcode Tracking (एक्सपायरी डेट)
                </span>
              </div>

              {/* Mode Switcher: Manual vs Barcode */}
              <div className="flex items-center bg-white rounded-lg p-0.5 border border-slate-200 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setExpiryInputMode("manual")}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    expiryInputMode === "manual"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Put Manually
                </button>
                <button
                  type="button"
                  onClick={() => setExpiryInputMode("barcode")}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-all ${
                    expiryInputMode === "barcode"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Barcode className="w-3.5 h-3.5" />
                  <span>Via Barcode</span>
                </button>
              </div>
            </div>

            {/* TAB 1: MANUAL EXPIRY INPUT */}
            {expiryInputMode === "manual" && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Expiry Date (मैन्युअल तारीख दर्ज करें)
                    </label>
                    <input
                      type="date"
                      value={formData.expiryDate}
                      onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 font-medium text-slate-800"
                    />
                  </div>

                  {formData.expiryDate && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, expiryDate: "" })}
                      className="mt-5 px-2 py-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white text-[11px] transition-colors"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Quick Expiry Date Preset Buttons */}
                <div>
                  <span className="text-[10px] text-slate-500 font-medium block mb-1">
                    Quick Kirana Presets (तुरंत तारीख चुनें):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyExpiryPreset(3, "+3 Days (Fresh Milk)")}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-emerald-500 text-[10px] font-medium text-slate-700 hover:bg-emerald-50 transition-colors"
                    >
                      🥛 +3d (Fresh Milk)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyExpiryPreset(7, "+7 Days (Dairy/Bread)")}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-emerald-500 text-[10px] font-medium text-slate-700 hover:bg-emerald-50 transition-colors"
                    >
                      🍞 +7d (Bread/Curd)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyExpiryPreset(30, "+1 Month (Snacks)")}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-emerald-500 text-[10px] font-medium text-slate-700 hover:bg-emerald-50 transition-colors"
                    >
                      🍟 +1m (Snacks)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyExpiryPreset(180, "+6 Months (Biscuits)")}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-emerald-500 text-[10px] font-medium text-slate-700 hover:bg-emerald-50 transition-colors"
                    >
                      🍪 +6m (Biscuits)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyExpiryPreset(365, "+1 Year (Grains/Oils)")}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-emerald-500 text-[10px] font-medium text-slate-700 hover:bg-emerald-50 transition-colors"
                    >
                      🌾 +1yr (Staples)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: BARCODE EXPIRY INPUT */}
            {expiryInputMode === "barcode" && (
              <div className="space-y-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Scan or Type Product Barcode / GS1 Code
                  </label>
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Scan barcode gun or enter EAN-13 / GS1 code..."
                        value={formData.barcode}
                        onChange={(e) => handleBarcodeChange(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono text-slate-800 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={startCameraScanner}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer shadow-xs"
                    >
                      <Camera className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Scan / Test</span>
                    </button>
                  </div>
                </div>

                {/* Expiry Date Linked to Barcode */}
                <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Decoded Expiry Date:</span>
                    <span className="font-bold text-slate-900 text-xs">
                      {formData.expiryDate ? formData.expiryDate : "Not yet detected"}
                    </span>
                  </div>
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="text-xs px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-slate-700"
                  />
                </div>
              </div>
            )}

            {/* Barcode & Expiry Status Banner */}
            {formData.expiryDate && (
              <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-emerald-100 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-slate-600">Calculated Expiry Status:</span>
                </div>
                <span className={`px-2 py-0.5 rounded-md border text-[11px] ${expiryInfo.colorClass}`}>
                  {expiryInfo.badge}
                </span>
              </div>
            )}

            {barcodeFeedback && (
              <div
                className={`p-2 rounded-xl text-[11px] flex items-center gap-1.5 ${
                  barcodeFeedback.success
                    ? "bg-emerald-100/70 text-emerald-800 border border-emerald-200"
                    : "bg-amber-100/70 text-amber-800 border border-amber-200"
                }`}
              >
                {barcodeFeedback.success ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                )}
                <span>{barcodeFeedback.message}</span>
              </div>
            )}
          </div>

          {/* ⚡ Fast Expirable / Short Shelf-Life Clearance Care Box */}
          <div className={`p-3.5 rounded-2xl border transition-all ${
            formData.isFastExpirable
              ? "bg-amber-50/70 border-amber-300 shadow-2xs"
              : "bg-slate-50/60 border-slate-200"
          }`}>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isFastExpirable}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setFormData({
                    ...formData,
                    isFastExpirable: checked,
                    clearanceDiscountPrice: checked && !formData.clearanceDiscountPrice
                      ? Math.round(Number(formData.sellingPrice || 50) * 0.88)
                      : formData.clearanceDiscountPrice,
                  });
                }}
                className="mt-0.5 rounded text-amber-600 focus:ring-amber-500 w-4 h-4 cursor-pointer"
              />
              <div className="flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-slate-900 text-xs">
                    ⚡ Fast Expirable Item (दूध, ब्रेड, छाछ, पनीर, दही)
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-200 text-amber-900 uppercase tracking-wide">
                    Clearance Care
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  Enables urgent clearance radar, evening clearance discount suggestions, and distributor return reminders.
                </p>
              </div>
            </label>

            {formData.isFastExpirable && (
              <div className="mt-3 pt-3 border-t border-amber-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Clearance Discount Price (₹) (निकासी दर)
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder={`e.g. ₹${Math.round(Number(formData.sellingPrice || 50) * 0.88)}`}
                    value={formData.clearanceDiscountPrice}
                    onChange={(e) => setFormData({ ...formData, clearanceDiscountPrice: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-xl focus:ring-2 focus:ring-amber-500 font-bold text-amber-900 text-xs"
                  />
                  <span className="text-[10px] text-amber-700 mt-0.5 block">
                    Special promotional price to clear remaining stock before expiry
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Distributor Return Policy (वापसी नियम)
                  </label>
                  <div className="bg-white p-2 rounded-xl border border-amber-200 text-[11px] text-slate-700 space-y-0.5">
                    <div className="font-semibold text-amber-900">Return Cut-Off: 12:00 PM on Expiry Day</div>
                    <p className="text-slate-500 text-[10px]">
                      Amul, Britannia &amp; local dairies replace unsold sealed pouches if returned in morning crate.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Current Stock, Safety Stock, Lead Time */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Current Stock *
              </label>
              <input
                type="number"
                min="0"
                required
                value={formData.currentStock}
                onChange={(e) => setFormData({ ...formData, currentStock: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-bold"
              />
              <span className="text-[10px] text-slate-400">On physical shelf</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Safety Stock *
              </label>
              <input
                type="number"
                min="0"
                required
                value={formData.minStock}
                onChange={(e) => setFormData({ ...formData, minStock: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-bold"
              />
              <span className="text-[10px] text-slate-400">Min buffer needed</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Delivery (Days) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={formData.deliveryDays}
                onChange={(e) => setFormData({ ...formData, deliveryDays: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-bold"
              />
              <span className="text-[10px] text-slate-400">Supplier lead time</span>
            </div>
          </div>

          {/* Pricing */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Purchase Price (₹) *
              </label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={formData.purchasePrice}
                onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-bold"
              />
              <span className="text-[10px] text-slate-400">What you pay distributor</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Selling Price / MRP (₹) *
              </label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={formData.sellingPrice}
                onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-bold"
              />
              <span className="text-[10px] text-slate-400">Retail customer price</span>
            </div>
          </div>
          {errors.sellingPrice && <p className="text-amber-600 text-[11px]">{errors.sellingPrice}</p>}

          {/* Supplier details */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Supplier Name / Agency</label>
              <input
                type="text"
                list="suppliers-datalist"
                placeholder="e.g. Amul Dairy Depot / Parle Agency"
                value={formData.supplierName}
                onChange={(e) => {
                  const val = e.target.value;
                  const matched = suppliers?.find(
                    (s) => s.name.toLowerCase() === val.toLowerCase()
                  );
                  if (matched) {
                    setFormData((prev) => ({
                      ...prev,
                      supplierName: matched.name,
                      supplierPhone: matched.phone || prev.supplierPhone,
                      deliveryDays: matched.deliveryDays || prev.deliveryDays,
                    }));
                  } else {
                    setFormData((prev) => ({ ...prev, supplierName: val }));
                  }
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
              />
              <datalist id="suppliers-datalist">
                {suppliers?.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.type?.split(" (")[0]} - {s.contactPerson} ({s.phone})
                  </option>
                ))}
              </datalist>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Supplier WhatsApp / Phone</label>
              <input
                type="text"
                placeholder="e.g. 9876543210"
                value={formData.supplierPhone}
                onChange={(e) => setFormData({ ...formData, supplierPhone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Modal Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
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
              {editingProduct ? "Update Product" : "Save Product"}
            </button>
          </div>
        </form>

        {/* Camera / Barcode Testing Overlay Modal */}
        {scannerOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
            <div className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3 shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 text-sm">
                  <Camera className="w-4 h-4 text-emerald-600" />
                  <span>Scan or Test Barcode</span>
                </div>
                <button
                  type="button"
                  onClick={stopCameraScanner}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Camera Video Stream */}
              <div className="relative bg-slate-900 rounded-xl overflow-hidden aspect-video flex items-center justify-center text-white text-xs">
                <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
                <div className="absolute inset-4 border-2 border-dashed border-emerald-400 rounded-lg pointer-events-none flex items-center justify-center">
                  <span className="bg-slate-900/70 px-2 py-0.5 rounded text-[10px] text-emerald-300">
                    Align Barcode in Box
                  </span>
                </div>
              </div>

              {cameraError && (
                <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
                  {cameraError}
                </p>
              )}

              {/* Simulated barcode testing buttons */}
              <div>
                <span className="text-[11px] font-bold text-slate-700 block mb-1.5">
                  Instant Kirana Sample Barcodes (Click to Test):
                </span>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => handleSimulatedScan("8901262010012(17)261128")}
                    className="w-full text-left p-2 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">Amul Milk GS1 Barcode</div>
                      <div className="text-[10px] text-slate-500 font-mono">8901262010012(17)261128 (Exp: 28 Nov 2026)</div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                      GS1 Expiry
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSimulatedScan("8901719101014")}
                    className="w-full text-left p-2 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">Parle-G Gluco EAN-13</div>
                      <div className="text-[10px] text-slate-500 font-mono">8901719101014 (Auto 180d shelf-life)</div>
                    </div>
                    <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">
                      EAN-13
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSimulatedScan("8901058852445")}
                    className="w-full text-left p-2 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">Maggi Noodles EAN-13</div>
                      <div className="text-[10px] text-slate-500 font-mono">8901058852445 (Auto 240d shelf-life)</div>
                    </div>
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded">
                      EAN-13
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={stopCameraScanner}
                className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-semibold text-xs text-slate-700"
              >
                Close Scanner
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
