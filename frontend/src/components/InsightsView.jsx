import React from "react";
import {
  Sparkles,
  AlertTriangle,
  TrendingUp,
  ShoppingCart,
  IndianRupee,
  ShieldAlert,
  ArrowRight,
  Layers,
  CheckCircle2,
  Languages,
} from "lucide-react";

export default function InsightsView({
  insights,
  predictions,
  setActiveTab,
  hinglishMode,
  setHinglishMode,
}) {
  const getInsightIcon = (type) => {
    switch (type) {
      case "critical":
        return <ShieldAlert className="w-5 h-5 text-rose-600" />;
      case "warning":
        return <AlertTriangle className="w-5 h-5 text-amber-600" />;
      case "growth":
        return <TrendingUp className="w-5 h-5 text-teal-600" />;
      case "action":
        return <ShoppingCart className="w-5 h-5 text-emerald-600" />;
      case "info":
        return <IndianRupee className="w-5 h-5 text-purple-600" />;
      default:
        return <Sparkles className="w-5 h-5 text-emerald-600" />;
    }
  };

  const getCardBorder = (type) => {
    switch (type) {
      case "critical":
        return "border-rose-200 bg-rose-50/20";
      case "warning":
        return "border-amber-200 bg-amber-50/20";
      case "growth":
        return "border-teal-200 bg-teal-50/20";
      case "action":
        return "border-emerald-200 bg-emerald-50/20";
      case "info":
        return "border-purple-200 bg-purple-50/20";
      default:
        return "border-slate-200 bg-white";
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Kirana Smart Insights</h2>
          </div>
          <p className="text-xs text-slate-500">
            Actionable store intelligence explained in simple, human language
          </p>
          {hinglishMode && (
            <p className="text-xs text-amber-700 font-medium mt-0.5">
              दुकान की महत्वपूर्ण सलाह: किस सामान में कमी है और कहाँ तेजी से बिक्री हो रही है।
            </p>
          )}
        </div>

        {/* Hindi Language Helper Toggle */}
        <button
          onClick={() => setHinglishMode(!hinglishMode)}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
            hinglishMode
              ? "bg-amber-100 text-amber-900 border-amber-300 shadow-xs"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Languages className="w-4 h-4 text-amber-600" />
          <span>{hinglishMode ? "हिंदी सलाह चालू (Active)" : "Show Hindi Explanations"}</span>
        </button>
      </div>

      {/* Featured Big Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((item) => (
          <div
            key={item.id}
            className={`p-5 rounded-2xl border transition-all shadow-xs hover:shadow-md ${getCardBorder(
              item.type
            )}`}
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-white shadow-xs">
                  {getInsightIcon(item.type)}
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  {item.badge}
                </span>
              </div>
            </div>

            <h3 className="text-base font-bold text-slate-900 mt-2 leading-snug">
              {item.title}
            </h3>

            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {item.description}
            </p>

            {hinglishMode && item.hindiNote && (
              <div className="mt-3 p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs font-medium text-amber-900 flex items-start gap-2">
                <span>💡</span>
                <span>{item.hindiNote}</span>
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between">
              <span className="text-[10px] text-slate-400">Calculated from past 30 days data</span>
              <button
                onClick={() => {
                  if (item.actionFilter === "restock" || item.actionFilter === "delivery-risk") {
                    setActiveTab("restock");
                  } else if (item.actionFilter === "sales") {
                    setActiveTab("sales");
                  } else {
                    setActiveTab("inventory");
                  }
                }}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 transition-colors"
              >
                <span>{item.actionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Kirana Best Practices Guide Box */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-xs">
        <div className="max-w-3xl space-y-3">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500 text-white">
              Shopkeeper Handbook
            </span>
            <span className="text-xs text-slate-400">Rules of Thumb for Indian Retail</span>
          </div>
          <h4 className="text-base font-bold">
            How to maximize Kirana profit while keeping 0% stockouts:
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs text-slate-300">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="font-bold text-emerald-400 mb-1">1. Respect Supplier Lead Time</div>
              <p>Always order before stock drops below (Daily Sales × Supplier Delivery Days). Otherwise you will run out before arrival.</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="font-bold text-teal-400 mb-1">2. Keep 14 Days Working Cycle</div>
              <p>Ordering for 14 days protects cash flow without cluttering physical shop shelves or locking capital in unsold goods.</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="font-bold text-purple-400 mb-1">3. Clear Slow Movers</div>
              <p>If an item has &gt;45 days stock, do not order more until stock falls below 15 days to free up cash for fast movers.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
