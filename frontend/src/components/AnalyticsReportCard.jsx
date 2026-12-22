import React, { useState, useMemo } from "react";
import {
  IndianRupee,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Store,
  Truck,
  Download,
  Lock,
  Unlock,
  AlertTriangle,
  Wallet,
  Calendar,
} from "lucide-react";
import { formatINR } from "../utils/calculator";
import {
  ANALYTICS_PERIODS,
  computeStoreAnalytics,
  buildAnalyticsCsv,
} from "../utils/storeAnalytics";

export default function AnalyticsReportCard({
  sales = [],
  inboundLog = [],
  incomingOrders = [],
  customers = [],
  products = [],
  ownerPin = "1234",
}) {
  const [periodId, setPeriodId] = useState("today");
  const [profitUnlocked, setProfitUnlocked] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  const data = useMemo(
    () =>
      computeStoreAnalytics({
        periodId,
        sales,
        inboundLog,
        incomingOrders,
        customers,
        products,
      }),
    [periodId, sales, inboundLog, incomingOrders, customers, products]
  );

  const handleUnlockSubmit = (e) => {
    e.preventDefault();
    const expected = String(ownerPin || "1234").trim();
    if (pinInput.trim() === expected) {
      setProfitUnlocked(true);
      setPinOpen(false);
      setPinInput("");
      setPinError("");
    } else {
      setPinError("Incorrect Owner PIN.");
    }
  };

  const handleExportCsv = () => {
    const csv = buildAnalyticsCsv(data);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kiranastock_analytics_${data.periodId}_${data.endStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activePeriodLabel =
    ANALYTICS_PERIODS.find((p) => p.id === periodId)?.label || "Today";

  return (
    <section className="w-full min-w-0 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 space-y-4">
      {/* Header + Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
            <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              Store Analytics &amp; Reconciliation
            </h3>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {activePeriodLabel} ({data.startStr}
            {data.startStr !== data.endStr ? ` → ${data.endStr}` : ""}) • Inbound • Outbound • Money In • Channels
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="self-start sm:self-auto px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Unified Period Selector Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {ANALYTICS_PERIODS.map((p) => {
          const active = periodId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriodId(p.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                active
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {p.shortLabel}
            </button>
          );
        })}
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 min-w-0">
          <div className="flex items-center justify-between text-[10px] font-bold text-emerald-800">
            <span className="truncate">Money In</span>
            <IndianRupee className="w-3.5 h-3.5 shrink-0" />
          </div>
          <div className="text-base sm:text-lg font-black text-emerald-950 mt-1 truncate">
            {formatINR(data.moneyIn)}
          </div>
          <div className="text-[10px] text-emerald-700 truncate">
            Cash + UPI + Khata paid
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 min-w-0">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-600">
            <span className="truncate">Net Sales</span>
            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
          </div>
          <div className="text-base sm:text-lg font-black text-slate-900 mt-1 truncate">
            {formatINR(data.netSales)}
          </div>
          <div className="text-[10px] text-slate-500 truncate">
            {data.totalOrdersCount} orders • {data.outboundUnits} units
          </div>
        </div>

        <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200 min-w-0">
          <div className="flex items-center justify-between text-[10px] font-bold text-blue-800">
            <span className="truncate">Inbound Cost</span>
            <ArrowDownLeft className="w-3.5 h-3.5 shrink-0" />
          </div>
          <div className="text-base sm:text-lg font-black text-blue-950 mt-1 truncate">
            {profitUnlocked ? formatINR(data.inboundValue) : "PIN Locked"}
          </div>
          <div className="text-[10px] text-blue-700 truncate">
            +{data.inboundUnits} units ({data.inboundEntriesCount} entries)
          </div>
        </div>

        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 min-w-0">
          <div className="flex items-center justify-between text-[10px] font-bold text-amber-800">
            <span className="truncate">Gross Profit</span>
            <button
              type="button"
              onClick={() =>
                profitUnlocked ? setProfitUnlocked(false) : setPinOpen((v) => !v)
              }
              className="inline-flex items-center gap-0.5 text-amber-900 hover:underline cursor-pointer"
              title="Owner PIN protects profit & cost"
            >
              {profitUnlocked ? (
                <Unlock className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
          <div className="text-base sm:text-lg font-black text-amber-950 mt-1 truncate">
            {profitUnlocked ? formatINR(data.grossProfit) : "••••"}
          </div>
          <div className="text-[10px] text-amber-800 truncate">
            {profitUnlocked
              ? `Margin: ${data.marginPct}%`
              : "Tap lock for Owner PIN"}
          </div>
        </div>
      </div>

      {/* Inline Owner PIN Prompt for Margin / Cost */}
      {pinOpen && !profitUnlocked && (
        <form
          onSubmit={handleUnlockSubmit}
          className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center gap-2 text-xs"
        >
          <span className="font-bold text-amber-950">Enter Owner PIN to view Cost &amp; Profit:</span>
          <div className="flex items-center gap-2 flex-1">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="PIN"
              className="w-28 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-center font-bold tracking-widest"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold cursor-pointer"
            >
              Unlock
            </button>
          </div>
          {pinError && <span className="text-rose-600 font-semibold">{pinError}</span>}
        </form>
      )}

      {/* Lower 3-Column Connected Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        {/* 1. In-Store vs Online Channel Split */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 min-w-0">
          <div className="font-bold text-slate-900 flex items-center justify-between">
            <span>In-Store vs Online</span>
            <span className="text-[10px] font-semibold text-slate-500">Channel Split</span>
          </div>

          {/* Stacked visual bar */}
          <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden flex">
            <div
              className="h-full bg-slate-800 transition-all"
              style={{ width: `${data.channels.pos.sharePct}%` }}
            />
            <div
              className="h-full bg-emerald-600 transition-all"
              style={{ width: `${data.channels.online.sharePct}%` }}
            />
          </div>

          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                <Store className="w-3.5 h-3.5 text-slate-700" />
                In-Store POS ({data.channels.pos.sharePct}%)
              </span>
              <span className="font-bold text-slate-900">
                {formatINR(data.channels.pos.revenue)}
              </span>
            </div>
            <div className="text-[10px] text-slate-500 pl-4">
              {data.channels.pos.orders} bills • {data.channels.pos.units} units • AOV{" "}
              {formatINR(data.channels.pos.aov)}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                <Truck className="w-3.5 h-3.5 text-emerald-600" />
                Online ({data.channels.online.sharePct}%)
              </span>
              <span className="font-bold text-emerald-700">
                {formatINR(data.channels.online.revenue)}
              </span>
            </div>
            <div className="text-[10px] text-slate-500 pl-4">
              {data.channels.online.orders} orders • {data.channels.online.units} units • AOV{" "}
              {formatINR(data.channels.online.aov)}
            </div>
          </div>
        </div>

        {/* 2. Inventory Flow & Orders Shipped */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 min-w-0">
          <div className="font-bold text-slate-900">Inventory Flow &amp; Shipped</div>
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="p-2 rounded-lg bg-white border border-slate-200">
              <div className="text-[10px] text-blue-700 font-semibold inline-flex items-center gap-0.5">
                <ArrowDownLeft className="w-3 h-3" /> In
              </div>
              <div className="text-sm font-black text-slate-900">+{data.inboundUnits}</div>
            </div>
            <div className="p-2 rounded-lg bg-white border border-slate-200">
              <div className="text-[10px] text-rose-700 font-semibold inline-flex items-center gap-0.5">
                <ArrowUpRight className="w-3 h-3" /> Out
              </div>
              <div className="text-sm font-black text-slate-900">-{data.outboundUnits}</div>
            </div>
            <div className="p-2 rounded-lg bg-white border border-slate-200">
              <div className="text-[10px] text-slate-500 font-semibold">Net</div>
              <div className="text-sm font-black text-emerald-700">
                {data.netStockChange >= 0 ? `+${data.netStockChange}` : data.netStockChange}
              </div>
            </div>
          </div>
          <div className="text-[11px] space-y-1 text-slate-700 pt-0.5">
            <div className="flex justify-between">
              <span>Orders Delivered</span>
              <span className="font-bold">{data.shipped.delivered}</span>
            </div>
            <div className="flex justify-between">
              <span>On-Time SLA / Avg Time</span>
              <span className="font-bold text-emerald-700">
                {data.shipped.onTimeRate}% • {data.shipped.avgDeliveryMinutes || 0}m
              </span>
            </div>
            <div className="flex justify-between">
              <span>Partial OOS (Lost ₹)</span>
              <span className="font-bold text-amber-700">
                {data.shipped.partial} ({formatINR(data.shipped.oosLostValue)})
              </span>
            </div>
          </div>
        </div>

        {/* 3. Payment & Audit Summary */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 min-w-0">
          <div className="font-bold text-slate-900 flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Money In &amp; Audit</span>
          </div>
          <div className="text-[11px] space-y-1 text-slate-700">
            <div className="flex justify-between">
              <span>Cash Sales</span>
              <span className="font-bold">{formatINR(data.payments.cash)}</span>
            </div>
            <div className="flex justify-between">
              <span>UPI / QR / Online</span>
              <span className="font-bold">{formatINR(data.payments.upi)}</span>
            </div>
            <div className="flex justify-between">
              <span>Khata Collected</span>
              <span className="font-bold text-emerald-700">
                {formatINR(data.payments.khataCollected)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Khata Pending (All)</span>
              <span className="font-bold text-amber-700">
                {formatINR(data.payments.totalKhataPendingAll)}
              </span>
            </div>
            {(data.audit.voidedCount > 0 || data.audit.cancelledCount > 0) && (
              <div className="pt-1.5 mt-1 border-t border-slate-200 text-rose-700 flex items-center justify-between font-semibold">
                <span className="inline-flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  Voided / Cancelled
                </span>
                <span>
                  {data.audit.voidedCount + data.audit.cancelledCount} (
                  {formatINR(data.audit.voidedValue + data.audit.cancelledValue)})
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
