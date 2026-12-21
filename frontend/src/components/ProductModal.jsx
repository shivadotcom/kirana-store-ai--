import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Package,
  Calendar,
  Barcode,
  Camera,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  Zap,
  ScanText,
  Loader2,
} from "lucide-react";
import { decodeBarcodeExpiry, getExpiryStatus } from "../utils/barcodeHelper";
import { lookupBarcodeForInbound, lookupBarcodeOnline, searchCatalogWithRegion } from "../utils/inboundEngine";
import { scanProductLabelImage } from "../utils/labelOcrHelper";
import { MASTER_CATALOG_SKUS, isCategoryFastExpirable } from "../data/masterCatalog";
import CameraBarcodeScanner from "./CameraBarcodeScanner";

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
    catalogSkuId: null,
  });

  const [expiryInputMode, setExpiryInputMode] = useState("manual"); // 'manual' | 'barcode'
  const [showMore, setShowMore] = useState(false);
  const [showNameSuggestions, setShowNameSuggestions] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [cameraError, setCameraError] = useState(null);
  const [barcodeFeedback, setBarcodeFeedback] = useState(null);
  const [errors, setErrors] = useState({});

  const labelInputRef = useRef(null);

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
        isFastExpirable:
          editingProduct.isFastExpirable ?? isCategoryFastExpirable(editingProduct.category),
        clearanceDiscountPrice: editingProduct.clearanceDiscountPrice ?? "",
        catalogSkuId: editingProduct.catalogSkuId || null,
      });
      setExpiryInputMode(editingProduct.barcode ? "barcode" : "manual");
      setShowMore(Boolean(editingProduct.supplierName || editingProduct.supplierPhone));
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
        catalogSkuId: null,
      });
      setExpiryInputMode("manual");
      setShowMore(false);
    }
    setErrors({});
    setBarcodeFeedback(null);
    setShowNameSuggestions(false);
  }, [editingProduct, isOpen]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  if (!isOpen) return null;

  const handleCategoryChange = (nextCategory) => {
    setFormData((prev) => ({
      ...prev,
      category: nextCategory,
      isFastExpirable: isCategoryFastExpirable(nextCategory)
        ? true
        : prev.isFastExpirable,
    }));
  };

  const handleBarcodeChange = async (val) => {
    const updated = { ...formData, barcode: val };
    const catalogHit = lookupBarcodeForInbound(val, [], "all");
    const decoded = decodeBarcodeExpiry(val);

    if (catalogHit.found) {
      if (!formData.name) updated.name = catalogHit.name;
      updated.category = catalogHit.category;
      updated.unit = catalogHit.unit;
      updated.purchasePrice = catalogHit.purchasePrice;
      updated.sellingPrice = catalogHit.sellingPrice;
      updated.isFastExpirable = catalogHit.isFastExpirable;
      updated.catalogSkuId = catalogHit.catalogSkuId;
      if (!updated.expiryDate && catalogHit.defaultExpiryDate) {
        updated.expiryDate = catalogHit.defaultExpiryDate;
      }
      setBarcodeFeedback({
        success: true,
        message: `Matched Master Catalog: ${catalogHit.name}`,
      });
      setFormData(updated);
      return;
    }

    if (decoded && decoded.expiryDate) {
      updated.expiryDate = decoded.expiryDate;
      setBarcodeFeedback({
        success: true,
        message: `Extracted expiry: ${decoded.expiryDate}`,
      });
      setFormData(updated);
      return;
    }

    setFormData(updated);

    const cleaned = String(val || "").trim();
    if (/^\d{8,14}$/.test(cleaned)) {
      setBarcodeFeedback({
        success: true,
        message: `Looking up ${cleaned} in Open Food Facts...`,
      });
      const online = await lookupBarcodeOnline(cleaned);
      if (online.found) {
        setFormData((prev) => ({
          ...prev,
          barcode: cleaned,
          name: online.name || prev.name,
          category: online.category || prev.category,
          unit: online.unit || prev.unit,
          isFastExpirable: online.isFastExpirable ?? prev.isFastExpirable,
        }));
        setBarcodeFeedback({
          success: true,
          message: `Found online: ${online.name} — enter Cost, MRP & Expiry`,
        });
      } else {
        setBarcodeFeedback({
          success: false,
          message: "Not in online database yet — enter name/expiry manually or search Google.",
          googleUrl: `https://www.google.com/search?q=${encodeURIComponent(cleaned)}`,
        });
      }
    } else if (cleaned) {
      setBarcodeFeedback({
        success: false,
        message: "Unknown barcode — pick expiry manually or use a preset.",
      });
    } else {
      setBarcodeFeedback(null);
    }
  };

  const handleLabelPhotoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setOcrLoading(true);
    setOcrProgress(0);
    setBarcodeFeedback({
      success: true,
      message: "Reading Batch, Expiry & MRP from label photo...",
    });
    try {
      const parsed = await scanProductLabelImage(file, (pct) => setOcrProgress(pct));
      const foundParts = [];
      setFormData((prev) => {
        const next = { ...prev };
        if (parsed.mrp) {
          next.sellingPrice = parsed.mrp;
          foundParts.push(`MRP ₹${parsed.mrp}`);
        }
        if (parsed.expiryDate) {
          next.expiryDate = parsed.expiryDate;
          foundParts.push(`Exp ${parsed.expiryDate}`);
        }
        if (parsed.batchNo) {
          next.batchNo = parsed.batchNo;
          foundParts.push(`Batch ${parsed.batchNo}`);
        }
        return next;
      });

      if (foundParts.length > 0) {
        setBarcodeFeedback({
          success: true,
          message: `Auto-filled from label: ${foundParts.join(" • ")}`,
        });
      } else {
        setBarcodeFeedback({
          success: false,
          message: "Could not read faint stamp clearly — try a closer, brighter photo or enter manually.",
        });
      }
    } catch {
      setBarcodeFeedback({
        success: false,
        message: "Label OCR failed on this browser — please enter MRP/Expiry manually.",
      });
    } finally {
      setOcrLoading(false);
      setOcrProgress(0);
    }
  };

  const applyExpiryPreset = (days, label) => {
    const target = new Date();
    target.setDate(target.getDate() + days);
    const dateStr = target.toISOString().split("T")[0];
    setFormData((prev) => ({ ...prev, expiryDate: dateStr }));
    setBarcodeFeedback({
      success: true,
      message: `Expiry set to ${label} (${dateStr})`,
    });
  };

  const startCameraScanner = () => {
    setCameraError(null);
    setScannerOpen(true);
  };

  const stopCameraScanner = () => {
    setScannerOpen(false);
  };

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = "Product name is required";
    if (Number(formData.currentStock) < 0) errs.currentStock = "Stock cannot be negative";
    if (Number(formData.minStock) < 0) errs.minStock = "Safety stock cannot be negative";
    if (Number(formData.deliveryDays) < 1) errs.deliveryDays = "Lead time must be at least 1 day";
    if (Number(formData.purchasePrice) < 0) errs.purchasePrice = "Invalid purchase price";
    if (Number(formData.sellingPrice) < 0) errs.sellingPrice = "Invalid selling price";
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
      isFastExpirable: Boolean(formData.isFastExpirable),
      needsEnrichment: false,
      clearanceDiscountPrice: formData.clearanceDiscountPrice
        ? Number(formData.clearanceDiscountPrice)
        : Math.round(Number(formData.sellingPrice) * 0.88),
    });
    onClose();
  };

  const nameSuggestions =
    !editingProduct && showNameSuggestions && formData.name.trim().length >= 2
      ? searchCatalogWithRegion(formData.name, [], "all", 6)
      : [];

  const handleSelectCatalogProduct = (item) => {
    setFormData((prev) => ({
      ...prev,
      name: item.name,
      category: item.category,
      unit: item.unit,
      purchasePrice: item.purchasePrice ?? prev.purchasePrice,
      sellingPrice: item.sellingPrice ?? prev.sellingPrice,
      barcode: item.barcode || prev.barcode,
      catalogSkuId: item.catalogSkuId || null,
      isFastExpirable: Boolean(item.isFastExpirable ?? isCategoryFastExpirable(item.category)),
      expiryDate: item.defaultExpiryDate || prev.expiryDate,
    }));
    setBarcodeFeedback({
      success: true,
      message: `Auto-filled from Master Catalog (${item.category})`,
    });
    setShowNameSuggestions(false);
  };

  const expiryInfo = getExpiryStatus(formData.expiryDate);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-100 shrink-0 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                {editingProduct ? "Edit Kirana Product" : "Add New Kirana Product"}
              </h3>
              <p className="text-[11px] text-slate-500">
                Core stock, pricing &amp; expiry tracking
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          {/* Scrollable Body */}
          <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto text-xs flex-1">
            {/* Name & Pack with Pre-Seeded Master Catalog Autocomplete */}
            <div className="relative">
              <label className="block font-semibold text-slate-700 mb-1">
                Product Name &amp; Pack Size *{" "}
                {!editingProduct && (
                  <span className="font-normal text-slate-400">(Search {MASTER_CATALOG_SKUS.length}+ brands or type custom)</span>
                )}
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Amul, Parle-G, Maggi, Vim, Dettol..."
                value={formData.name}
                onFocus={() => setShowNameSuggestions(true)}
                onBlur={() => setTimeout(() => setShowNameSuggestions(false), 150)}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value });
                  setShowNameSuggestions(true);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-medium"
              />

              {nameSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 z-40 bg-white border border-emerald-200 rounded-xl shadow-lg divide-y divide-slate-100 max-h-48 overflow-y-auto">
                  {nameSuggestions.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectCatalogProduct(item);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 truncate flex items-center gap-1.5">
                          <span className="truncate">{item.name}</span>
                          {item.isFastExpirable && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold shrink-0">
                              Fast Exp
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {item.category} • {item.unit} {item.barcode ? `• ${item.barcode}` : ""}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-emerald-700 shrink-0">
                        MRP ₹{item.sellingPrice}
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setShowNameSuggestions(false);
                    }}
                    className="w-full px-3 py-1.5 text-left text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    + Use custom name &ldquo;{formData.name.trim()}&rdquo;
                  </button>
                </div>
              )}

              {errors.name && <p className="text-rose-600 text-[11px] mt-0.5">{errors.name}</p>}
            </div>

            {/* Category & Unit */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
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
                <label className="block font-semibold text-slate-700 mb-1">Unit</label>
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

            {/* Stock, Cost & MRP (Core Row) */}
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Stock *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={formData.currentStock}
                  onChange={(e) => setFormData({ ...formData, currentStock: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
                {errors.currentStock && (
                  <p className="text-rose-600 text-[10px] mt-0.5">{errors.currentStock}</p>
                )}
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cost (₹) *</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  required
                  value={formData.purchasePrice}
                  onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">MRP (₹) *</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  required
                  value={formData.sellingPrice}
                  onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-emerald-800"
                />
              </div>
            </div>

            {/* Expiry Date & Barcode (Clean, 3 Presets Only) */}
            <div className="p-3 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-slate-900">
                  <Calendar className="w-4 h-4 text-emerald-700" />
                  <span>Expiry &amp; Barcode</span>
                </div>
                <div className="flex items-center bg-white rounded-lg p-0.5 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setExpiryInputMode("manual")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      expiryInputMode === "manual"
                        ? "bg-emerald-600 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Put Manually
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpiryInputMode("barcode")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                      expiryInputMode === "barcode"
                        ? "bg-emerald-600 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Barcode className="w-3.5 h-3.5" />
                    <span>Via Barcode</span>
                  </button>
                </div>
              </div>

              {expiryInputMode === "manual" ? (
                <div className="space-y-2">
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-800"
                  />
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-semibold text-slate-500">Presets:</span>
                    {[
                      { days: 3, label: "+3d" },
                      { days: 7, label: "+7d" },
                      { days: 180, label: "+6m" },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => applyExpiryPreset(preset.days, preset.label)}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                    {formData.expiryDate && expiryInfo.status !== "none" && (
                      <span
                        className={`ml-auto px-2 py-0.5 rounded-full text-[10px] border ${expiryInfo.colorClass}`}
                      >
                        {expiryInfo.badge}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={formData.barcode}
                      onChange={(e) => handleBarcodeChange(e.target.value)}
                      placeholder="Scan or type EAN-13 barcode..."
                      className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={scannerOpen ? stopCameraScanner : startCameraScanner}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{scannerOpen ? "Stop" : "Cam"}</span>
                    </button>
                  </div>

                  {scannerOpen && (
                    <CameraBarcodeScanner
                      continuous={false}
                      onDetected={(code) => handleBarcodeChange(code)}
                      onClose={stopCameraScanner}
                    />
                  )}
                  {cameraError && (
                    <p className="text-[11px] text-amber-700 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>{cameraError}</span>
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1">
                    {MASTER_CATALOG_SKUS.slice(0, 4).map((sku) => (
                      <button
                        key={sku.catalogSkuId}
                        type="button"
                        onClick={() => handleBarcodeChange(sku.barcode)}
                        className="px-2 py-0.5 rounded-full bg-white border border-slate-200 hover:border-emerald-300 text-[10px] font-semibold text-slate-700 cursor-pointer"
                      >
                        {sku.name.split("(")[0].trim()}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {barcodeFeedback && (
                <div
                  className={`text-[11px] font-medium flex items-center justify-between gap-2 ${
                    barcodeFeedback.success ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  <div className="flex items-center gap-1 min-w-0">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span className="truncate">{barcodeFeedback.message}</span>
                  </div>
                  {barcodeFeedback.googleUrl && (
                    <a
                      href={barcodeFeedback.googleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 font-bold underline shrink-0"
                    >
                      Google ↗
                    </a>
                  )}
                </div>
              )}

              {/* On-Device Label OCR Snap (reads ink-jet MRP / Expiry / Batch) */}
              <div className="pt-2 border-t border-emerald-200/70 flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-600">
                  1D barcodes don&apos;t store printed MRP, Expiry or Batch.
                </span>
                <input
                  ref={labelInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleLabelPhotoChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={ocrLoading}
                  onClick={() => labelInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-100/70 border border-emerald-300 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {ocrLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Reading {ocrProgress}%</span>
                    </>
                  ) : (
                    <>
                      <ScanText className="w-3.5 h-3.5" />
                      <span>Read Label</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Fast Expirable Toggle (Auto-suggested for Dairy & Bakery) */}
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/60 border border-amber-200/80 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(formData.isFastExpirable)}
                onChange={(e) =>
                  setFormData({ ...formData, isFastExpirable: e.target.checked })
                }
                className="mt-0.5 rounded border-amber-400 text-amber-600 focus:ring-amber-500"
              />
              <div>
                <div className="font-bold text-slate-900 flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-amber-600" />
                  <span>Fast Expirable Item</span>
                  {isCategoryFastExpirable(formData.category) && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                      Auto-suggested
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Enables Clearance Radar alerts for Milk, Bread, Chaas &amp; Paneer.
                </p>
              </div>
            </label>

            {/* Collapsible More Details (Safety Stock, Lead Time, Supplier) */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowMore(!showMore)}
                className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <span>More details (Supplier, Safety Stock, Lead Time)</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${
                    showMore ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showMore && (
                <div className="p-3.5 space-y-3 bg-white border-t border-slate-100">
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Safety Stock</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.minStock}
                        onChange={(e) => setFormData({ ...formData, minStock: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Lead (Days)</label>
                      <input
                        type="number"
                        min="1"
                        value={formData.deliveryDays}
                        onChange={(e) => setFormData({ ...formData, deliveryDays: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Clearance ₹</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Auto"
                        value={formData.clearanceDiscountPrice}
                        onChange={(e) =>
                          setFormData({ ...formData, clearanceDiscountPrice: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Supplier Name</label>
                      <input
                        type="text"
                        list="supplier-options"
                        placeholder="Optional distributor name"
                        value={formData.supplierName}
                        onChange={(e) => {
                          const name = e.target.value;
                          const matched = suppliers.find((s) => s.name === name);
                          setFormData({
                            ...formData,
                            supplierName: name,
                            supplierPhone: matched?.phone || formData.supplierPhone,
                          });
                        }}
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                      <datalist id="supplier-options">
                        {suppliers.map((s) => (
                          <option key={s.id} value={s.name} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Supplier Phone</label>
                      <input
                        type="tel"
                        placeholder="Optional WhatsApp / phone"
                        value={formData.supplierPhone}
                        onChange={(e) => setFormData({ ...formData, supplierPhone: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                  {suppliers.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      <span className="text-[10px] text-slate-400 font-semibold self-center mr-1">
                        Quick-pick:
                      </span>
                      {suppliers.slice(0, 4).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              supplierName: s.name,
                              supplierPhone: s.phone || "",
                            })
                          }
                          className="px-2 py-0.5 rounded-full bg-slate-100 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[10px] font-semibold text-slate-700 cursor-pointer"
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="px-4 sm:px-5 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              Save Product
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
