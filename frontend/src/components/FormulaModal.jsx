import React from "react";
import { X, Calculator, CheckCircle2, AlertTriangle, Info } from "lucide-react";
import { formatINR } from "../utils/calculator";

export default function FormulaModal({ isOpen, onClose, productPrediction, targetDays = 14 }) {
  if (!isOpen || !productPrediction) return null;

  const p = productPrediction;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-5 sm:p-6 space-y-4 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-purple-100 text-purple-800">
              <Calculator className="w-5 h-5 text-purple-700" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Prediction Math Breakdown
              </h3>
              <p className="text-xs text-slate-500 font-medium">{p.productName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Product Summary banner */}
        <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
          <div>
            <span className="text-slate-400 block text-[10px]">Current Stock</span>
            <span className="font-bold text-slate-900 text-sm">
              {p.currentStock} {p.unit}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Lead Time</span>
            <span className="font-bold text-slate-900 text-sm">
              {p.deliveryDays} Days
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Safety Buffer</span>
            <span className="font-bold text-slate-900 text-sm">
              {p.minStock} {p.unit}
            </span>
          </div>
        </div>

        {/* Step-by-Step Math */}
        <div className="space-y-3 text-xs">
          {/* Step 1 */}
          <div className="p-3 rounded-xl bg-white border border-slate-200/80">
            <div className="font-bold text-slate-800 mb-1 flex items-center justify-between">
              <span>Step 1: Average Daily Sales (ADS)</span>
              <span className="font-mono text-emerald-700 font-bold">{p.ads} {p.unit}/day</span>
            </div>
            <div className="font-mono text-[11px] bg-slate-50 p-2 rounded text-slate-600">
              Total Units Sold in 30d ÷ 30 Days = <b>{p.ads}</b> {p.unit}/day
            </div>
            {p.trendPercent !== 0 && (
              <p className="text-[10px] text-slate-500 mt-1">
                Recent 7-day velocity: {p.ads7} {p.unit}/day ({p.trendPercent > 0 ? `+${p.trendPercent}% surge` : `${p.trendPercent}% drop`})
              </p>
            )}
          </div>

          {/* Step 2 */}
          <div className="p-3 rounded-xl bg-white border border-slate-200/80">
            <div className="font-bold text-slate-800 mb-1 flex items-center justify-between">
              <span>Step 2: Days Until Stockout</span>
              <span className={`font-mono font-bold ${p.daysRemaining <= 2 ? "text-rose-600" : "text-amber-600"}`}>
                {p.daysRemainingFormatted}
              </span>
            </div>
            <div className="font-mono text-[11px] bg-slate-50 p-2 rounded text-slate-600">
              Current Stock ({p.currentStock}) ÷ ADS ({p.ads}) = <b>{p.daysRemaining} days</b>
            </div>
          </div>

          {/* Step 3 */}
          <div className="p-3 rounded-xl bg-white border border-slate-200/80">
            <div className="font-bold text-slate-800 mb-1 flex items-center justify-between">
              <span>Step 3: Supplier Lead Time Demand &amp; Risk</span>
              <span className="font-mono font-bold text-slate-900">{p.leadTimeDemand} {p.unit}</span>
            </div>
            <div className="font-mono text-[11px] bg-slate-50 p-2 rounded text-slate-600">
              ADS ({p.ads}) × Lead Time ({p.deliveryDays}d) = <b>{p.leadTimeDemand} {p.unit}</b>
            </div>
            {p.willRunOutBeforeDelivery ? (
              <div className="flex items-center gap-1 text-[11px] text-rose-600 font-bold mt-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Current Stock ({p.currentStock}) &lt; Lead Demand ({p.leadTimeDemand})! Stock will hit 0 before arrival!
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-[11px] text-emerald-700 font-medium mt-1">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Current stock safely covers supplier transit time.</span>
              </div>
            )}
          </div>

          {/* Step 4 */}
          <div className="p-3 rounded-xl bg-white border border-slate-200/80">
            <div className="font-bold text-slate-800 mb-1 flex items-center justify-between">
              <span>Step 4: Reorder Point (ROP)</span>
              <span className="font-mono font-bold text-slate-900">{p.reorderPoint} {p.unit}</span>
            </div>
            <div className="font-mono text-[11px] bg-slate-50 p-2 rounded text-slate-600">
              Lead Demand ({p.leadTimeDemand}) + Safety Stock ({p.minStock}) = <b>{p.reorderPoint} {p.unit}</b>
            </div>
          </div>

          {/* Step 5 */}
          <div className="p-3 rounded-xl bg-purple-50/50 border border-purple-200">
            <div className="font-bold text-purple-900 mb-1 flex items-center justify-between">
              <span>Step 5: Recommended Order Qty ({targetDays}d target)</span>
              <span className="font-mono font-bold text-emerald-700 text-sm">
                +{p.recommendedOrderQty} {p.unit}
              </span>
            </div>
            <div className="font-mono text-[11px] bg-white p-2 rounded text-slate-700 border border-purple-200">
              (ADS × {targetDays}d) + Lead Demand ({p.leadTimeDemand}) + Safety ({p.minStock}) - Current Stock ({p.currentStock}) = <b>{p.recommendedOrderQty} {p.unit}</b>
            </div>
            <div className="text-[11px] text-purple-800 font-medium mt-1">
              Estimated Restock Cost: {formatINR(p.estimatedRestockCost)} (@ {formatINR(p.purchasePrice)}/unit)
            </div>
          </div>
        </div>

        {/* Close Action */}
        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
}
