import React, { useState, useEffect, useMemo } from "react";
import {
  Store,
  Truck,
  Package,
  MapPin,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  X,
  Plus,
  Sparkles,
  Clock,
} from "lucide-react";
import { MASTER_CATALOG_SKUS } from "../data/masterCatalog";
import { formatINR } from "../utils/calculator";

const QUICK_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "hinglish", label: "Hinglish" },
  { code: "gu", label: "ગુજરાતી" },
  { code: "mr", label: "मराठी" },
];

const STARTER_BARCODE_PICKS = [
  "8901262260107", // Amul Gold Milk
  "8901719112515", // Parle-G
  "8901725121211", // Aashirvaad Atta
  "8901058852445", // Maggi
  "8901030011012", // Tata Salt
  "8901262010016", // Amul Taaza / Dairy
  "8901030691010", // Lux Soap
  "8901786101016", // Everest Masala
  "8901030612015", // Vim Gel
  "8901233021010", // Dairy Milk
];

export default function ShopOnboardingModal({
  open,
  onClose,
  profile = {},
  products = [],
  currentLanguage = "en",
  onSelectLanguage,
  onSaveProfile,
  onQuickAddCatalogProduct,
  onOpenCustomAddProduct,
  onComplete,
}) {
  const [step, setStep] = useState(1); // 1: Shop Info | 2: Delivery Setup | 3: First 5 Stocks
  const [formData, setFormData] = useState({
    storeName: profile.storeName || "",
    ownerName: profile.ownerName || "",
    phone: profile.phone || "",
    address: profile.address || "",
    freeDeliveryEnabled: profile.freeDeliveryEnabled ?? true,
    freeDeliveryRadiusMeters: profile.freeDeliveryRadiusMeters ?? 500,
    freeDeliveryMinAmount: profile.freeDeliveryMinAmount ?? 200,
    deliveryTimeMinutes: profile.deliveryTimeMinutes ?? 15,
    smallOrderDeliveryFee: profile.smallOrderDeliveryFee ?? 30,
    smallOrderHandlingFee: profile.smallOrderHandlingFee ?? 5,
    storeLat: profile.storeLat ?? "",
    storeLng: profile.storeLng ?? "",
  });
  const [locating, setLocating] = useState(false);
  const [locMsg, setLocMsg] = useState("");
  const [addedIds, setAddedIds] = useState({});

  useEffect(() => {
    if (open) {
      setStep(1);
      setFormData({
        storeName: profile.storeName || "",
        ownerName: profile.ownerName || "",
        phone: profile.phone || "",
        address: profile.address || "",
        freeDeliveryEnabled: profile.freeDeliveryEnabled ?? true,
        freeDeliveryRadiusMeters: profile.freeDeliveryRadiusMeters ?? 500,
        freeDeliveryMinAmount: profile.freeDeliveryMinAmount ?? 200,
        deliveryTimeMinutes: profile.deliveryTimeMinutes ?? 15,
        smallOrderDeliveryFee: profile.smallOrderDeliveryFee ?? 30,
        smallOrderHandlingFee: profile.smallOrderHandlingFee ?? 5,
        storeLat: profile.storeLat ?? "",
        storeLng: profile.storeLng ?? "",
      });
      setLocMsg("");
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const quickPickItems = useMemo(() => {
    const picked = [];
    STARTER_BARCODE_PICKS.forEach((bc) => {
      const found = MASTER_CATALOG_SKUS.find((s) => s.barcode === bc);
      if (found) picked.push(found);
    });
    if (picked.length < 10) {
      MASTER_CATALOG_SKUS.forEach((s) => {
        if (picked.length < 10 && !picked.some((p) => p.catalogSkuId === s.catalogSkuId)) {
          picked.push(s);
        }
      });
    }
    return picked;
  }, []);

  if (!open) return null;

  const currentCount = products.length;
  const targetCount = 5;
  const progressPct = Math.min(100, Math.round((currentCount / targetCount) * 100));
  const goalReached = currentCount >= targetCount;

  const handlePinLocation = () => {
    if (!navigator.geolocation) {
      setLocMsg("Geolocation is not supported on this device.");
      return;
    }
    setLocating(true);
    setLocMsg("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setFormData((prev) => ({ ...prev, storeLat: lat, storeLng: lng }));
        setLocMsg(`Shop pinned (${lat}, ${lng}) ✓`);
        setLocating(false);
      },
      () => {
        setLocMsg("Location denied — you can pin your shop anytime in Settings.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleNextFromStep1 = (e) => {
    e.preventDefault();
    onSaveProfile({ ...profile, ...formData });
    setStep(2);
  };

  const handleNextFromStep2 = (e) => {
    e.preventDefault();
    onSaveProfile({ ...profile, ...formData });
    setStep(3);
  };

  const handleQuickAdd = (sku) => {
    if (addedIds[sku.catalogSkuId]) return;
    onQuickAddCatalogProduct(sku);
    setAddedIds((prev) => ({ ...prev, [sku.catalogSkuId]: true }));
  };

  const handleFinish = () => {
    onSaveProfile({
      ...profile,
      ...formData,
      onboardingCompleted: true,
    });
    if (onComplete) onComplete();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/65 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-700 to-teal-600 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider bg-white/15 px-2.5 py-0.5 rounded-full mb-1.5">
              <Sparkles className="w-3 h-3" />
              <span>Quick Setup • Step {step} of 3</span>
            </div>
            <h2 className="text-base sm:text-lg font-black leading-tight">
              {step === 1
                ? "Set Up Your Kirana Shop"
                : step === 2
                  ? "Delivery & Store Pin"
                  : "Add Your First 5 Stocks"}
            </h2>
            <p className="text-[11px] text-emerald-100 mt-0.5">
              {step === 1
                ? "Collect your store details once for WhatsApp orders & bills."
                : step === 2
                  ? "Configure free delivery radius, fees & committed time."
                  : "Start selling online & in-store right away — add 5 popular items!"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Skip setup for now"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator Bar */}
        <div className="grid grid-cols-3 bg-slate-100 h-1.5 shrink-0">
          <div className={`transition-all ${step >= 1 ? "bg-emerald-600" : ""}`} />
          <div className={`transition-all ${step >= 2 ? "bg-emerald-600" : ""}`} />
          <div className={`transition-all ${step >= 3 ? "bg-emerald-600" : ""}`} />
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 text-xs">
          {/* STEP 1: Shop Identity */}
          {step === 1 && (
            <form onSubmit={handleNextFromStep1} className="space-y-3.5">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Shop Name *</label>
                <input
                  type="text"
                  required
                  value={formData.storeName}
                  onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
                  placeholder="e.g., Sharma General Store"
                  className="w-full px-3 py-2.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Owner Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.ownerName}
                    onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                    placeholder="e.g., Rajesh Sharma"
                    className="w-full px-3 py-2.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    WhatsApp / Phone *
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="10-digit mobile number"
                    className="w-full px-3 py-2.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Shop Address / Market
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="e.g., Shop 4, Main Market, Bhatar, Surat"
                  className="w-full px-3 py-2.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Preferred App Language
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => onSelectLanguage && onSelectLanguage(l.code)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                        currentLanguage === l.code
                          ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                          : "bg-slate-50 border-slate-200 text-slate-600"
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Skip for now
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Next: Delivery</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: Delivery & GPS Pin */}
          {step === 2 && (
            <form onSubmit={handleNextFromStep2} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Truck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900">Free Local Delivery</div>
                    <div className="text-[11px] text-slate-600">
                      Beat Zepto &amp; Blinkit with zero extra charge.
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(formData.freeDeliveryEnabled)}
                  onChange={(e) =>
                    setFormData({ ...formData, freeDeliveryEnabled: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-emerald-400 text-emerald-600 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Radius (Meters)
                  </label>
                  <input
                    type="number"
                    min="100"
                    value={formData.freeDeliveryRadiusMeters}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        freeDeliveryRadiusMeters: Number(e.target.value) || 500,
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Free Delivery Min (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.freeDeliveryMinAmount}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        freeDeliveryMinAmount: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-emerald-600" />
                    <span>Delivery Time (Min)</span>
                  </label>
                  <input
                    type="number"
                    min="5"
                    value={formData.deliveryTimeMinutes}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        deliveryTimeMinutes: Math.max(5, Number(e.target.value) || 15),
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 truncate">
                      Del. Fee ₹
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.smallOrderDeliveryFee}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          smallOrderDeliveryFee: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 truncate">
                      Hndl. ₹
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.smallOrderHandlingFee}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          smallOrderHandlingFee: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>
              </div>

              {/* Shop GPS Pin */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Shop GPS Pin (Optional)</span>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Used to verify customer distance automatically.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handlePinLocation}
                    disabled={locating}
                    className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                  >
                    {locating ? "Locating..." : "Pin My Shop"}
                  </button>
                </div>
                {locMsg && (
                  <div className="text-[11px] font-semibold text-emerald-700">{locMsg}</div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Next: Add 5 Stocks</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: Encourage Adding First 5 Stocks */}
          {step === 3 && (
            <div className="space-y-3.5">
              {/* 5-Stock Progress Bar */}
              <div
                className={`p-3 rounded-xl border space-y-1.5 ${
                  goalReached
                    ? "bg-emerald-50 border-emerald-300"
                    : "bg-amber-50 border-amber-200"
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className={goalReached ? "text-emerald-900" : "text-amber-950"}>
                    {goalReached
                      ? `🎉 Awesome! ${currentCount} products ready in your store`
                      : `Add ${targetCount - currentCount} more stock item${
                          targetCount - currentCount === 1 ? "" : "s"
                        } to complete setup`}
                  </span>
                  <span className="text-[11px]">
                    {Math.min(currentCount, targetCount)}/{targetCount}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-white overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      goalReached ? "bg-emerald-600" : "bg-amber-500"
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* 1-Tap Popular Indian Kirana Picks */}
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                {quickPickItems.map((sku) => {
                  const alreadyAdded =
                    addedIds[sku.catalogSkuId] ||
                    products.some(
                      (p) =>
                        (p.barcode && p.barcode === sku.barcode) ||
                        (p.name || "").toLowerCase() === sku.name.toLowerCase()
                    );
                  return (
                    <div
                      key={sku.catalogSkuId}
                      className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-slate-900 truncate">{sku.name}</div>
                        <div className="text-[10px] text-slate-500">
                          {sku.category} • MRP {formatINR(sku.defaultMrp)} • Cost{" "}
                          {formatINR(sku.defaultCost)}
                        </div>
                      </div>
                      {alreadyAdded ? (
                        <span className="px-2.5 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold inline-flex items-center gap-1 shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Added</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(sku)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Custom Product Fallback */}
              {onOpenCustomAddProduct && (
                <button
                  type="button"
                  onClick={onOpenCustomAddProduct}
                  className="w-full py-2.5 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-800 font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>+ Add Custom Product (with Barcode / Photo)</span>
                </button>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Store className="w-4 h-4" />
                  <span>Finish &amp; Open Store</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
