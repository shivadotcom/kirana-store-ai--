import React, { useState, useMemo, useEffect } from "react";
import {
  Store,
  RotateCcw,
  Download,
  Upload,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Languages,
  Globe,
  ChevronDown,
  ChevronUp,
  Truck,
  Copy,
  Check,
  MessageSquare,
  ExternalLink,
  QrCode,
  LogOut,
  AlertTriangle,
  Pencil,
  Link2,
  MapPin,
  Clock,
  PauseCircle,
  EyeOff,
} from "lucide-react";
import { importBackupJSON } from "../utils/storage";
import { INDIAN_LANGUAGES } from "../utils/i18n";

const STORE_LINK_TOKEN = "__STORE_LINK__";

function buildPromoStrings({
  lang,
  storeName,
  freeDeliveryEnabled,
  radiusMeters,
  minAmount,
  storefrontUrl,
  phone,
  forDisplay = false,
}) {
  const cleanName = (storeName || "").trim() || "Our Store";
  const cleanPhone = (phone || "").trim();
  const radiusNum = Number(radiusMeters) || 0;
  const minNum = Number(minAmount) || 0;
  const linkValue = forDisplay ? STORE_LINK_TOKEN : storefrontUrl;

  const copy = {
    hi: {
      orderIntro: "ऑनलाइन किराना ऑर्डर करें!",
      freeDelivery: (r) => `${r}m के अंदर FREE डिलीवरी`,
      minOrder: (m) => `न्यूनतम ऑर्डर: ₹${m}`,
      orderHere: "यहाँ ऑर्डर करें:",
      whatsapp: "WhatsApp:",
    },
    hinglish: {
      orderIntro: "Online groceries order karein!",
      freeDelivery: (r) => `${r}m ke andar FREE delivery`,
      minOrder: (m) => `Minimum order: ₹${m}`,
      orderHere: "Yahan order karein:",
      whatsapp: "WhatsApp:",
    },
    gu: {
      orderIntro: "ઓનલાઈન કરિયાણું ઓર્ડર કરો!",
      freeDelivery: (r) => `${r}m ની અંદર FREE ડિલિવરી`,
      minOrder: (m) => `ન્યૂનતમ ઓર્ડર: ₹${m}`,
      orderHere: "અહીં ઓર્ડર કરો:",
      whatsapp: "WhatsApp:",
    },
    mr: {
      orderIntro: "ऑनलाइन किराणा ऑर्डर करा!",
      freeDelivery: (r) => `${r}m मध्ये FREE डिलिव्हरी`,
      minOrder: (m) => `किमान ऑर्डर: ₹${m}`,
      orderHere: "येथे ऑर्डर करा:",
      whatsapp: "WhatsApp:",
    },
    en: {
      orderIntro: "Order groceries online!",
      freeDelivery: (r) => `FREE delivery within ${r}m`,
      minOrder: (m) => `Minimum order: ₹${m}`,
      orderHere: "Order here:",
      whatsapp: "WhatsApp:",
    },
  };

  const tCopy = copy[lang] || copy.en;
  const lines = [`🏪 *${cleanName}*`, "", `🛒 ${tCopy.orderIntro}`];

  const benefitLines = [];
  if (freeDeliveryEnabled && radiusNum > 0) {
    benefitLines.push(`🚚 ${tCopy.freeDelivery(radiusNum)}`);
  }
  if (minNum > 0) {
    benefitLines.push(`💰 ${tCopy.minOrder(minNum)}`);
  }
  if (benefitLines.length > 0) {
    lines.push("", ...benefitLines);
  }

  if (storefrontUrl) {
    lines.push("", `📲 ${tCopy.orderHere}`, linkValue);
  }
  if (cleanPhone) {
    lines.push("", `💬 ${tCopy.whatsapp} ${cleanPhone}`);
  }

  return lines.join("\n");
}

function getCompactStoreLinkLabel(url) {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    const shopId = parsed.searchParams.get("shop");
    if (shopId) {
      const shortId =
        shopId.length > 10 ? `${shopId.slice(0, 6)}...${shopId.slice(-4)}` : shopId;
      return `${parsed.host}/?shop=${shortId}`;
    }
    return `${parsed.host}${parsed.pathname}`;
  } catch {
    return url.length > 36 ? `${url.slice(0, 24)}...${url.slice(-8)}` : url;
  }
}

