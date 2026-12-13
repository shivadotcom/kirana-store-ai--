import React, { useState, useMemo } from "react";
import {
  TrendingUp,
  Upload,
  Download,
  Calendar,
  Search,
  Plus,
  Trash2,
  FileSpreadsheet,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  ShoppingBag,
  CreditCard,
} from "lucide-react";
import { formatINR } from "../utils/calculator";
import { generateSampleSalesCsv, downloadFile, exportSalesHistoryCsv } from "../utils/csvHelper";

export default function SalesView({
  sales,
  products,
  predictions,
  onOpenLogSale,
  onOpenCsvModal,
  onDeleteSale,
  hinglishMode,
}) {
  const [salesSearch, setSalesSearch] = useState("");
  const [selectedProductFilter, setSelectedProductFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("30"); // 'today', '7', '30', 'all'
  const [activeSubTab, setActiveSubTab] = useState("history"); // 'history', 'ads_summary'

  // Filter sales records
  const filteredSales = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];

    return sales
      .filter((sale) => {
        // Date filter
        if (dateFilter === "today" && sale.date !== todayStr) return false;
        if (dateFilter === "7") {
          const d7 = new Date(now);
          d7.setDate(now.getDate() - 7);
          if (new Date(sale.date) < d7) return false;
        }
        if (dateFilter === "30") {
          const d30 = new Date(now);
          d30.setDate(now.getDate() - 30);
          if (new Date(sale.date) < d30) return false;
        }

        // Product filter
        if (selectedProductFilter !== "all" && sale.productId !== selectedProductFilter) {
          return false;
        }

        // Search
        if (salesSearch) {
          const q = salesSearch.toLowerCase();
          if (!sale.productName.toLowerCase().includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [sales, dateFilter, selectedProductFilter, salesSearch]);

  // Aggregate total sales metrics
  const totalPeriodRevenue = useMemo(() => {
    return filteredSales.reduce((acc, s) => acc + (s.totalAmount || 0), 0);
  }, [filteredSales]);

  const totalPeriodUnits = useMemo(() => {
    return filteredSales.reduce((acc, s) => acc + (Number(s.quantity) || 0), 0);
  }, [filteredSales]);

  const handleDownloadSampleCsv = () => {
    const csv = generateSampleSalesCsv();
    downloadFile("kiranastock_sales_template.csv", csv);
  };

  const handleExportHistoryCsv = () => {
    const csv = exportSalesHistoryCsv(filteredSales);
    downloadFile(`kiranastock_sales_export_${new Date().toISOString().split("T")[0]}.csv`, csv);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Fast Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Sales Data & Demand Tracking</h2>
          <p className="text-xs text-slate-500">
            Log daily sales, upload past billing CSVs, and examine Average Daily Sales (ADS)
          </p>
          {hinglishMode && (
            <p className="text-xs text-amber-700 font-medium mt-0.5">
              दैनिक बिक्री दर्ज करें, CSV फाइल अपलोड करें या हर उत्पाद की दैनिक औसत बिक्री देखें।
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Download Sample CSV */}
          <button
            onClick={handleDownloadSampleCsv}
            title="Download CSV sample format for import"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Sample CSV</span>
          </button>

          {/* Upload CSV */}
          <button
            onClick={onOpenCsvModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <span>Upload CSV</span>
          </button>

          {/* Quick Log Sale */}
          <button
            onClick={() => onOpenLogSale()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Daily Sale</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-xs text-slate-500">Period Revenue</div>
          <div className="text-xl font-bold text-slate-900 mt-0.5">{formatINR(totalPeriodRevenue)}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Based on selected filter</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-xs text-slate-500">Units Sold</div>
          <div className="text-xl font-bold text-emerald-700 mt-0.5">{totalPeriodUnits.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Total packets/items</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-xs text-slate-500">Sales Entries</div>
          <div className="text-xl font-bold text-slate-900 mt-0.5">{filteredSales.length}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Recorded transactions</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-xs text-slate-500">Active Products Sold</div>
          <div className="text-xl font-bold text-blue-700 mt-0.5">
            {new Set(filteredSales.map((s) => s.productId)).size}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Distinct items</div>
        </div>
      </div>

      {/* Sub-tab switcher: Sales History vs Product ADS Velocity */}
      <div className="flex items-center justify-between border-b border-slate-200">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setActiveSubTab("history")}
            className={`pb-3 text-sm font-bold border-b-2 transition-all ${
              activeSubTab === "history"
                ? "border-emerald-600 text-emerald-800"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Sales Transactions History ({filteredSales.length})
          </button>
          <button
            onClick={() => setActiveSubTab("ads_summary")}
            className={`pb-3 text-sm font-bold border-b-2 transition-all ${
              activeSubTab === "ads_summary"
                ? "border-emerald-600 text-emerald-800"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Average Daily Sales (ADS) Velocity by Product
          </button>
        </div>

        {activeSubTab === "history" && filteredSales.length > 0 && (
          <button
            onClick={handleExportHistoryCsv}
            className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 font-medium pb-2"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        )}
      </div>

      {/* SUBTAB 1: Sales Transactions History */}
      {activeSubTab === "history" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search sales by product name..."
                value={salesSearch}
                onChange={(e) => setSalesSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Product Filter */}
            <div className="w-full sm:w-56">
              <select
                value={selectedProductFilter}
                onChange={(e) => setSelectedProductFilter(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-700"
              >
                <option value="all">All Products (सभी उत्पाद)</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Range Selector */}
            <div className="w-full sm:w-44">
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-700 font-medium"
              >
                <option value="today">Today Only (आज)</option>
                <option value="7">Last 7 Days (7 दिन)</option>
                <option value="30">Last 30 Days (30 दिन)</option>
                <option value="all">All Recorded History (सब)</option>
              </select>
            </div>
          </div>

          {/* Sales Records Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto max-h-[500px]">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Product Name</th>
                    <th className="py-2.5 px-3">Quantity Sold</th>
                    <th className="py-2.5 px-3">Unit Price</th>
                    <th className="py-2.5 px-3">Total Amount</th>
                    <th className="py-2.5 px-3">Payment</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSales.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <FileSpreadsheet className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        <p className="text-sm font-medium">No sales records found for this period.</p>
                        <p className="text-xs mt-1">Click "Log Daily Sale" or upload past sales CSV.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredSales.map((sale) => (
                      <tr key={sale.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-4 text-slate-600 font-medium whitespace-nowrap">
                          {sale.date}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-slate-900">
                          {sale.productName}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">
                          {sale.quantity} units
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {formatINR(sale.sellingPrice)}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-emerald-700">
                          {formatINR(sale.totalAmount || sale.quantity * sale.sellingPrice)}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex flex-wrap items-center gap-1">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                                sale.paymentMode === "UPI"
                                  ? "bg-purple-100 text-purple-700"
                                  : sale.paymentMode === "Khata"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {sale.paymentMode || "Cash"}
                            </span>
                            {sale.deliveryType === "home_delivery" && (
                              <span
                                title={sale.deliveryNote || "500m Free Local Delivery"}
                                className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200"
                              >
                                🚲 500m Free
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => onDeleteSale(sale.id)}
                            title="Delete this record"
                            className="p-1 rounded text-slate-300 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: Product ADS Velocity Breakdown */}
      {activeSubTab === "ads_summary" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <h3 className="text-sm font-bold text-slate-900">Average Daily Sales (ADS) Performance</h3>
            <p className="text-xs text-slate-500">
              Calculated using mathematical sales averages over the last 30 days vs 7 days
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Current Stock</th>
                  <th className="py-3 px-3">30-Day ADS</th>
                  <th className="py-3 px-3">7-Day ADS</th>
                  <th className="py-3 px-3">Velocity Trend</th>
                  <th className="py-3 px-3">Est. Daily Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {predictions.map((p) => {
                  const isSpike = p.trendPercent > 15;
                  const isDrop = p.trendPercent < -15;

                  return (
                    <tr key={p.productId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {p.productName}
                      </td>
                      <td className="py-3 px-3 text-slate-500">{p.category}</td>
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        {p.currentStock} {p.unit}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900">
                        {p.ads30} <span className="font-normal text-slate-500">{p.unit}/day</span>
                      </td>
                      <td className="py-3 px-3 font-bold text-emerald-700">
                        {p.ads7} <span className="font-normal text-slate-500">{p.unit}/day</span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                            isSpike
                              ? "bg-emerald-100 text-emerald-800"
                              : isDrop
                              ? "bg-rose-100 text-rose-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {isSpike && <ArrowUpRight className="w-3 h-3 text-emerald-600" />}
                          {isDrop && <ArrowDownRight className="w-3 h-3 text-rose-600" />}
                          {p.trendPercent > 0 ? `+${p.trendPercent}%` : `${p.trendPercent}%`}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        {formatINR(p.ads * p.sellingPrice)}/day
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
