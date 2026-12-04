import React, { useState, useMemo } from "react";
import {
  Settings,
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
} from "lucide-react";
import { downloadFile } from "../utils/csvHelper";
import { exportBackupJSON, importBackupJSON } from "../utils/storage";
import { INDIAN_LANGUAGES } from "../utils/i18n";

export default function SettingsView({
  profile,
  onSaveProfile,
  onResetSampleData,
  onClearAllData,
  productsCount,
  salesCount,
  currentLanguage = "en",
  onSelectLanguage,
  t = (key) => key,
  hinglishMode,
}) {
  const [formData, setFormData] = useState({ ...profile });
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [importStatus, setImportStatus] = useState(null);
  const [showAllLanguages, setShowAllLanguages] = useState(false);

  // In compact mode, show top 7 primary languages (ensuring selected language is included)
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
    // Use full export from storage if possible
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
    URL.revokeObjectURL(a);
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
          setImportStatus({ success: true, message: `Successfully restored ${res.count} products! Reloading...` });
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

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Top Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900">{t("settingsTitle")}</h2>
        <p className="text-xs text-slate-500">
          Configure store identity, prediction parameters, and choose preferred Indian language
        </p>
      </div>

      {/* 1. Indian Languages Selector Section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <Languages className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                {t("appLanguage")}
              </h3>
              <p className="text-xs text-slate-500">
                {t("appLanguageSubtitle")}
              </p>
            </div>
          </div>
          <span className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <Globe className="w-3.5 h-3.5 text-emerald-600" />
            <span>14 Indian Languages (भारतीय भाषाएं)</span>
          </span>
        </div>

        {/* Languages Grid (Compact 7 or Full 14) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5 pt-1">
          {displayedLanguages.map((lang) => {
            const isSelected = currentLanguage === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onSelectLanguage && onSelectLanguage(lang.code)}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all cursor-pointer relative ${
                  isSelected
                    ? "bg-emerald-50 border-emerald-500 text-emerald-950 font-bold shadow-xs ring-2 ring-emerald-300"
                    : "bg-slate-50/70 border-slate-200/90 text-slate-700 hover:bg-slate-100 hover:border-slate-300 font-medium"
                }`}
              >
                {isSelected && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute top-1.5 right-1.5" />
                )}
                <span className="text-base sm:text-lg font-bold">{lang.nativeName}</span>
                <span className="text-[11px] text-slate-600 font-medium mt-0.5">{lang.name}</span>
                <span className="text-[9px] text-slate-400 mt-0.5 truncate max-w-full px-1">{lang.region}</span>
              </button>
            );
          })}
        </div>

        {/* Show More / Show Less Toggle Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <span className="text-[11px] text-slate-500">
            {showAllLanguages
              ? "Showing all 14 official Indian languages (सभी भाषाएं)"
              : `Showing ${displayedLanguages.length} popular languages (${INDIAN_LANGUAGES.length - displayedLanguages.length} more available)`}
          </span>
          <button
            type="button"
            onClick={() => setShowAllLanguages(!showAllLanguages)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors shadow-2xs cursor-pointer self-start sm:self-auto"
          >
            <span>
              {showAllLanguages
                ? "Show Less (कम भाषाएं)"
                : `Show More Languages (+${INDIAN_LANGUAGES.length - displayedLanguages.length} More)`}
            </span>
            {showAllLanguages ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* 2. Store Profile Form */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
          <Store className="w-5 h-5 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-900">{t("storeProfile")}</h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Store Name (दुकान का नाम)
              </label>
              <input
                type="text"
                required
                value={formData.storeName}
                onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shopkeeper / Owner Name (मालिक का नाम)
              </label>
              <input
                type="text"
                required
                value={formData.ownerName}
                onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Store Phone / WhatsApp (मोबाइल नंबर)
              </label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Restock Coverage (स्टॉक कवरेज के दिन)
              </label>
              <select
                value={formData.targetStockDays}
                onChange={(e) => setFormData({ ...formData, targetStockDays: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 text-slate-700"
              >
                <option value={7}>7 Days (Weekly Turnover)</option>
                <option value={14}>14 Days (Recommended for Kirana)</option>
                <option value={21}>21 Days (3 Weeks Buffer)</option>
                <option value={30}>30 Days (Monthly Bulk)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Shop Address & Market (दुकान का पता)
            </label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            {saveSuccess && (
              <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                Settings saved successfully!
              </span>
            )}
            <button
              type="submit"
              className="ml-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              Save Profile Settings
            </button>
          </div>
        </form>
      </div>

      {/* Data Management & Backup */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <ShieldCheck className="w-5 h-5 text-blue-600" />
          <h3 className="text-sm font-bold text-slate-900">Local Data & Backup Controls</h3>
        </div>

        <p className="text-xs text-slate-500">
          All your inventory and sales data is stored locally inside your browser's private storage. No paid cloud accounts or APIs required.
        </p>

        {importStatus && (
          <div
            className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
              importStatus.success
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-rose-50 text-rose-800 border border-rose-200"
            }`}
          >
            {importStatus.success ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{importStatus.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {/* Export Backup JSON */}
          <button
            onClick={handleExportBackup}
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export Backup File (JSON)</span>
          </button>

          {/* Import Backup JSON */}
          <label className="flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 transition-colors cursor-pointer">
            <Upload className="w-4 h-4 text-slate-500" />
            <span>Restore Backup File (JSON)</span>
            <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
          </label>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Reset to Sample Data */}
          <button
            onClick={onResetSampleData}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-amber-700" />
            <span>Reset to Realistic Sample Data</span>
          </button>

          {/* Clear All Data */}
          <button
            onClick={onClearAllData}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-medium transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear All Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
