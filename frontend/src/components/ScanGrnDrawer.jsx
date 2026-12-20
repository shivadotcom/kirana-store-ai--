import React, { useState, useEffect, useRef } from "react";
import {
  X,
  ScanBarcode,
  Search,
  Trash2,
  CheckCircle2,
  PackagePlus,
  Camera,
  Zap,
} from "lucide-react";
import { MASTER_CATALOG_REGIONS } from "../data/masterCatalog";
import {
  lookupBarcodeForInbound,
  searchCatalogWithRegion,
  upsertGrnQueueRow,
} from "../utils/inboundEngine";
import { formatINR } from "../utils/calculator";
import QuickUnknownSkuSheet from "./QuickUnknownSkuSheet";

export default function ScanGrnDrawer({
  isOpen,
  onClose,
  storeProducts = [],
  onCommitGrn,
}) {
  const [region, setRegion] = useState("all");
  const [scanInput, setScanInput] = useState("");
  const [queue, setQueue] = useState([]);
  const [statusMsg, setStatusMsg] = useState(null);
  const [unknownBarcode, setUnknownBarcode] = useState("");
  const [unknownSheetOpen, setUnknownSheetOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);

  const inputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScannerOpen(false);
  };

  useEffect(() => {
    if (isOpen) {
      setStatusMsg(null);
      setTimeout(() => inputRef.current?.focus(), 80);
    } else {
      stopCamera();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  if (!isOpen) return null;

  const processBarcode = (rawCode) => {
    const res = lookupBarcodeForInbound(rawCode, storeProducts, region);
    if (res.found) {
      setQueue((prev) =>
        upsertGrnQueueRow(prev, {
          barcode: res.barcode,
          catalogSkuId: res.catalogSkuId,
          storeProductId: res.storeProductId,
          name: res.name,
          category: res.category,
          unit: res.unit,
          quantity: 1,
          purchasePrice: res.purchasePrice,
          sellingPrice: res.sellingPrice,
          expiryDate: res.defaultExpiryDate || "",
          isFastExpirable: res.isFastExpirable,
          needsEnrichment: res.needsEnrichment,
          source: res.source,
        })
      );
      setStatusMsg({
        tone: "success",
        text: `Added +1 "${res.name}" (${res.source === "store" ? "Store match" : "Master Catalog"})`,
      });
      setScanInput("");
      inputRef.current?.focus();
    } else if (res.barcode) {
      setUnknownBarcode(res.barcode);
      setUnknownSheetOpen(true);
      setScanInput("");
    }
  };

  const handleScanKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const val = scanInput.trim();
      if (!val) return;
      // Treat numeric 8+ char input as barcode; otherwise add top search match
      if (/^\d{6,18}$/.test(val)) {
        processBarcode(val);
      } else {
        const matches = searchCatalogWithRegion(val, storeProducts, region, 1);
        if (matches.length > 0) {
          addSearchItem(matches[0]);
        } else {
          processBarcode(val);
        }
      }
    }
  };

  const addSearchItem = (item) => {
    setQueue((prev) =>
      upsertGrnQueueRow(prev, {
        barcode: item.barcode,
        catalogSkuId: item.catalogSkuId,
        storeProductId: item.storeProductId,
        name: item.name,
        category: item.category,
        unit: item.unit,
        quantity: 1,
        purchasePrice: item.purchasePrice,
        sellingPrice: item.sellingPrice,
        expiryDate: item.defaultExpiryDate || "",
        isFastExpirable: item.isFastExpirable,
        source: item.source,
      })
    );
    setStatusMsg({
      tone: "success",
      text: `Queued +1 "${item.name}"`,
    });
    setScanInput("");
    inputRef.current?.focus();
  };

  const startCamera = async () => {
    if (scannerOpen) {
      stopCamera();
      return;
    }
    if (!navigator?.mediaDevices?.getUserMedia) {
      setStatusMsg({
        tone: "warn",
        text: "Camera unavailable — use USB/Bluetooth barcode scanner or search above.",
      });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setScannerOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);

      if ("BarcodeDetector" in window) {
        const detector = new window.BarcodeDetector({
          formats: ["ean_13", "ean_8", "upc_a", "code_128"],
        });
        let lastCode = "";
        let lastTs = 0;
        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0) {
              const raw = String(codes[0].rawValue || "").trim();
              const now = Date.now();
              if (raw && (raw !== lastCode || now - lastTs > 1500)) {
                lastCode = raw;
                lastTs = now;
                processBarcode(raw);
              }
            }
          } catch {
            // ignore transient frame error
          }
          if (streamRef.current) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    } catch {
      setStatusMsg({
        tone: "warn",
        text: "Camera permission denied — scan with USB/Bluetooth gun or type barcode.",
      });
    }
  };

  const updateRow = (rowId, field, value) => {
    setQueue((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, [field]: value } : row))
    );
  };

  const removeRow = (rowId) => {
    setQueue((prev) => prev.filter((row) => row.rowId !== rowId));
  };

  const handleCommitAll = () => {
    if (queue.length === 0 || isCommitting) return;
    setIsCommitting(true);
    try {
      const commitId = `grn-${Date.now()}-${queue.length}`;
      onCommitGrn(queue, commitId);
      setQueue([]);
      setStatusMsg({
        tone: "success",
        text: "GRN committed! All FEFO batches & Clearance Radar updated.",
      });
      onClose();
    } catch (err) {
      setStatusMsg({ tone: "error", text: err?.message || "Failed to commit GRN" });
    } finally {
      setIsCommitting(false);
    }
  };

  const searchResults =
    scanInput.trim().length >= 2 && !/^\d{6,18}$/.test(scanInput.trim())
      ? searchCatalogWithRegion(scanInput, storeProducts, region, 6)
      : [];

  const totalUnits = queue.reduce((s, r) => s + (Number(r.quantity) || 0), 0);
  const totalCost = queue.reduce(
    (s, r) => s + (Number(r.quantity) || 0) * (Number(r.purchasePrice) || 0),
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/55 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-600 text-white">
              <ScanBarcode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                Scan GRN — Rapid Inbound
              </h3>
              <p className="text-[11px] text-slate-500">
                USB/Camera scan • Pre-loaded Indian FMCG Master Catalog
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scanner & Search Controls */}
        <div className="p-4 border-b border-slate-100 space-y-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                onKeyDown={handleScanKeyDown}
                placeholder="Scan EAN-13 barcode or search name/SKU..."
                className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-medium"
              />
            </div>

            <button
              type="button"
              onClick={startCamera}
              className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                scannerOpen
                  ? "bg-rose-50 border-rose-300 text-rose-700"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-emerald-50 hover:border-emerald-300"
              }`}
              title="Toggle Camera Barcode Scanner"
            >
              <Camera className="w-4 h-4" />
              <span className="hidden sm:inline">{scannerOpen ? "Stop" : "Cam"}</span>
            </button>

            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              aria-label="Catalog region filter"
              className="px-2.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium shrink-0"
            >
              {MASTER_CATALOG_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Live Camera Preview */}
          {scannerOpen && (
            <div className="rounded-xl overflow-hidden border border-emerald-300 bg-slate-900">
              <video ref={videoRef} className="w-full h-32 object-cover" muted playsInline />
            </div>
          )}

          {/* Fuzzy Master Catalog Matches */}
          {searchResults.length > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-white shadow-md divide-y divide-slate-100 max-h-44 overflow-y-auto">
              {searchResults.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => addSearchItem(item)}
                  className="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-center justify-between gap-2 text-xs cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 truncate flex items-center gap-1.5">
                      <span>{item.name}</span>
                      {item.isFastExpirable && (
                        <Zap className="w-3 h-3 text-amber-500 shrink-0" />
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {item.category} • {item.barcode || item.sku} •{" "}
                      <span className={item.source === "store" ? "text-emerald-700 font-semibold" : "text-blue-600 font-semibold"}>
                        {item.source === "store" ? "In Store" : "Master Catalog"}
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-emerald-700 shrink-0">
                    {formatINR(item.sellingPrice)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Quick Demo Scan Pills (for instant testing without USB gun) */}
          <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
            <span className="text-slate-400 font-semibold">Quick test:</span>
            {[
              { code: "8901262010012", label: "Amul Milk" },
              { code: "8901719101014", label: "Parle-G" },
              { code: "8901058852445", label: "Maggi 70g" },
              { code: "8901648010018", label: "Mother Dairy (NCR)" },
              { code: "8909999000123", label: "Unknown Barcode" },
            ].map((demo) => (
              <button
                key={demo.code}
                type="button"
                onClick={() => processBarcode(demo.code)}
                className="px-2 py-0.5 rounded-full bg-slate-100 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 font-semibold cursor-pointer"
              >
                + {demo.label}
              </button>
            ))}
          </div>

          {statusMsg && (
            <div
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 ${
                statusMsg.tone === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : statusMsg.tone === "error"
                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                  : "bg-amber-50 text-amber-800 border border-amber-200"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{statusMsg.text}</span>
            </div>
          )}
        </div>

        {/* GRN Queue List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {queue.length === 0 ? (
            <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-slate-400 space-y-2">
              <PackagePlus className="w-10 h-10 text-slate-300" />
              <div className="text-sm font-semibold text-slate-600">GRN Queue is Empty</div>
              <p className="text-xs max-w-xs">
                Scan barcodes with a USB scanner, tap camera scan, or search products above. Scanning the same barcode increments qty automatically.
              </p>
            </div>
          ) : (
            queue.map((row) => (
              <div
                key={row.rowId}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                      <span>{row.name}</span>
                      {row.isFastExpirable && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold shrink-0">
                          Fast Exp
                        </span>
                      )}
                      {row.needsEnrichment && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 text-[9px] font-bold shrink-0">
                          Enrich later
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {row.category} • {row.barcode || "No barcode"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRow(row.rowId)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Remove row"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Inline Qty / Expiry / Cost / MRP */}
                <div className="grid grid-cols-4 gap-1.5">
                  <div>
                    <label className="block text-[9px] font-semibold text-slate-500 mb-0.5">Qty</label>
                    <input
                      type="number"
                      min="1"
                      value={row.quantity}
                      onChange={(e) => updateRow(row.rowId, "quantity", Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-full px-2 py-1 text-xs font-bold bg-white border border-slate-200 rounded-lg text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold text-slate-500 mb-0.5">Expiry</label>
                    <input
                      type="date"
                      value={row.expiryDate}
                      onChange={(e) => updateRow(row.rowId, "expiryDate", e.target.value)}
                      className="w-full px-1.5 py-1 text-[10px] bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold text-slate-500 mb-0.5">Cost ₹</label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={row.purchasePrice}
                      onChange={(e) => updateRow(row.rowId, "purchasePrice", Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold text-slate-500 mb-0.5">MRP ₹</label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={row.sellingPrice}
                      onChange={(e) => updateRow(row.rowId, "sellingPrice", Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              {queue.length} SKUs • {totalUnits} units
            </div>
            <div className="text-base font-black text-emerald-700">
              {formatINR(totalCost)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={queue.length === 0 || isCommitting}
              onClick={handleCommitAll}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              Commit All ({queue.length})
            </button>
          </div>
        </div>
      </div>

      {/* Unknown Barcode 3-Field Fast-Capture Sheet */}
      <QuickUnknownSkuSheet
        isOpen={unknownSheetOpen}
        barcode={unknownBarcode}
        onClose={() => {
          setUnknownSheetOpen(false);
          setTimeout(() => inputRef.current?.focus(), 60);
        }}
        onAddToQueue={(newRow) => {
          setQueue((prev) => upsertGrnQueueRow(prev, newRow));
          setStatusMsg({
            tone: "success",
            text: `Fast-captured "${newRow.name}" (flagged Enrich later)`,
          });
        }}
      />
    </div>
  );
}
