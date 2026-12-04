import React, { useState } from "react";
import {
  BrainCircuit,
  Calculator,
  ShieldAlert,
  Calendar,
  Clock,
  Sparkles,
  HelpCircle,
  TrendingUp,
  Info,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { formatINR } from "../utils/calculator";

export default function PredictorView({
  predictions,
  targetDays,
  setTargetDays,
  onInspectFormula,
  hinglishMode,
}) {
  const [filterMode, setFilterMode] = useState("all"); // 'all', 'delivery_risk', 'reorder_needed'
  const [showFormulaExplainer, setShowFormulaExplainer] = useState(false);

  // Filter products
  const displayPredictions = predictions.filter((p) => {
    if (filterMode === "delivery_risk") return p.willRunOutBeforeDelivery;
    if (filterMode === "reorder_needed") return p.urgency === "CRITICAL" || p.urgency === "HIGH";
    return true;
  });

  const deliveryRiskCount = predictions.filter((p) => p.willRunOutBeforeDelivery).length;

  return (
    <div className="space-y-6">
      {/* Top Header & Target Coverage Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">AI Restock Prediction Engine</h2>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-100 text-purple-800">
              Deterministic Math
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Scientifically computed based on actual historical sales, lead times, and safety buffers
          </p>
          {hinglishMode && (
            <p className="text-xs text-amber-700 font-medium mt-0.5">
              वास्तविक बिक्री के आधार पर गणना: सामान कब खत्म होगा और कितना नया सामान मंगाना चाहिए।
            </p>
          )}
        </div>

        {/* Target Coverage Period Selector */}
        <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-medium text-slate-600 px-2 hidden sm:inline">
            Target Stock Coverage:
          </span>
          {[7, 14, 21, 30].map((days) => (
            <button
              key={days}
              onClick={() => setTargetDays(days)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                targetDays === days
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {days} Days
            </button>
          ))}
        </div>
      </div>

      {/* Mathematical Transparent Formula Card (Collapsible) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <button
          onClick={() => setShowFormulaExplainer(!showFormulaExplainer)}
          className="w-full p-4 flex items-center justify-between bg-slate-50/70 hover:bg-slate-100/70 transition-colors text-left"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-900">
                How the KiranaStock AI Prediction Formula Works (Transparent Logic)
              </span>
              <span className="block text-[11px] text-slate-500">
                100% mathematically auditable • No black-box hallucinations
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs text-slate-500 font-medium">
            <span>{showFormulaExplainer ? "Hide Details" : "Show Equations"}</span>
            {showFormulaExplainer ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </button>

        {showFormulaExplainer && (
          <div className="p-5 border-t border-slate-100 bg-white grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                1. Average Daily Sales (ADS)
              </div>
              <div className="font-mono text-[11px] text-slate-600 bg-white p-2 rounded border border-slate-200 mt-1">
                ADS = Total Units Sold ÷ Active Sales Window (30 Days)
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Measures the actual daily consumption velocity for each product.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                2. Days Remaining Until Stockout
              </div>
              <div className="font-mono text-[11px] text-slate-600 bg-white p-2 rounded border border-slate-200 mt-1">
                Days Left = Current Stock ÷ ADS
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Exact time before physical shelf becomes empty without new stock.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                3. Lead Time Demand &amp; Delivery Risk
              </div>
              <div className="font-mono text-[11px] text-slate-600 bg-white p-2 rounded border border-slate-200 mt-1">
                Risk: Current Stock &lt; (ADS × Supplier Lead Days)
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Detects whether stock hits zero BEFORE supplier vehicle can deliver!
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                4. Reorder Point (ROP)
              </div>
              <div className="font-mono text-[11px] text-slate-600 bg-white p-2 rounded border border-slate-200 mt-1">
                ROP = (ADS × Supplier Lead Days) + Safety Stock
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                When current stock hits this threshold, an order must be placed today.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                5. Recommended Order Quantity
              </div>
              <div className="font-mono text-[11px] text-slate-600 bg-white p-2 rounded border border-slate-200 mt-1">
                Order Qty = (ADS × {targetDays}d) + Lead Demand + Safety Stock - Current Stock
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Replenishes enough inventory to cover your {targetDays}-day target cycle.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-teal-500"></span>
                6. 7 &amp; 30 Day Demand Forecast
              </div>
              <div className="font-mono text-[11px] text-slate-600 bg-white p-2 rounded border border-slate-200 mt-1">
                Forecast = ADS × 7 / 30 (+ Trend Surge Factor)
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Projects future customer demand based on consumption velocity.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setFilterMode("all")}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            filterMode === "all"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          All Products ({predictions.length})
        </button>
        <button
          onClick={() => setFilterMode("delivery_risk")}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
            filterMode === "delivery_risk"
              ? "bg-rose-600 text-white"
              : "bg-white text-rose-700 hover:bg-rose-50 border border-rose-200"
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>At Risk Before Delivery ({deliveryRiskCount})</span>
        </button>
        <button
          onClick={() => setFilterMode("reorder_needed")}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            filterMode === "reorder_needed"
              ? "bg-amber-600 text-white"
              : "bg-white text-amber-700 hover:bg-amber-50 border border-amber-200"
          }`}
        >
          Reorder Today / Soon
        </button>
      </div>

      {/* AI Prediction Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-3">Current Stock</th>
                <th className="py-3 px-3">Daily Sales (ADS)</th>
                <th className="py-3 px-3">Days Remaining</th>
                <th className="py-3 px-3">Lead Time Demand</th>
                <th className="py-3 px-3">Reorder Point</th>
                <th className="py-3 px-3">Demand Next 7d / 30d</th>
                <th className="py-3 px-3">Recommended Order</th>
                <th className="py-3 px-3">Reorder Date</th>
                <th className="py-3 px-4 text-right">Inspect Math</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayPredictions.map((p) => {
                const isCritical = p.daysRemaining <= 2 || p.willRunOutBeforeDelivery;
                const isReorder = p.currentStock <= p.reorderPoint;

                return (
                  <tr key={p.productId} className="hover:bg-slate-50/70 transition-colors">
                    {/* Name */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{p.productName}</div>
                      <div className="text-[10px] text-slate-400">{p.category}</div>
                    </td>

                    {/* Stock */}
                    <td className="py-3 px-3 font-semibold text-slate-800">
                      {p.currentStock} {p.unit}
                    </td>

                    {/* ADS */}
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{p.ads} {p.unit}/day</div>
                      {p.trendPercent !== 0 && (
                        <div
                          className={`text-[10px] font-medium ${
                            p.trendPercent > 0 ? "text-emerald-600" : "text-slate-400"
                          }`}
                        >
                          {p.trendPercent > 0 ? `+${p.trendPercent}% surge` : `${p.trendPercent}% slow`}
                        </div>
                      )}
                    </td>

                    {/* Days Left */}
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          isCritical
                            ? "bg-rose-100 text-rose-700"
                            : isReorder
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {p.daysRemainingFormatted}
                      </span>
                      {p.willRunOutBeforeDelivery && (
                        <div className="text-[10px] text-rose-600 font-bold mt-0.5">
                          ⚠️ Empty before delivery!
                        </div>
                      )}
                    </td>

                    {/* Lead Time Demand */}
                    <td className="py-3 px-3 text-slate-600">
                      <div className="font-medium">{p.leadTimeDemand} {p.unit}</div>
                      <div className="text-[10px] text-slate-400">{p.deliveryDays}d delivery</div>
                    </td>

                    {/* Reorder Point */}
                    <td className="py-3 px-3 text-slate-700">
                      <div className="font-semibold">{p.reorderPoint} {p.unit}</div>
                      <div className="text-[10px] text-slate-400">Min Buffer: {p.minStock}</div>
                    </td>

                    {/* Predicted Demand */}
                    <td className="py-3 px-3 text-slate-800">
                      <div className="font-medium">
                        7d: <b>{p.predictedDemand7}</b> {p.unit}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        30d: <b>{p.predictedDemand30}</b> {p.unit}
                      </div>
                    </td>

                    {/* Suggested Order Qty */}
                    <td className="py-3 px-3">
                      {p.recommendedOrderQty > 0 ? (
                        <div>
                          <span className="font-bold text-emerald-700 text-sm">
                            +{p.recommendedOrderQty} {p.unit}
                          </span>
                          <div className="text-[10px] text-slate-500">
                            Est: {formatINR(p.estimatedRestockCost)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 font-medium">None needed</span>
                      )}
                    </td>

                    {/* Reorder Date */}
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.recommendedReorderDate === "Order Today"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {p.recommendedReorderDate}
                      </span>
                    </td>

                    {/* Inspect Formula Action */}
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onInspectFormula(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition-colors"
                      >
                        <Calculator className="w-3 h-3 text-slate-500" />
                        <span>Math</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
