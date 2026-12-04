import React, { useState } from "react";
import { X, Upload, FileSpreadsheet, Download, CheckCircle2, AlertTriangle, AlertCircle } from "lucide-react";
import { parseSalesCsv, generateSampleSalesCsv, downloadFile } from "../utils/csvHelper";
import { formatINR } from "../utils/calculator";

export default function CsvImportModal({ isOpen, onClose, products, onImportConfirm }) {
  const [file, setFile] = useState(null);
  const [parseResult, setParseResult] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  if (!isOpen) return null;

  const handleFileProcess = (selectedFile) => {
    if (!selectedFile) return;
    setFile(selectedFile);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === "string") {
        const result = parseSalesCsv(text, products);
        setParseResult(result);
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      handleFileProcess(droppedFile);
    }
  };

  const handleDownloadTemplate = () => {
    const csv = generateSampleSalesCsv();
    downloadFile("kiranastock_sales_template.csv", csv);
  };

  const handleConfirm = () => {
    if (!parseResult || !parseResult.rows) return;
    const validRows = parseResult.rows.filter((r) => r.isValid);
    onImportConfirm(validRows);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 space-y-4 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Upload Sales CSV</h3>
              <p className="text-xs text-slate-500">
                Import past transaction files to instantly train the AI restock algorithm
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Download sample format banner */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div className="text-slate-600">
            <span>Need the correct column format?</span>
            <span className="block text-[11px] text-slate-400">Date, Product Name, Quantity Sold, Selling Price, Payment Mode</span>
          </div>
          <button
            onClick={handleDownloadTemplate}
            className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 font-semibold border border-slate-200 shadow-xs flex items-center gap-1.5 shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Download Template</span>
          </button>
        </div>

        {/* Drag & Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${
            isDragging
              ? "border-emerald-500 bg-emerald-50/50"
              : "border-slate-300 hover:border-slate-400 bg-slate-50/50"
          }`}
        >
          <input
            type="file"
            accept=".csv,text/csv"
            id="csv-file-input"
            onChange={(e) => handleFileProcess(e.target.files?.[0])}
            className="hidden"
          />
          <label htmlFor="csv-file-input" className="cursor-pointer space-y-2 block">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div className="text-xs font-semibold text-slate-700">
              {file ? (
                <span className="text-emerald-700 font-bold">{file.name}</span>
              ) : (
                <span>Click to browse CSV file or drag &amp; drop here</span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">Standard CSV exports from Vyapar, Khatabook or Excel supported</p>
          </label>
        </div>

        {/* Validation and Preview */}
        {parseResult && (
          <div className="space-y-3">
            {/* Stats row */}
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{parseResult.validCount} valid sales rows found</span>
              </div>
              {parseResult.invalidCount > 0 && (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-50 text-rose-800 font-semibold border border-rose-200">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{parseResult.invalidCount} rows skipped</span>
                </div>
              )}
            </div>

            {/* Preview Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3">Product Name</th>
                    <th className="py-2 px-3">Quantity</th>
                    <th className="py-2 px-3">Rate</th>
                    <th className="py-2 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parseResult.rows.slice(0, 10).map((r, idx) => (
                    <tr key={idx} className={r.isValid ? "hover:bg-slate-50" : "bg-rose-50/50"}>
                      <td className="py-1.5 px-3 text-slate-600">{r.date || "-"}</td>
                      <td className="py-1.5 px-3 font-medium text-slate-900">{r.productName || r.raw}</td>
                      <td className="py-1.5 px-3 font-semibold text-slate-800">{r.quantity || "-"}</td>
                      <td className="py-1.5 px-3 text-slate-600">{r.sellingPrice ? formatINR(r.sellingPrice) : "-"}</td>
                      <td className="py-1.5 px-3">
                        {r.isValid ? (
                          <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                            {r.isMatched ? "Matched Item" : "New Item"}
                          </span>
                        ) : (
                          <span className="text-[10px] text-rose-700 font-medium">Invalid</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {parseResult.rows.length > 10 && (
              <p className="text-[10px] text-slate-400 text-center">
                Showing first 10 rows of {parseResult.rows.length} total rows
              </p>
            )}
          </div>
        )}

        {/* Modal Actions */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!parseResult || parseResult.validCount === 0}
            onClick={handleConfirm}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            Import {parseResult ? `${parseResult.validCount} Sales` : "CSV"}
          </button>
        </div>
      </div>
    </div>
  );
}