export default function SettingsView({
  profile,
  userUid = "",
  onSaveProfile,
  onResetSampleData,
  onClearAllData,
  onLogout,
  productsCount,
  salesCount,
  currentLanguage = "en",
  onSelectLanguage,
  t = (key) => key,
}) {
  const [formData, setFormData] = useState({
    freeDeliveryEnabled: true,
    freeDeliveryRadiusMeters: 500,
    freeDeliveryMinAmount: 200,
    deliveryTimeMinutes: 15,
    smallOrderDeliveryFee: 30,
    smallOrderHandlingFee: 5,
    storeLat: "",
    storeLng: "",
    hideOutOfStockOnline: false,
    storeClosedEnabled: false,
    storeClosedMessage: "",
    storeReopenNote: "",
    ownerPin: "1234",
    staffPin: "",
    riderPin: "",
    ...profile,
  });
  const [locatingShop, setLocatingShop] = useState(false);
  const [locationMsg, setLocationMsg] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [importStatus, setImportStatus] = useState(null);
  const [showAllLanguages, setShowAllLanguages] = useState(false);
  const [copiedPromo, setCopiedPromo] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isEditingPromo, setIsEditingPromo] = useState(false);
  const [customPromoMessage, setCustomPromoMessage] = useState("");
  const [downloadingQr, setDownloadingQr] = useState(false);

  const storefrontUrl = userUid ? `${window.location.origin}/?shop=${userUid}` : "";
  const compactStoreLink = useMemo(
    () => getCompactStoreLinkLabel(storefrontUrl),
    [storefrontUrl]
  );
  const qrImageUrl = storefrontUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(storefrontUrl)}`
    : "";

  const generatedPromoDisplay = useMemo(
    () =>
      buildPromoStrings({
        lang: currentLanguage,
        storeName: formData.storeName,
        freeDeliveryEnabled: Boolean(formData.freeDeliveryEnabled),
        radiusMeters: formData.freeDeliveryRadiusMeters,
        minAmount: formData.freeDeliveryMinAmount,
        storefrontUrl,
        phone: formData.phone,
        forDisplay: true,
      }),
    [
      currentLanguage,
      formData.storeName,
      formData.freeDeliveryEnabled,
      formData.freeDeliveryRadiusMeters,
      formData.freeDeliveryMinAmount,
      storefrontUrl,
      formData.phone,
    ]
  );

  const generatedPromoFull = useMemo(
    () =>
      buildPromoStrings({
        lang: currentLanguage,
        storeName: formData.storeName,
        freeDeliveryEnabled: Boolean(formData.freeDeliveryEnabled),
        radiusMeters: formData.freeDeliveryRadiusMeters,
        minAmount: formData.freeDeliveryMinAmount,
        storefrontUrl,
        phone: formData.phone,
        forDisplay: false,
      }),
    [
      currentLanguage,
      formData.storeName,
      formData.freeDeliveryEnabled,
      formData.freeDeliveryRadiusMeters,
      formData.freeDeliveryMinAmount,
      storefrontUrl,
      formData.phone,
    ]
  );

  useEffect(() => {
    if (!isEditingPromo) {
      setCustomPromoMessage(generatedPromoFull);
    }
  }, [generatedPromoFull, isEditingPromo]);

  const activePromoFullText = useMemo(() => {
    if (customPromoMessage && customPromoMessage.trim().length > 0) {
      return customPromoMessage;
    }
    return generatedPromoFull;
  }, [customPromoMessage, generatedPromoFull]);

  const handleCopyLink = async () => {
    if (!storefrontUrl) return;
    try {
      await navigator.clipboard.writeText(storefrontUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (_) {}
  };

  const handleCopyPromo = async () => {
    try {
      await navigator.clipboard.writeText(activePromoFullText);
      setCopiedPromo(true);
      setTimeout(() => setCopiedPromo(false), 2000);
    } catch (_) {}
  };

  const handleDownloadQr = async () => {
    if (!qrImageUrl) return;
    setDownloadingQr(true);
    try {
      const response = await fetch(qrImageUrl);
      if (!response.ok) throw new Error("Failed to fetch QR");
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      const slug = (formData.storeName || "kiranastock")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      a.download = `${slug || "kiranastock"}-store-qr.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (_) {
      window.open(qrImageUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingQr(false);
    }
  };

  // Show top 7 popular languages by default (ensuring selected language is always visible)
  const displayedLanguages = useMemo(() => {
    if (showAllLanguages) return INDIAN_LANGUAGES;
    const initialBatch = INDIAN_LANGUAGES.slice(0, 7);
    if (!initialBatch.some((l) => l.code === currentLanguage)) {
      const activeObj = INDIAN_LANGUAGES.find((l) => l.code === currentLanguage);
      if (activeObj) {
        return [...initialBatch.slice(0, 6), activeObj];
      }
    }
    return initialBatch;
  }, [showAllLanguages, currentLanguage]);

  const handleCaptureShopLocation = () => {
    if (!navigator.geolocation) {
      setLocationMsg("Geolocation is not supported on this device.");
      return;
    }
    setLocatingShop(true);
    setLocationMsg("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setFormData((prev) => ({ ...prev, storeLat: lat, storeLng: lng }));
        setLocationMsg(`Pinned shop location (${lat}, ${lng}) — click Save Profile Settings.`);
        setLocatingShop(false);
      },
      () => {
        setLocationMsg("Location permission denied. Allow location access to pin your shop.");
        setLocatingShop(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveProfile(formData);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleExportBackup = () => {
    const json = JSON.stringify(
      {
        profile: formData,
        exportDate: new Date().toISOString(),
        productsCount,
        salesCount,
      },
      null,
      2
    );
    const fileContent = localStorage.getItem("kiranastock_products_v1")
      ? JSON.stringify(
          {
            version: "1.0",
            exportDate: new Date().toISOString(),
            profile: formData,
            products: JSON.parse(localStorage.getItem("kiranastock_products_v1") || "[]"),
            sales: JSON.parse(localStorage.getItem("kiranastock_sales_v1") || "[]"),
            orders: JSON.parse(localStorage.getItem("kiranastock_orders_v1") || "[]"),
          },
          null,
          2
        )
      : json;

    const filename = `kiranastock_backup_${new Date().toISOString().split("T")[0]}.json`;
    const blob = new Blob([fileContent], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result;
        const res = importBackupJSON(content);
        if (res.success) {
          setImportStatus({
            success: true,
            message: `Successfully restored ${res.count} products! Reloading...`,
          });
          setTimeout(() => window.location.reload(), 1500);
        } else {
          setImportStatus({ success: false, message: res.error });
        }
      } catch (err) {
        setImportStatus({ success: false, message: "Invalid JSON backup file." });
      }
    };
    reader.readAsText(file);
  };

  const isCustomEdited =
    customPromoMessage.trim().length > 0 && customPromoMessage !== generatedPromoFull;

  return (
    <div className="w-full max-w-4xl min-w-0 space-y-5 sm:space-y-6 pb-6">
      {/* Top Header */}
      <div className="min-w-0">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 break-words">
          {t("settingsTitle")}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 break-words">
          Configure store identity, delivery offers, and preferred Indian language.
        </p>
      </div>

      {/* 1. Indian Languages Selector Section */}
      <section className="w-full min-w-0 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100 min-w-0">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800 shrink-0">
              <Languages className="w-5 h-5 text-emerald-700" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 break-words">
                {t("appLanguage")}
              </h3>
              <p className="text-xs text-slate-500 break-words">
                {t("appLanguageSubtitle")}
              </p>
            </div>
          </div>
          <span className="self-start sm:self-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 max-w-full">
            <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">14 Indian Languages</span>
          </span>
        </div>

        {/* Languages Grid: Strict 2 columns on mobile, scaling cleanly on tablet/desktop */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 items-stretch">
          {displayedLanguages.map((lang) => {
            const isSelected = currentLanguage === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onSelectLanguage && onSelectLanguage(lang.code)}
                className={`h-full min-h-[92px] min-w-0 w-full flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all duration-200 active:scale-[0.98] cursor-pointer relative ${
                  isSelected
                    ? "bg-emerald-50/90 border-emerald-500 text-emerald-950 font-bold shadow-xs ring-1 ring-emerald-400/60"
                    : "bg-slate-50/70 border-slate-200/90 text-slate-700 hover:bg-slate-100/80 hover:border-slate-300 font-medium"
                }`}
              >
                {isSelected && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute top-2 right-2 shrink-0" />
                )}
                <span className="text-base sm:text-lg font-bold leading-snug break-words max-w-full px-1">
                  {lang.nativeName}
                </span>
                <span className="text-[11px] text-slate-600 font-medium mt-0.5 leading-tight break-words max-w-full">
                  {lang.name}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5 leading-tight break-words max-w-full px-1">
                  {lang.region}
                </span>
              </button>
            );
          })}
        </div>

        {/* Show More / Show Less Toggle Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-100 min-w-0">
          <span className="text-[11px] text-slate-500 break-words">
            {showAllLanguages
              ? "Showing all 14 Indian languages"
              : `Showing ${displayedLanguages.length} of ${INDIAN_LANGUAGES.length} languages`}
          </span>
          <button
            type="button"
            onClick={() => setShowAllLanguages(!showAllLanguages)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer"
          >
            <span>
              {showAllLanguages
                ? "Show Less"
                : `Show All ${INDIAN_LANGUAGES.length} Languages`}
            </span>
            {showAllLanguages ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>
        </div>
      </section>

      {/* 2. Store Profile Form */}
      <section className="w-full min-w-0 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100 min-w-0">
          <Store className="w-5 h-5 text-emerald-600 shrink-0" />
          <h3 className="text-sm sm:text-base font-bold text-slate-900 break-words">
            {t("storeProfile")}
          </h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 w-full min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Store Name
              </label>
              <input
                type="text"
                required
                value={formData.storeName}
                onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
                className="w-full min-w-0 px-3 py-2.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Owner Name
              </label>
              <input
                type="text"
                required
                value={formData.ownerName}
                onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                className="w-full min-w-0 px-3 py-2.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Store Phone / WhatsApp
              </label>
              <input
                type="text"
                inputMode="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full min-w-0 px-3 py-2.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Restock Coverage
              </label>
              <select
                value={formData.targetStockDays}
                onChange={(e) =>
                  setFormData({ ...formData, targetStockDays: Number(e.target.value) })
                }
                className="w-full min-w-0 px-3 py-2.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-700"
              >
                <option value={7}>7 Days (Weekly Turnover)</option>
                <option value={14}>14 Days (Recommended for Kirana)</option>
                <option value={21}>21 Days (3 Weeks Buffer)</option>
                <option value={30}>30 Days (Monthly Bulk)</option>
              </select>
            </div>
          </div>

          <div className="min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Shop Address &amp; Market
            </label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full min-w-0 px-3 py-2.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Owner Anti-Theft Security PIN & Optional Staff/Rider PINs */}
          <div className="w-full min-w-0 p-3.5 sm:p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="break-words">Owner Security PIN</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5 break-words">
                  Required before editing/voiding bills or unlocking Owner mode. Change default <code>1234</code> before enabling Staff or Rider mode.
                </p>
              </div>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={formData.ownerPin ?? "1234"}
                onChange={(e) =>
                  setFormData({ ...formData, ownerPin: e.target.value.replace(/[^0-9]/g, "") })
                }
                placeholder="4-digit PIN"
                className="w-full sm:w-32 px-3 py-2.5 text-sm sm:text-xs font-bold tracking-widest text-center bg-white border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 shrink-0"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5 border-t border-amber-200/70">
              <div className="min-w-0">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Staff / Counter PIN (Optional)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={formData.staffPin ?? ""}
                  onChange={(e) =>
                    setFormData({ ...formData, staffPin: e.target.value.replace(/[^0-9]/g, "") })
                  }
                  placeholder="Optional 4-digit PIN"
                  className="w-full px-3 py-2 text-xs font-bold tracking-widest text-center bg-white border border-amber-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Delivery Boy PIN (Optional)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={formData.riderPin ?? ""}
                  onChange={(e) =>
                    setFormData({ ...formData, riderPin: e.target.value.replace(/[^0-9]/g, "") })
                  }
                  placeholder="Optional 4-digit PIN"
                  className="w-full px-3 py-2 text-xs font-bold tracking-widest text-center bg-white border border-amber-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Free Local Delivery Configuration */}
          <div className="w-full min-w-0 p-3.5 sm:p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3">
            <div className="flex items-start sm:items-center justify-between gap-3 min-w-0">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <Truck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 break-words">
                    Free Local Delivery
                  </div>
                  <div className="text-[11px] text-slate-600 break-words">
                    Offer free delivery to nearby customers with ₹0 messaging fee.
                  </div>
                </div>
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 cursor-pointer shrink-0 pt-0.5 sm:pt-0">
                <input
                  type="checkbox"
                  checked={Boolean(formData.freeDeliveryEnabled)}
                  onChange={(e) =>
                    setFormData({ ...formData, freeDeliveryEnabled: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Active</span>
              </label>
            </div>

            {formData.freeDeliveryEnabled && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Delivery Radius (Meters)
                    </label>
                    <input
                      type="number"
                      min="100"
                      max="10000"
                      value={formData.freeDeliveryRadiusMeters}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          freeDeliveryRadiusMeters: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full min-w-0 px-3 py-2.5 text-sm sm:text-xs bg-white border border-emerald-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Minimum Order Amount for Free Delivery (₹)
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
                      className="w-full min-w-0 px-3 py-2.5 text-sm sm:text-xs bg-white border border-emerald-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Committed Delivery Time (Minutes)</span>
                    </label>
                    <input
                      type="number"
                      min="5"
                      max="180"
                      value={formData.deliveryTimeMinutes ?? 15}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          deliveryTimeMinutes: Math.max(5, Number(e.target.value) || 15),
                        })
                      }
                      className="w-full min-w-0 px-3 py-2.5 text-sm sm:text-xs bg-white border border-emerald-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 min-w-0">
                    <div className="min-w-0">
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1 truncate">
                        Delivery Fee (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={formData.smallOrderDeliveryFee ?? 30}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            smallOrderDeliveryFee: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-w-0 px-3 py-2.5 text-sm sm:text-xs bg-white border border-emerald-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1 truncate">
                        Handling Fee (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={formData.smallOrderHandlingFee ?? 5}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            smallOrderHandlingFee: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-w-0 px-3 py-2.5 text-sm sm:text-xs bg-white border border-emerald-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Shop GPS Pin for Distance Verification (₹0 API cost) */}
                <div className="p-3 rounded-xl bg-white border border-emerald-200 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>Shop GPS Location Pin (For Distance Check)</span>
                      </div>
                      <p className="text-[10px] text-slate-500">
                        Prevents orders from outside your {formData.freeDeliveryRadiusMeters || 500}m radius using free GPS math (₹0 Google Maps API cost).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCaptureShopLocation}
                      disabled={locatingShop}
                      className="w-full sm:w-auto px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{locatingShop ? "Locating..." : "Use Current Shop Location"}</span>
                    </button>
                  </div>

                  {(formData.storeLat !== "" || formData.storeLng !== "") && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="px-2 py-1 rounded-md bg-slate-100 font-mono text-slate-700">
                        {formData.storeLat}, {formData.storeLng}
                      </span>
                      <a
                        href={`https://www.google.com/maps?q=${formData.storeLat},${formData.storeLng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline font-semibold inline-flex items-center gap-1"
                      >
                        <span>View on Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                  {locationMsg && (
                    <div className="text-[11px] font-medium text-emerald-700">{locationMsg}</div>
                  )}
                </div>

                {/* Hide Out-of-Stock Items Toggle */}
                <div className="p-3 rounded-xl bg-white border border-emerald-200 flex items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2 min-w-0">
                    <EyeOff className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-900">
                        Hide Out-of-Stock Items from Online Store
                      </div>
                      <p className="text-[10px] text-slate-500">
                        When off, customers see an "Out of Stock" badge with a "Notify Me" button.
                      </p>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.hideOutOfStockOnline)}
                      onChange={(e) =>
                        setFormData({ ...formData, hideOutOfStockOnline: e.target.checked })
                      }
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Hide</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Store Vacation / Holiday / Closed Today Mode */}
          <div className="w-full min-w-0 p-3.5 sm:p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
            <div className="flex items-start sm:items-center justify-between gap-3 min-w-0">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <PauseCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">
                    Shop Closed / Vacation Mode
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Show a friendly holiday or weekly-off notice on your online storefront.
                  </div>
                </div>
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={Boolean(formData.storeClosedEnabled)}
                  onChange={(e) =>
                    setFormData({ ...formData, storeClosedEnabled: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                />
                <span>Paused</span>
              </label>
            </div>

            {formData.storeClosedEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="min-w-0">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Notice Message
                  </label>
                  <input
                    type="text"
                    value={formData.storeClosedMessage || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, storeClosedMessage: e.target.value })
                    }
                    placeholder="e.g., Closed today for Diwali / Weekly off"
                    className="w-full min-w-0 px-3 py-2 text-xs bg-white border border-amber-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Reopening Note / Time
                  </label>
                  <input
                    type="text"
                    value={formData.storeReopenNote || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, storeReopenNote: e.target.value })
                    }
                    placeholder="e.g., Back tomorrow at 8:00 AM"
                    className="w-full min-w-0 px-3 py-2 text-xs bg-white border border-amber-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-2">
            <div className="min-w-0">
              {saveSuccess && (
                <span className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Settings saved successfully!</span>
                </span>
              )}
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[42px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              Save Profile Settings
            </button>
          </div>
        </form>
      </section>

      {/* 3. Promote Your Shop (Redesigned WhatsApp Sharing Card) */}
      <section className="w-full min-w-0 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 min-w-0">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 break-words">
                Promote Your Shop
              </h3>
              <p className="text-xs text-slate-500 break-words">
                Share your store with nearby customers.
              </p>
            </div>
          </div>
        </div>

        {/* Clean WhatsApp Message Preview (no raw long URL inside preview) */}
        {isEditingPromo ? (
          <div className="space-y-2 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-600">
                Customize WhatsApp Message
              </span>
              {isCustomEdited && (
                <button
                  type="button"
                  onClick={() => setCustomPromoMessage(generatedPromoFull)}
                  className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                >
                  Reset to Default
                </button>
              )}
            </div>
            <textarea
              rows={8}
              value={customPromoMessage}
              onChange={(e) => setCustomPromoMessage(e.target.value)}
              className="w-full min-w-0 p-3 text-xs sm:text-[13px] leading-relaxed bg-slate-50 border border-emerald-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
            />
            <p className="text-[11px] text-slate-500 break-words">
              Your full store link is included when copied or shared on WhatsApp.
            </p>
          </div>
        ) : (
          <div className="w-full min-w-0 rounded-2xl bg-[#f0fdf4] border border-emerald-200/80 p-4 space-y-1.5">
            {isCustomEdited ? (
              <div className="text-xs sm:text-[13px] text-slate-800 whitespace-pre-wrap break-words leading-relaxed">
                {storefrontUrl
                  ? customPromoMessage.split(storefrontUrl).map((part, idx, arr) => (
                      <React.Fragment key={idx}>
                        {part}
                        {idx < arr.length - 1 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-emerald-700 font-semibold text-[11px] align-baseline">
                            <Link2 className="w-3 h-3 shrink-0" />
                            <span>Order Online</span>
                          </span>
                        )}
                      </React.Fragment>
                    ))
                  : customPromoMessage}
              </div>
            ) : (
              <div className="text-xs sm:text-[13px] text-slate-800 whitespace-pre-wrap break-words leading-relaxed">
                {generatedPromoDisplay.split(STORE_LINK_TOKEN).map((part, idx, arr) => (
                  <React.Fragment key={idx}>
                    {part}
                    {idx < arr.length - 1 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-emerald-700 font-semibold text-[11px] align-baseline">
                        <Link2 className="w-3 h-3 shrink-0" />
                        <span>Order Online</span>
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Action Buttons: Prominent WhatsApp green + secondary outline */}
        <div className="flex flex-col sm:flex-row gap-2.5 w-full min-w-0">
          <button
            type="button"
            onClick={() => setIsEditingPromo((prev) => !prev)}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:scale-[0.98] text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 shrink-0" />
            <span>{isEditingPromo ? "Done Editing" : "Edit Message"}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyPromo}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:scale-[0.98] text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            {copiedPromo ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>Copy Message</span>
              </>
            )}
          </button>

          <a
            href={`https://wa.me/?text=${encodeURIComponent(activePromoFullText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-all"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>Share on WhatsApp</span>
          </a>
        </div>
      </section>

      {/* 4. Customer Ordering (Separate Responsive Card with Store Link & Centered QR) */}
      <section className="w-full min-w-0 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-6 space-y-4">
        <div className="flex items-start gap-2.5 pb-3 border-b border-slate-100 min-w-0">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600 shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 break-words">
              Customer Ordering
            </h3>
            <p className="text-xs text-slate-500 break-words">
              Customers can scan or open your store link to order.
            </p>
          </div>
        </div>

        {storefrontUrl ? (
          <div className="flex flex-col md:flex-row md:items-center gap-5 w-full min-w-0">
            {/* Link preview + stacked buttons */}
            <div className="flex-1 min-w-0 space-y-3">
              <div className="w-full min-w-0 flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden">
                <Link2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span
                  className="text-xs font-medium text-slate-700 truncate min-w-0 flex-1"
                  title={storefrontUrl}
                >
                  {compactStoreLink}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 w-full min-w-0">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:scale-[0.98] text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Link Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>Copy Store Link</span>
                    </>
                  )}
                </button>

                <a
                  href={storefrontUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all"
                >
                  <span>Preview Customer Store</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            </div>

            {/* Centered QR Code & Download Button */}
            <div className="flex flex-col items-center justify-center gap-2.5 shrink-0 w-full md:w-auto pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
              <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-center">
                <img
                  src={qrImageUrl}
                  alt="Customer Ordering QR Code"
                  className="w-36 h-36 sm:w-32 sm:h-32 rounded-lg object-contain"
                />
              </div>
              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={downloadingQr}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 active:scale-[0.98] text-emerald-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>{downloadingQr ? "Downloading..." : "Download QR Code"}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 break-words">
            Sign in to your store account to generate your unique customer ordering link and QR code.
          </div>
        )}
      </section>

      {/* 5. Data Management & Backup */}
      <section className="w-full min-w-0 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 min-w-0">
          <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
          <h3 className="text-sm sm:text-base font-bold text-slate-900 break-words">
            Local Data &amp; Backup Controls
          </h3>
        </div>

        <p className="text-xs text-slate-500 break-words">
          All your inventory and sales data is backed up safely. Export or restore a JSON snapshot anytime.
        </p>

        {importStatus && (
          <div
            className={`p-3 rounded-xl text-xs flex items-center gap-2 break-words ${
              importStatus.success
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-rose-50 text-rose-800 border border-rose-200"
            }`}
          >
            {importStatus.success ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="min-w-0 break-words">{importStatus.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={handleExportBackup}
            className="w-full min-h-[42px] flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-500 shrink-0" />
            <span>Export Backup File (JSON)</span>
          </button>

          <label className="w-full min-h-[42px] flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 transition-colors cursor-pointer">
            <Upload className="w-4 h-4 text-slate-500 shrink-0" />
            <span>Restore Backup File (JSON)</span>
            <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
          </label>
        </div>
      </section>

      {/* 6. Danger Zone: Reset, Clear Data & Logout */}
      <section className="w-full min-w-0 bg-rose-50/40 rounded-2xl border border-rose-200 shadow-xs p-4 sm:p-6 space-y-4">
        <div className="flex items-start gap-2 pb-3 border-b border-rose-200/70 min-w-0">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-rose-950 break-words">
              Danger Zone
            </h3>
            <p className="text-[11px] text-rose-700 break-words">
              Reset sample inventory, wipe store records, or sign out to the landing page.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onResetSampleData}
              className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Reset to Realistic Sample Data</span>
            </button>

            <button
              type="button"
              onClick={onClearAllData}
              className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Clear All Data</span>
            </button>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Log Out &amp; Go to Landing Page</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
