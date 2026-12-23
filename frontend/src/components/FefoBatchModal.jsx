import React, { useState } from "react";
import {
  X,
  Layers,
  Calendar,
  Clock,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Info,
  Package,
} from "lucide-react";
import { normalizeBatches, addBatchFefo, getFefoShelfGuidance, isBatchExpired } from "../utils/fefoHelper";
import { getExpiryStatus } from "../utils/barcodeHelper";
import { formatINR } from "../utils/calculator";

export default function FefoBatchModal({
  isOpen,
  onClose,
  product,
  onUpdateProductBatches,
}) {
  const [newBatchQuantity, setNewBatchQuantity] = useState(10);
  const [newBatchExpiry, setNewBatchExpiry] = useState("");
  const [newBatchNo, setNewBatchNo] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  if (!isOpen || !product) return null;

  const batches = normalizeBatches(product);
  const guidance = getFefoShelfGuidance(product);

  const handleAddBatchSubmit = (e) => {
    e.preventDefault();
    const qty = parseInt(newBatchQuantity, 10);
    if (isNaN(qty) || qty <= 0) return;

    const newBatch = {
      id: `batch-${Date.now()}`,
      batchNo: newBatchNo.trim() || `LOT-${Math.floor(1000 + Math.random() * 9000)}`,
      quantity: qty,
      expiryDate: newBatchExpiry || "",
      purchasePrice: product.purchasePrice || 0,
      receivedDate: new Date().toISOString().split("T")[0],
    };

    const updated = addBatchFefo(product, newBatch);
    onUpdateProductBatches(updated);

    setNewBatchQuantity(10);
    setNewBatchExpiry("");
    setNewBatchNo("");
    setShowAddForm(false);
  };

  const handleToggleOffShelf = (batchId) => {
    const nowIso = new Date().toISOString();
    const updatedBatches = batches.map((b) => {
      if (b.id !== batchId) return b;
      const nextQuarantined = !b.quarantined;
      return {
        ...b,
        quarantined: nextQuarantined,
        offShelfAt: nextQuarantined ? nowIso : "",
      };
    });
    onUpdateProductBatches({ ...product, batches: updatedBatches });
  };

  const handleDeleteBatch = (batchId) => {
    const remaining = batches.filter((b) => b.id !== batchId);
    if (!remaining.length) {
      alert("At least one batch must remain. If out of stock, set quantity to 0.");
      return;
    }
    const newTotal = remaining.reduce((acc, b) => acc + (Number(b.quantity) || 0), 0);
    const active = remaining.filter((b) => b.quantity > 0);
    const earliest = active.length > 0 ? active[0].expiryDate : "";

    const updated = {
      ...product,
      currentStock: newTotal,
      expiryDate: earliest,
      batches: remaining,
    };
    onUpdateProductBatches(updated);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        {/* Mobile-First Header (zero horizontal overflow) */}
        <div className="flex items-start justify-between gap-2 px-4 py-3.5 border-b border-slate-100 shrink-0">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="p-2 rounded-xl bg-purple-100 text-purple-800 shrink-0">
              <Layers className="w-4 h-4 sm:w-5 sm:h-5 text-purple-700" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center flex-wrap gap-1.5">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                  FEFO Batch Manager
                </h3>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 whitespace-nowrap">
                  FEFO + FIFO
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium break-words mt-0.5">
                {product.name} • <b>{product.currentStock} {product.unit}</b>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-3.5 space-y-3">

        {/* Single Compact Status Strip (only when expired) */}
        {guidance.expiredBatches && guidance.expiredBatches.length > 0 && (
          <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-900">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-semibold leading-snug">
              {guidance.allExpired
                ? "All expired — pull off-shelf (RTV / write-off)"
                : `${guidance.expiredBatches.length} expired lot(s) — pull off-shelf`}
            </span>
          </div>
        )}

        {/* Batches List (FEFO Priority Order) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span>Active Batches (Sorted by Earliest Expiry)</span>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="text-xs font-semibold text-purple-700 hover:text-purple-800 flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddForm ? "Cancel" : "Add Incoming Batch"}</span>
            </button>
          </div>

          {/* Add New Batch Form (mobile-first single column -> 3 cols on sm+) */}
          {showAddForm && (
            <form onSubmit={handleAddBatchSubmit} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2.5">
              <div className="font-bold text-slate-800 text-xs">Register Incoming Batch</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Batch / Lot No.</label>
                  <input
                    type="text"
                    placeholder="e.g. LOT-26B"
                    value={newBatchNo}
                    onChange={(e) => setNewBatchNo(e.target.value)}
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Quantity ({product.unit})</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newBatchQuantity}
                    onChange={(e) => setNewBatchQuantity(e.target.value)}
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Expiry Date</label>
                  <input
                    type="date"
                    required
                    value={newBatchExpiry}
                    onChange={(e) => setNewBatchExpiry(e.target.value)}
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="px-3 py-1 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs"
                >
                  Save &amp; Insert in FEFO Order
                </button>
              </div>
            </form>
          )}

          {/* Batches Table / Cards */}
          <div className="space-y-2">
            {(() => {
              let sellableRank = 0;
              return batches.map((batch, idx) => {
                const expStatus = getExpiryStatus(batch.expiryDate, product);
                const isExpired = isBatchExpired(batch.expiryDate);
                const hasStock = Number(batch.quantity) > 0;
                if (!isExpired && hasStock) sellableRank += 1;
                const isPickFirst = !isExpired && hasStock && sellableRank === 1;

                return (
                  <div
                    key={batch.id || idx}
                    className={`p-3 rounded-xl border transition-all text-xs flex items-center justify-between gap-3 ${
                      isExpired
                        ? batch.quarantined
                          ? "bg-slate-50 border-slate-300 opacity-85"
                          : "bg-rose-50/70 border-rose-300 shadow-2xs"
                        : isPickFirst
                        ? "bg-purple-50/50 border-purple-300 shadow-2xs"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 font-mono">
                          {batch.batchNo || `Batch #${idx + 1}`}
                        </span>

                        {/* Strict FSSAI / FEFO Tag */}
                        {isExpired ? (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase ${
                              batch.quarantined
                                ? "bg-slate-700 text-white"
                                : "bg-rose-600 text-white shadow-2xs"
                            }`}
                          >
                            {batch.quarantined
                              ? "Off-Shelf ✓"
                              : "Expired • Off-Shelf"}
                          </span>
                        ) : hasStock ? (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                              isPickFirst
                                ? "bg-purple-700 text-white shadow-2xs"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {isPickFirst ? "👉 FEFO: Sell 1st (Front)" : `FEFO: Queue #${sellableRank}`}
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-400">
                            Out of Stock
                          </span>
                        )}

                        {/* Expiry Badge */}
                        {batch.expiryDate && (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] border ${expStatus.colorClass}`}>
                            {expStatus.badge}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        <span>Available: <b className="text-slate-900">{batch.quantity} {product.unit}</b></span>
                        <span>Expiry: <b>{batch.expiryDate ? expStatus.formattedDate : "No Expiry Set"}</b></span>
                        {batch.receivedDate && <span>Received: {batch.receivedDate}</span>}
                      </div>

                      {/* Physical Off-Shelf Confirmation for Expired Lots (FSSAI Audit) */}
                      {isExpired && (
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleOffShelf(batch.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer transition-colors ${
                              batch.quarantined
                                ? "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                                : "bg-rose-600 text-white border-rose-600 hover:bg-rose-700"
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>
                              {batch.quarantined
                                ? "Off-Shelf ✓ (Undo)"
                                : "Mark Off-Shelf"}
                            </span>
                          </button>
                          {batch.quarantined && batch.offShelfAt && (
                            <span className="text-[10px] text-slate-500">
                              Pulled {new Date(batch.offShelfAt).toLocaleDateString("en-IN")}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {batches.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteBatch(batch.id)}
                        title="Remove batch"
                        className="p-1 rounded text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        </div>

        </div>

        {/* Sticky Footer */}
        <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
