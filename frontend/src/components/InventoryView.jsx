import React, { useState, useMemo } from "react";
import {
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowUpDown,
  Phone,
  Layers,
  Sparkles,
  ShoppingBag,
  Barcode,
  Calendar,
  Zap,
} from "lucide-react";
import { formatINR } from "../utils/calculator";

export default function InventoryView({
  products,
  predictions,
  onOpenAddProduct,
  onOpenEditProduct,
  onDeleteProduct,
  onQuickAdjustStock,
  onOpenLogSale,
  onOpenClearanceRadar,
  onOpenFefoModal,
  hinglishMode,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [sortBy, setSortBy] = useState("urgency"); // 'urgency', 'stock_asc', 'name', 'value'

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category));
    return ["all", ...Array.from(set)];
  }, [products]);

  // Combine product metadata with predictive calculations
  const enrichedProducts = useMemo(() => {
    return products.map((prod) => {
      const pred = predictions.find((p) => p.productId === prod.id) || {};
      return {
        ...prod,
        prediction: pred,
      };
    });
  }, [products, predictions]);

  // Filter and sort
  const filteredProducts = useMemo(() => {
    return enrichedProducts
      .filter((item) => {
        // Search filter
        const q = searchQuery.toLowerCase();
        const matchesSearch =
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.supplierName && item.supplierName.toLowerCase().includes(q));

        if (!matchesSearch) return false;

        // Category filter
        if (selectedCategory !== "all" && item.category !== selectedCategory) {
          return false;
        }

        // Status filter
        if (selectedStatus !== "all") {
          const status = item.prediction.healthStatus;
          if (selectedStatus === "critical" && status !== "critical" && status !== "out_of_stock") return false;
          if (selectedStatus === "reorder" && status !== "reorder_needed" && status !== "reorder_soon") return false;
          if (selectedStatus === "healthy" && status !== "healthy") return false;
          if (selectedStatus === "overstocked" && status !== "overstocked") return false;
          if (selectedStatus === "expiring" && (!item.prediction.expiryInfo || !item.prediction.expiryInfo.isExpiringSoon)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "fefo") {
          const expA = a.prediction.fefoActiveBatch?.expiryDate || a.expiryDate || "9999-99-99";
          const expB = b.prediction.fefoActiveBatch?.expiryDate || b.expiryDate || "9999-99-99";
          return new Date(expA) - new Date(expB);
        }
        if (sortBy === "urgency") {
          // Priority: Out of stock > Critical > High > Medium > Low
          const rank = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
          const rankA = rank[a.prediction.urgency] || 0;
          const rankB = rank[b.prediction.urgency] || 0;
          if (rankA !== rankB) return rankB - rankA;
          return (a.prediction.daysRemaining || 999) - (b.prediction.daysRemaining || 999);
        }
        if (sortBy === "stock_asc") {
          return a.currentStock - b.currentStock;
        }
        if (sortBy === "name") {
          return a.name.localeCompare(b.name);
        }
        if (sortBy === "value") {
          return (b.currentStock * b.purchasePrice) - (a.currentStock * a.purchasePrice);
        }
        return 0;
      });
  }, [enrichedProducts, searchQuery, selectedCategory, selectedStatus, sortBy]);

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Inventory Stock Management</h2>
          <p className="text-xs text-slate-500">
            Track current stock, safety buffers, supplier lead time, and cost values
          </p>
          {hinglishMode && (
            <p className="text-xs text-amber-700 font-medium mt-0.5">
              सामान की वर्तमान संख्या, सुरक्षा स्टॉक और सप्लायर की डिलीवरी का समय यहाँ देखें।
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            onClick={onOpenClearanceRadar}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-xs shadow-2xs transition-colors cursor-pointer"
            title="Open Fast-Expirable Clearance Radar for Milk, Bread, Chaas"
          >
            <Zap className="w-4 h-4 text-amber-600 fill-amber-500 animate-pulse" />
            <span>Clearance Radar (दूध/ब्रेड)</span>
          </button>

          <button
            onClick={onOpenAddProduct}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-semibold text-xs sm:text-sm shadow-2xs transition-all cursor-pointer hover:border-slate-400"
          >
            <Plus className="w-4 h-4 text-slate-600" />
            <span>Add Item</span>
          </button>

          <button
            onClick={onOpenAddProduct}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by product, category, supplier..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
            />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-700 transition-all capitalize"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "all" ? "All Categories (सभी श्रेणियां)" : cat}
                </option>
              ))}
            </select>
          </div>

          {/* Stock Health Filter */}
          <div className="relative">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-700 transition-all"
            >
              <option value="all">All Stock Statuses (सभी स्थिति)</option>
              <option value="critical">Critical / Runout Risk (खतरे में)</option>
              <option value="expiring">⚠️ Expiring Soon / Expired (एक्सपायरी पास)</option>
              <option value="reorder">Reorder Needed (ऑर्डर ज़रूरी)</option>
              <option value="healthy">Optimal Stock (संतोषजनक)</option>
              <option value="overstocked">Overstocked (अतिरिक्त स्टॉक)</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-700 transition-all"
            >
              <option value="urgency">Sort by Restock Urgency</option>
              <option value="fefo">Sort by FEFO (Earliest Expiry First)</option>
              <option value="stock_asc">Sort by Lowest Stock First</option>
              <option value="value">Sort by Inventory Value (₹)</option>
              <option value="name">Sort by Product Name (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Quick Summary Pill Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
          <span>Showing <b>{filteredProducts.length}</b> of {products.length} products</span>
          <span className="text-slate-300">•</span>
          <span className="text-emerald-700 font-medium">Use +/- buttons to quickly update shelf counts</span>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Product &amp; Category</th>
                <th className="py-3 px-3">Current Stock</th>
                <th className="py-3 px-3">Quick Adjust</th>
                <th className="py-3 px-3">Safety Stock</th>
                <th className="py-3 px-3">Lead Time</th>
                <th className="py-3 px-3">Price &amp; Margin</th>
                <th className="py-3 px-3">Health Status</th>
                <th className="py-3 px-3">Expiry &amp; Barcode</th>
                <th className="py-3 px-3">Supplier</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <p className="text-sm font-medium">No matching products found.</p>
                    <p className="text-xs mt-1">Try clearing search filters or add a new product.</p>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((item) => {
                  const pred = item.prediction;
                  const marginPercent =
                    item.purchasePrice > 0
                      ? Math.round(((item.sellingPrice - item.purchasePrice) / item.sellingPrice) * 100)
                      : 0;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Product Name & Category */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5 flex-wrap">
                          <span>{item.name}</span>
                          {pred.isFastExpirable && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-900 border border-amber-200 inline-flex items-center gap-0.5">
                              <Zap className="w-2.5 h-2.5 fill-amber-500 text-amber-600" />
                              <span>Fast Expirable</span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-medium">
                            {item.category}
                          </span>
                          <span className="text-[10px] text-slate-400">({item.unit})</span>
                        </div>
                      </td>

                      {/* Current Stock */}
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        <div className="text-sm font-bold text-slate-900">
                          {item.currentStock} <span className="text-xs font-normal text-slate-500">{item.unit}</span>
                        </div>
                        {pred.daysRemainingFormatted && (
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            ~{pred.daysRemainingFormatted}
                          </div>
                        )}
                      </td>

                      {/* Quick Adjust +/- Buttons */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => onQuickAdjustStock(item.id, -1)}
                            title="Decrease stock by 1"
                            disabled={item.currentStock <= 0}
                            className="w-6 h-6 flex items-center justify-center rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 font-bold text-xs transition-colors"
                          >
                            -
                          </button>
                          <button
                            onClick={() => onQuickAdjustStock(item.id, 1)}
                            title="Increase stock by 1"
                            className="w-6 h-6 flex items-center justify-center rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
                          >
                            +
                          </button>
                        </div>
                      </td>

                      {/* Safety Stock / Min Stock */}
                      <td className="py-3 px-3 text-slate-600">
                        <div className="font-medium">{item.minStock} {item.unit}</div>
                        <div className="text-[10px] text-slate-400">Min Buffer</div>
                      </td>

                      {/* Lead Time */}
                      <td className="py-3 px-3 text-slate-600">
                        <div className="font-medium">{item.deliveryDays} Day{item.deliveryDays > 1 ? "s" : ""}</div>
                        <div className="text-[10px] text-slate-400">Delivery Time</div>
                      </td>

                      {/* Price & Margin */}
                      <td className="py-3 px-3">
                        <div className="text-slate-800 font-medium">
                          MRP {formatINR(item.sellingPrice)}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span>Cost: {formatINR(item.purchasePrice)}</span>
                          <span className="font-semibold text-emerald-700 bg-emerald-50 px-1 rounded text-[10px]">
                            {marginPercent}%
                          </span>
                        </div>
                      </td>

                      {/* Health Status Badge */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            pred.healthStatus === "critical" || pred.healthStatus === "out_of_stock" || pred.healthStatus === "expired"
                              ? "bg-rose-100 text-rose-700"
                              : pred.healthStatus === "reorder_needed"
                              ? "bg-amber-100 text-amber-800"
                              : pred.healthStatus === "reorder_soon"
                              ? "bg-blue-100 text-blue-800"
                              : pred.healthStatus === "overstocked"
                              ? "bg-purple-100 text-purple-700"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {pred.healthBadge || "Optimal"}
                        </span>
                        {pred.willRunOutBeforeDelivery && (
                          <div className="text-[10px] text-rose-600 font-bold mt-1">
                            ⚠️ Runout before delivery
                          </div>
                        )}
                      </td>

                      {/* Expiry & Barcode */}
                      <td className="py-3 px-3">
                        <div className="space-y-0.5">
                          {pred.expiryInfo && pred.expiryInfo.status !== "none" ? (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] border ${pred.expiryInfo.colorClass}`}
                            >
                              <Calendar className="w-2.5 h-2.5" />
                              <span>{pred.expiryInfo.badge}</span>
                            </span>
                          ) : null}

                          {pred.clearanceDeficit > 0 && (
                            <div className="text-[10px] text-rose-600 font-bold">
                              ⚠️ Spoilage Risk: {pred.clearanceDeficit} {item.unit}
                            </div>
                          )}

                          {/* FEFO Batch Indicator */}
                          <div>
                            <button
                              onClick={() => onOpenFefoModal(item)}
                              className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border transition-colors cursor-pointer ${
                                pred.hasMultipleBatches
                                  ? "text-purple-800 bg-purple-50 hover:bg-purple-100 border-purple-200"
                                  : "text-slate-500 bg-slate-50 hover:bg-slate-100 border-slate-200"
                              }`}
                              title="Click to view FEFO Batches and shelf guide"
                            >
                              <Layers className="w-2.5 h-2.5 text-purple-600" />
                              <span>{pred.batches ? `${pred.batches.filter(b => b.quantity > 0).length} FEFO Batch` : "FEFO"}</span>
                            </button>
                          </div>

                          {item.barcode && (
                            <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                              <Barcode className="w-3 h-3 text-slate-400" />
                              <span>{item.barcode}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Supplier */}
                      <td className="py-3 px-3">
                        <div className="text-slate-800 font-medium truncate max-w-[140px]">
                          {item.supplierName ? item.supplierName.split("(")[0] : <span className="text-slate-400 font-normal">Not added</span>}
                        </div>
                        {item.supplierPhone && (
                          <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Phone className="w-2.5 h-2.5" />
                            <span>{item.supplierPhone}</span>
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onOpenFefoModal(item)}
                            title="Manage FEFO Batches & Shelf Guide"
                            className="p-1.5 rounded-lg text-purple-600 hover:bg-purple-50 transition-colors"
                          >
                            <Layers className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onOpenLogSale(item.id)}
                            title="Log Sale for this product"
                            className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors"
                          >
                            <ShoppingBag className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onOpenEditProduct(item)}
                            title="Edit Product Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeleteProduct(item.id, item.name)}
                            title="Delete Product"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
