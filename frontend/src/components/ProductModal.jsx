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
  ImagePlus,
} from "lucide-react";
import { decodeBarcodeExpiry, parseGs1Barcode, getExpiryStatus } from "../utils/barcodeHelper";
import { lookupBarcodeForInbound, lookupBarcodeOnline, searchCatalogWithRegion } from "../utils/inboundEngine";
import { MASTER_CATALOG_SKUS, isCategoryFastExpirable } from "../data/masterCatalog";
import { compressImageToDataUrl, saveMasterProductPhotos } from "../utils/productImages";
import CameraBarcodeScanner from "./CameraBarcodeScanner";
import QuickExpiryPicker from "./QuickExpiryPicker";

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
  "Sauces & Spreads",
  "Health & Nutrition",
  "Baby Care",
  "Dry Fruits & Nuts",
  "Pooja & Festive",
  "Fruits & Vegetables",
  "Other",
];

const UNITS = ["Packets", "Pouches", "Pcs", "Bottles", "Bags", "Boxes", "Kg", "Litre", "Cans"];

function makeDefaultLotNo() {
  const d = new Date();
  const stamp = `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `LOT-${stamp}-${Math.floor(10 + Math.random() * 89)}`;
}

export default function ProductModal({
  isOpen,
  onClose,
  onSave,
  editingProduct,
  suppliers = [],
  existingProducts = [],
}) {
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
    batchNo: "",
    receivedDate: new Date().toISOString().split("T")[0],
    isFastExpirable: false,
    clearanceDiscountPrice: "",
    catalogSkuId: null,
    frontPhoto: "",
    backPhoto: "",
  });

  const [photoUploading, setPhotoUploading] = useState(false);

  const [expiryInputMode, setExpiryInputMode] = useState("manual"); // 'manual' | 'barcode'
  const [showMore, setShowMore] = useState(false);
  const [showNameSuggestions, setShowNameSuggestions] = useState(false);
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
        batchNo: editingProduct.batches?.[0]?.batchNo || "",
        receivedDate: editingProduct.batches?.[0]?.receivedDate || new Date().toISOString().split("T")[0],
        isFastExpirable:
          editingProduct.isFastExpirable ?? isCategoryFastExpirable(editingProduct.category),
        clearanceDiscountPrice: editingProduct.clearanceDiscountPrice ?? "",
        catalogSkuId: editingProduct.catalogSkuId || null,
        frontPhoto: editingProduct.images?.[0] || editingProduct.imageUrl || "",
        backPhoto: editingProduct.images?.[1] || "",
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
        batchNo: makeDefaultLotNo(),
        receivedDate: new Date().toISOString().split("T")[0],
        isFastExpirable: false,
        clearanceDiscountPrice: "",
        catalogSkuId: null,
        frontPhoto: "",
        backPhoto: "",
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
    const gs1 = parseGs1Barcode(val);
    const lookupCode = gs1?.lookupBarcode || val;
    const updated = { ...formData, barcode: lookupCode };
    const gs1Parts = [];

    if (gs1) {
      if (gs1.batchNo) {
        updated.batchNo = gs1.batchNo;
        gs1Parts.push(`Batch ${gs1.batchNo}`);
      }
      if (gs1.expiryDate) {
        updated.expiryDate = gs1.expiryDate;
        gs1Parts.push(`Exp ${gs1.expiryDate}`);
      }
      if (gs1.mrp !== null && gs1.mrp > 0) {
        updated.sellingPrice = gs1.mrp;
        gs1Parts.push(`MRP ₹${gs1.mrp}`);
      }
    }

    const catalogHit = lookupBarcodeForInbound(lookupCode, [], "all");
    const decoded = !gs1 ? decodeBarcodeExpiry(val) : null;

    if (catalogHit.found) {
      if (!formData.name) updated.name = catalogHit.name;
      updated.category = catalogHit.category;
      updated.unit = catalogHit.unit;
      updated.purchasePrice = catalogHit.purchasePrice;
      if (!gs1?.mrp) updated.sellingPrice = catalogHit.sellingPrice;
      updated.isFastExpirable = catalogHit.isFastExpirable;
      updated.catalogSkuId = catalogHit.catalogSkuId;
      if (!updated.expiryDate && catalogHit.defaultExpiryDate) {
        updated.expiryDate = catalogHit.defaultExpiryDate;
      }
      setBarcodeFeedback({
        success: true,
        message: gs1Parts.length
          ? `${gs1.source}: ${catalogHit.name} (${gs1Parts.join(" • ")})`
          : `Matched Master Catalog: ${catalogHit.name}`,
      });
      setFormData(updated);
      return;
    }

    if (gs1 && gs1Parts.length > 0) {
      setBarcodeFeedback({
        success: true,
        message: `${gs1.source}: ${gs1Parts.join(" • ")}`,
      });
      setFormData(updated);
      // Still look up product name online using GTIN if name is blank
      if (!formData.name && /^\d{8,14}$/.test(lookupCode)) {
        const online = await lookupBarcodeOnline(lookupCode);
        if (online.found) {
          setFormData((prev) => ({
            ...prev,
            name: prev.name || online.name,
            category: online.category || prev.category,
            unit: online.unit || prev.unit,
          }));
        }
      }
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

  const handlePhotoUpload = async (slot, file) => {
    if (!file) return;
    setPhotoUploading(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 480, 0.72);
      setFormData((prev) => ({
        ...prev,
        [slot]: dataUrl,
      }));
    } catch (err) {
      console.warn("Image compression failed:", err);
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const images = [formData.frontPhoto, formData.backPhoto].filter(Boolean);
    const payload = {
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
      images,
      clearanceDiscountPrice: formData.clearanceDiscountPrice
        ? Number(formData.clearanceDiscountPrice)
        : Math.round(Number(formData.sellingPrice) * 0.88),
    };
    delete payload.frontPhoto;
    delete payload.backPhoto;

    // Contribute uploaded photos to the shared SaaS Master Photo Catalog
    // so every future shop onboarding this product gets them automatically.
    if (images.length > 0) {
      saveMasterProductPhotos(payload, images);
    }

    onSave(payload);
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
      expiryDate: prev.expiryDate || "",
    }));
    setBarcodeFeedback({
      success: true,
      message: `Auto-filled from Master Catalog (${item.category})`,
    });
    setShowNameSuggestions(false);
  };

  const expiryInfo = getExpiryStatus(formData.expiryDate);

  // Live duplicate-SKU check (matches by 8+ digit barcode or exact normalized name)
  const matchedExistingProduct = !editingProduct
    ? existingProducts.find((p) => {
        const bc = String(formData.barcode || "").replace(/[^0-9]/g, "");
        const pBc = String(p.barcode || "").replace(/[^0-9]/g, "");
        if (bc.length >= 8 && pBc && bc === pBc) return true;
        const name = String(formData.name || "").trim().toLowerCase().replace(/\s+/g, " ");
        const pName = String(p.name || "").trim().toLowerCase().replace(/\s+/g, " ");
        return Boolean(name.length >= 3 && pName === name);
      })
    : null;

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

            {/* Live Existing-SKU / Lot Banner (Prevents Duplicate Products) */}
            {matchedExistingProduct && (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-blue-950 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>
                    Already in stock: {matchedExistingProduct.name} ({matchedExistingProduct.currentStock || 0} {matchedExistingProduct.unit || "units"})
                  </span>
                </div>
                <p className="text-blue-800 leading-snug">
                  Saving will <b>add / merge a Batch/Lot</b> into this existing item (FEFO + FIFO order) — no duplicate product will be created.
                </p>
                {Array.isArray(matchedExistingProduct.batches) && matchedExistingProduct.batches.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {matchedExistingProduct.batches.slice(0, 3).map((b, i) => (
                      <span
                        key={b.id || i}
                        className="px-2 py-0.5 rounded-full bg-white border border-blue-200 text-[10px] font-semibold text-blue-900"
                      >
                        {b.batchNo || `LOT-${i + 1}`} • {b.quantity} qty{b.expiryDate ? ` • Exp ${b.expiryDate}` : ""}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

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
                  <QuickExpiryPicker
                    value={formData.expiryDate}
                    isFastExpirable={Boolean(formData.isFastExpirable)}
                    onChange={(iso) => setFormData({ ...formData, expiryDate: iso })}
                  />
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">
                      {formData.expiryDate ? "Exact batch expiry set" : "No Expiry Set (leave blank to skip)"}
                    </span>
                    {formData.expiryDate && expiryInfo.status !== "none" && (
                      <span
                        className={`px-2 py-0.5 rounded-full border ${expiryInfo.colorClass}`}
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

                  {formData.barcode.trim() && (
                    <div className="pt-2 border-t border-emerald-200/70 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-semibold">
                        <span className="text-slate-700">
                          {formData.expiryDate ? "Expiry Date" : "Add Expiry Date (not in barcode)"}
                        </span>
                        {formData.expiryDate && expiryInfo.status !== "none" && (
                          <span className={`px-2 py-0.5 rounded-full border ${expiryInfo.colorClass}`}>
                            {expiryInfo.badge}
                          </span>
                        )}
                      </div>
                      <QuickExpiryPicker
                        value={formData.expiryDate}
                        isFastExpirable={Boolean(formData.isFastExpirable)}
                        onChange={(iso) => setFormData({ ...formData, expiryDate: iso })}
                      />
                    </div>
                  )}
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

              {/* Lot / Batch No. & Received Date (FEFO + FIFO Tracking) */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-emerald-200/70">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    Lot / Batch No. <span className="font-normal text-slate-400">(auto/editable)</span>
                  </label>
                  <input
                    type="text"
                    value={formData.batchNo}
                    onChange={(e) => setFormData({ ...formData, batchNo: e.target.value })}
                    placeholder="e.g. LOT-261223-A"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] font-mono font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    Received Date <span className="font-normal text-slate-400">(FIFO order)</span>
                  </label>
                  <input
                    type="date"
                    value={formData.receivedDate}
                    onChange={(e) => setFormData({ ...formData, receivedDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-800"
                  />
                </div>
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

                  {/* Shared SaaS Product Photos (Front & Back Details) */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-700 text-[11px] flex items-center gap-1.5">
                        <ImagePlus className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Product Photos (Shared across stores)</span>
                      </span>
                      {photoUploading && (
                        <span className="text-[10px] text-emerald-600 font-semibold">
                          Compressing...
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { slot: "frontPhoto", label: "Front Pack" },
                        { slot: "backPhoto", label: "Back Details" },
                      ].map(({ slot, label }) => {
                        const preview = formData[slot];
                        return (
                          <div
                            key={slot}
                            className="relative rounded-xl border border-dashed border-slate-300 bg-slate-50 p-2 flex flex-col items-center justify-center gap-1.5 min-h-[96px]"
                          >
                            {preview ? (
                              <>
                                <img
                                  src={preview}
                                  alt={label}
                                  className="w-16 h-16 object-contain rounded-lg bg-white border border-slate-200"
                                />
                                <button
                                  type="button"
                                  onClick={() => setFormData((prev) => ({ ...prev, [slot]: "" }))}
                                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                                  aria-label={`Remove ${label}`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                                <span className="text-[10px] font-semibold text-emerald-700">
                                  {label}
                                </span>
                              </>
                            ) : (
                              <label className="w-full h-full flex flex-col items-center justify-center gap-1 cursor-pointer text-slate-500 hover:text-emerald-700">
                                <Camera className="w-4 h-4" />
                                <span className="text-[10px] font-bold">{label}</span>
                                <span className="text-[9px] text-slate-400">Snap or Upload</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    handlePhotoUpload(slot, e.target.files?.[0]);
                                    e.target.value = "";
                                  }}
                                  className="hidden"
                                />
                              </label>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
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
              {editingProduct
                ? "Update Product"
                : matchedExistingProduct
                ? "Add Batch / Lot"
                : "Save Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
