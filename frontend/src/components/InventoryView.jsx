import React, { useState, useMemo, useEffect } from "react";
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
  MoreVertical,
  ScanBarcode,
  ExternalLink,
} from "lucide-react";
import { formatINR } from "../utils/calculator";
import { getSellableStock } from "../utils/fefoHelper";

export default function InventoryView({
  products,
  predictions,
  userUid = "",
  onMergeDuplicates,
  onOpenAddProduct,
  onOpenScanGrn,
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
  const [showAll, setShowAll] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);

  useEffect(() => {
    if (!openMenuId) return;
    const handleOutsideClick = () => setOpenMenuId(null);
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, [openMenuId]);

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
          if (selectedStatus === "expiring" && (!item.prediction.expiryInfo?.isExpiringSoon || item.prediction.expiryInfo?.isExpired)) return false;
          if (selectedStatus === "expired" && !item.prediction.expiryInfo?.isExpired) return false;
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

  // Detect duplicate SKU rows (by exact barcode or normalized name)
  const duplicateCount = useMemo(() => {
    const seen = new Set();
    let count = 0;
    (products || []).forEach((p) => {
      const bc = String(p.barcode || "").replace(/[^0-9]/g, "");
      const nm = String(p.name || "").trim().toLowerCase().replace(/\s+/g, " ");
      const key = bc.length >= 8 ? `bc:${bc}` : `name:${nm}`;
      if (seen.has(key)) count += 1;
      else seen.add(key);
    });
    return count;
  }, [products]);

  const isFiltering =
    searchQuery.trim().length > 0 || selectedCategory !== "all" || selectedStatus !== "all";
  const visibleProducts =
    isFiltering || showAll ? filteredProducts : filteredProducts.slice(0, 10);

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
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-xs shadow-2xs transition-colors cursor-pointer shrink-0"
            title="Fast-expirable Clearance Radar (Milk, Bread, Chaas)"
          >
            <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
            <span>Clearance</span>
          </button>

          {onOpenScanGrn && (
            <button
              onClick={onOpenScanGrn}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 font-bold text-xs shadow-2xs transition-all cursor-pointer shrink-0"
              title="Rapid barcode scan inbound queue (GRN)"
            >
              <ScanBarcode className="w-3.5 h-3.5 text-emerald-700" />
              <span>Scan GRN</span>
            </button>
          )}

          <button
            onClick={onOpenAddProduct}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Stock</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      {/* Conditional Duplicate SKU Merge Banner */}
      {duplicateCount > 0 && onMergeDuplicates && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="font-bold text-amber-950">
                {duplicateCount} duplicate SKU{duplicateCount === 1 ? "" : "s"} detected in Inventory
              </div>
              <div className="text-[11px] text-amber-800">
                Merge to combine stock counts and FEFO expiry batches into one clean listing.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onMergeDuplicates}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shrink-0 cursor-pointer"
          >
            Merge {duplicateCount} Duplicate{duplicateCount === 1 ? "" : "s"}
          </button>
        </div>
      )}

      {/* Rupee Reconciliation Strip (Sellable vs Expiring vs Expired/Unsellable) */}
      {(() => {
        const totalCostVal = enrichedProducts.reduce(
          (acc, p) => acc + Math.max(0, Number(p.currentStock) || 0) * (Number(p.purchasePrice) || 0),
          0
        );
        const expiredVal = enrichedProducts
          .filter((p) => p.prediction?.expiryInfo?.isExpired && (Number(p.currentStock) || 0) > 0)
          .reduce((acc, p) => acc + Math.max(0, Number(p.currentStock) || 0) * (Number(p.purchasePrice) || 0), 0);
        const expiringSoonVal = enrichedProducts
          .filter((p) => p.prediction?.expiryInfo?.isExpiringSoon && !p.prediction?.expiryInfo?.isExpired && (Number(p.currentStock) || 0) > 0)
          .reduce((acc, p) => acc + Math.max(0, Number(p.currentStock) || 0) * (Number(p.purchasePrice) || 0), 0);
        const sellableVal = Math.max(0, totalCostVal - expiredVal);
        return (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            <div className="bg-white rounded-xl px-3 py-2 border border-slate-200/90">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Total Value</div>
              <div className="text-sm sm:text-base font-black text-slate-900">{formatINR(totalCostVal)}</div>
            </div>
            <div className="bg-emerald-50/70 rounded-xl px-3 py-2 border border-emerald-200/80">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">Sellable</div>
              <div className="text-sm sm:text-base font-black text-emerald-800">{formatINR(sellableVal)}</div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedStatus(selectedStatus === "expiring" ? "all" : "expiring")}
              className={`text-left bg-amber-50/70 rounded-xl px-3 py-2 border transition-all cursor-pointer ${
                selectedStatus === "expiring"
                  ? "border-amber-500 ring-2 ring-amber-300/60"
                  : "border-amber-200/80 hover:border-amber-400"
              }`}
            >
              <div className="text-[10px] font-semibold uppercase tracking-wide text-amber-700">Expiring Soon</div>
              <div className="text-sm sm:text-base font-black text-amber-800">{formatINR(expiringSoonVal)}</div>
            </button>
            <button
              type="button"
              onClick={() => setSelectedStatus(selectedStatus === "expired" ? "all" : "expired")}
              className={`text-left bg-rose-50/70 rounded-xl px-3 py-2 border transition-all cursor-pointer ${
                selectedStatus === "expired"
                  ? "border-rose-500 ring-2 ring-rose-300/60"
                  : "border-rose-200/80 hover:border-rose-400"
              }`}
            >
              <div className="text-[10px] font-semibold uppercase tracking-wide text-rose-700">Expired</div>
              <div className="text-sm sm:text-base font-black text-rose-700">{formatINR(expiredVal)}</div>
            </button>
          </div>
        );
      })()}

      <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search product, barcode, supplier..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
            />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-700 transition-all capitalize"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "all" ? "All Categories" : cat}
                </option>
              ))}
            </select>
          </div>

          {/* Stock Health Filter */}
          <div className="relative">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-700 transition-all"
            >
              <option value="all">All Statuses</option>
              <option value="critical">Critical / Runout</option>
              <option value="expiring">Expiring Soon</option>
              <option value="expired">Expired</option>
              <option value="reorder">Reorder Needed</option>
              <option value="healthy">Healthy Stock</option>
              <option value="overstocked">Overstocked</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-700 transition-all"
            >
              <option value="urgency">Sort: Urgency</option>
              <option value="fefo">Sort: FEFO (Expiry First)</option>
              <option value="stock_asc">Sort: Lowest Stock</option>
              <option value="value">Sort: Stock Value (₹)</option>
              <option value="name">Sort: Name (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Compact Count Bar */}
        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 text-[11px] text-slate-500">
          <span>
            Showing <b>{isFiltering || showAll ? filteredProducts.length : Math.min(10, filteredProducts.length)}</b> / {filteredProducts.length} items
          </span>
          {!isFiltering && filteredProducts.length > 10 && (
            <button
              type="button"
              onClick={() => setShowAll(!showAll)}
              className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
            >
              {showAll ? "Top 10" : `Show all (${filteredProducts.length})`}
            </button>
          )}
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto min-h-[180px]">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Product</th>
                <th className="py-2.5 px-2.5">Stock</th>
                <th className="py-2.5 px-2.5">Price</th>
                <th className="py-2.5 px-2.5">Status</th>
                <th className="py-2.5 px-2.5">Expiry / Lot</th>
                <th className="py-2.5 px-2.5">Supplier</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <p className="text-sm font-medium">No matching products found.</p>
                    <p className="text-xs mt-1">Try clearing search filters or add a new product.</p>
                  </td>
                </tr>
              ) : (
                visibleProducts.map((item, rowIdx) => {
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
                          {(() => {
                            const sellable = getSellableStock(item);
                            return sellable > 0 ? (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Online: Live ({sellable})
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                Online: OOS / Blocked
                              </span>
                            );
                          })()}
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

                      {/* Actions (3-Dot Dropdown Menu) */}
                      <td className="py-3.5 px-4 text-right relative">
                        <div className="relative inline-block text-left">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(openMenuId === item.id ? null : item.id);
                            }}
                            aria-label="Product actions"
                            title="More actions"
                            className={`p-2 rounded-lg transition-colors cursor-pointer ${
                              openMenuId === item.id
                                ? "bg-slate-100 text-slate-900"
                                : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                            }`}
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {openMenuId === item.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className={`absolute right-0 z-40 w-44 rounded-xl bg-white border border-slate-200 shadow-lg py-1 text-left ${
                                visibleProducts.length > 2 && rowIdx >= visibleProducts.length - 2
                                  ? "bottom-full mb-1"
                                  : "top-full mt-1"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onOpenFefoModal(item);
                                }}
                                className="w-full px-3 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-50 flex items-center gap-2.5 cursor-pointer"
                              >
                                <Layers className="w-3.5 h-3.5 shrink-0" />
                                <span>FEFO Batches</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onOpenLogSale(item.id);
                                }}
                                className="w-full px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2.5 cursor-pointer"
                              >
                                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                                <span>Log Sale</span>
                              </button>
                              {userUid && (
                                <a
                                  href={`${window.location.origin}/?shop=${userUid}&q=${encodeURIComponent(
                                    item.name
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setOpenMenuId(null)}
                                  className="w-full px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 flex items-center gap-2.5"
                                >
                                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                  <span>View on Store</span>
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onOpenEditProduct(item);
                                }}
                                className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Edit Product</span>
                              </button>
                              <div className="my-1 border-t border-slate-100" />
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onDeleteProduct(item.id, item.name);
                                }}
                                className="w-full px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Delete Product</span>
                              </button>
                            </div>
                          )}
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
