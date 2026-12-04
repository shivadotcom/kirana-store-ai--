import React, { useState, useRef } from 'react';
import { 
  UploadCloud, 
  FileText, 
  Check, 
  AlertCircle, 
  ArrowRight, 
  Sparkles, 
  X, 
  FileSpreadsheet, 
  Building2, 
  Layers,
  CheckCircle2
} from 'lucide-react';

export default function UploadZone({
  onUploadAndReconcile,
  onLoadSamples,
  loading,
  files,
  setFiles,
  uploadedStats,
  onOpenUploadModal,
  onLoadBankSample,
  bankStatementData
}) {
  const [dragOverCategory, setDragOverCategory] = useState(null);
  const [bankFileLoading, setBankFileLoading] = useState(false);
  const [bankFileError, setBankFileError] = useState(null);

  const sbInputRef = useRef(null);
  const bankInputRef = useRef(null);
  const settleInputRef = useRef(null);
  const bankStmtInputRef = useRef(null);

  const handleDragOver = (e, category) => {
    e.preventDefault();
    setDragOverCategory(category);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOverCategory(null);
  };

  const handleDrop = async (e, category) => {
    e.preventDefault();
    setDragOverCategory(null);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      if (category === 'bankOutstandingStatement') {
        const file = e.dataTransfer.files[0];
        await handleDirectBankUpload(file);
      } else {
        const newFiles = Array.from(e.dataTransfer.files);
        setFiles(prev => ({
          ...prev,
          [category]: [...(prev[category] || []), ...newFiles]
        }));
      }
    }
  };

  const handleFileInputChange = async (e, category) => {
    if (e.target.files && e.target.files.length > 0) {
      if (category === 'bankOutstandingStatement') {
        const file = e.target.files[0];
        await handleDirectBankUpload(file);
      } else {
        const newFiles = Array.from(e.target.files);
        setFiles(prev => ({
          ...prev,
          [category]: [...(prev[category] || []), ...newFiles]
        }));
      }
    }
  };

  const handleDirectBankUpload = async (file) => {
    setBankFileLoading(true);
    setBankFileError(null);
    try {
      const fd = new FormData();
      fd.append('files', file);
      const res = await fetch('/api/upload/bank-outstanding-statement', {
        method: 'POST',
        body: fd
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to parse bank open dump');
      setFiles(prev => ({
        ...prev,
        bankOutstandingStatement: [file]
      }));
      if (onLoadBankSample) {
        onLoadBankSample(data);
      }
    } catch (err) {
      setBankFileError(err.message || 'Error parsing bank statement');
    } finally {
      setBankFileLoading(false);
    }
  };

  const removeFile = (category, index) => {
    setFiles(prev => ({
      ...prev,
      [category]: prev[category].filter((_, i) => i !== index)
    }));
  };

  const totalFiles = (files.shippingBills?.length || 0) + 
                     (files.bankStatements?.length || 0) + 
                     (files.settlements?.length || 0) +
                     (files.bankOutstandingStatement?.length || 0);

  return (
    <div className="space-y-6">
      {/* Informational Guidance Banner */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Export Financial Documents Ingestion Pipeline
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
              AD Bank Direct Feed Active
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-0.5 max-w-3xl">
            Upload your monthly open-bill statement dump from your AD Bank (HDFC, IndusInd, ICICI, SBI) or individual ICEGATE Shipping Bills and IRM remittance advices for deterministic reconciliation under FEMA 2026.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenUploadModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors shadow-xs"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Upload Documents Modal</span>
          </button>

          <button
            type="button"
            onClick={onLoadSamples}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100 transition-colors shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Load Sample Data Folder</span>
          </button>
        </div>
      </div>

      {/* 4 Drag-and-Drop Zones (3 Traditional + 1 Dedicated AD Bank Feed) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Source D: AD Bank Outstanding Statement (PROMINENT FIRST / DEDICATED) */}
        <div className="flex flex-col bg-white rounded-lg border-2 border-blue-200/90 p-4 shadow-xs relative">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" />
              <span>Bank Open Dump</span>
            </span>
            <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-200">
              Excel / CSV
            </span>
          </div>
          <h3 className="text-sm font-semibold text-slate-900 mb-0.5">
            AD Bank Statement
          </h3>
          <p className="text-[11px] text-slate-500 mb-3 leading-tight">
            Monthly open EDPMS / IDPMS dump from HDFC, IndusInd, ICICI, or SBI. Auto-maps SB/BoE No, Due Date & Pending Amount.
          </p>

          <div
            onDragOver={(e) => handleDragOver(e, 'bankOutstandingStatement')}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, 'bankOutstandingStatement')}
            onClick={() => bankStmtInputRef.current?.click()}
            className={`border-2 border-dashed rounded-md p-4 text-center cursor-pointer transition-colors flex-1 flex flex-col items-center justify-center ${
              dragOverCategory === 'bankOutstandingStatement'
                ? "border-blue-600 bg-blue-50/70"
                : "border-blue-300 hover:border-blue-500 bg-blue-50/30"
            }`}
          >
            <input
              type="file"
              ref={bankStmtInputRef}
              accept=".csv,.xlsx,.xls"
              onChange={(e) => handleFileInputChange(e, 'bankOutstandingStatement')}
              className="hidden"
            />
            <div className="w-9 h-9 rounded-full bg-white border border-blue-200 flex items-center justify-center text-blue-600 mb-1.5 shadow-2xs">
              <UploadCloud className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-xs font-semibold text-blue-900">
              Drop AD Bank Dump Here
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              or <span className="text-blue-700 underline font-semibold">browse file</span>
            </p>
          </div>

          {/* Quick Sample Button inside card */}
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation();
                setBankFileLoading(true);
                try {
                  const res = await fetch('/api/load-bank-statement-sample', { method: 'POST' });
                  const data = await res.json();
                  if (onLoadBankSample) onLoadBankSample(data);
                } finally {
                  setBankFileLoading(false);
                }
              }}
              disabled={bankFileLoading || loading}
              className="text-[11px] font-medium text-blue-700 hover:text-blue-900 inline-flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3 text-amber-600" />
              <span>Load Mock HDFC Dump</span>
            </button>
          </div>

          {/* Status feedback */}
          {bankStatementData && (
            <div className="mt-2 bg-emerald-50 border border-emerald-200 rounded p-1.5 text-[10px] text-emerald-800 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="truncate">Auto-mapped from {bankStatementData.bank_name || 'Bank'}</span>
            </div>
          )}

          {bankFileError && (
            <div className="mt-2 bg-red-50 border border-red-200 rounded p-1.5 text-[10px] text-red-700">
              {bankFileError}
            </div>
          )}
        </div>

        {/* Zone 1: Shipping Bills (Source A) */}
        <div className="flex flex-col bg-white rounded-lg border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Source A</span>
            <span className="text-[10px] font-medium bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              PDF / CSV / Excel
            </span>
          </div>
          <h3 className="text-sm font-semibold text-slate-900 mb-0.5">
            Shipping Bills (SB)
          </h3>
          <p className="text-[11px] text-slate-500 mb-3 leading-tight">
            ICEGATE Customs Export Copy, EDI shipping bill PDF, or export ledger CSV.
          </p>

          <div
            onDragOver={(e) => handleDragOver(e, 'shippingBills')}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, 'shippingBills')}
            onClick={() => sbInputRef.current?.click()}
            className={`border-2 border-dashed rounded-md p-4 text-center cursor-pointer transition-colors flex-1 flex flex-col items-center justify-center ${
              dragOverCategory === 'shippingBills'
                ? "border-slate-800 bg-slate-50"
                : "border-slate-300 hover:border-slate-400 bg-slate-50/50"
            }`}
          >
            <input
              type="file"
              ref={sbInputRef}
              multiple
              accept=".pdf,.csv,.xlsx,.xls"
              onChange={(e) => handleFileInputChange(e, 'shippingBills')}
              className="hidden"
            />
            <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 mb-1.5 shadow-2xs">
              <UploadCloud className="w-4 h-4 text-slate-600" />
            </div>
            <p className="text-xs font-medium text-slate-800">
              Drop Shipping Bills
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              or <span className="text-slate-900 font-semibold underline">browse</span>
            </p>
          </div>

          {files.shippingBills?.length > 0 && (
            <div className="mt-2 space-y-1 max-h-24 overflow-y-auto">
              {files.shippingBills.map((f, i) => (
                <div key={i} className="flex items-center justify-between text-[11px] bg-slate-50 px-2 py-1 rounded border border-slate-200">
                  <span className="truncate font-medium text-slate-700">{f.name}</span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeFile('shippingBills', i); }}
                    className="text-slate-400 hover:text-slate-700 ml-1.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Zone 2: Bank Inward Remittances (Source B) */}
        <div className="flex flex-col bg-white rounded-lg border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Source B</span>
            <span className="text-[10px] font-medium bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              PDF / CSV / Excel
            </span>
          </div>
          <h3 className="text-sm font-semibold text-slate-900 mb-0.5">
            Bank Remittances (IRM)
          </h3>
          <p className="text-[11px] text-slate-500 mb-3 leading-tight">
            Inward wire advices, UTR notices, HDFC/ICICI/SBI export credit statements.
          </p>

          <div
            onDragOver={(e) => handleDragOver(e, 'bankStatements')}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, 'bankStatements')}
            onClick={() => bankInputRef.current?.click()}
            className={`border-2 border-dashed rounded-md p-4 text-center cursor-pointer transition-colors flex-1 flex flex-col items-center justify-center ${
              dragOverCategory === 'bankStatements'
                ? "border-slate-800 bg-slate-50"
                : "border-slate-300 hover:border-slate-400 bg-slate-50/50"
            }`}
          >
            <input
              type="file"
              ref={bankInputRef}
              multiple
              accept=".pdf,.csv,.xlsx,.xls"
              onChange={(e) => handleFileInputChange(e, 'bankStatements')}
              className="hidden"
            />
            <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 mb-1.5 shadow-2xs">
              <UploadCloud className="w-4 h-4 text-slate-600" />
            </div>
            <p className="text-xs font-medium text-slate-800">
              Drop IRM Advices
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              or <span className="text-slate-900 font-semibold underline">browse</span>
            </p>
          </div>

          {files.bankStatements?.length > 0 && (
            <div className="mt-2 space-y-1 max-h-24 overflow-y-auto">
              {files.bankStatements.map((f, i) => (
                <div key={i} className="flex items-center justify-between text-[11px] bg-slate-50 px-2 py-1 rounded border border-slate-200">
                  <span className="truncate font-medium text-slate-700">{f.name}</span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeFile('bankStatements', i); }}
                    className="text-slate-400 hover:text-slate-700 ml-1.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Zone 3: Marketplace Settlement / Commercial Invoices (Source C) */}
        <div className="flex flex-col bg-white rounded-lg border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Source C</span>
            <span className="text-[10px] font-medium bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              CSV / Excel
            </span>
          </div>
          <h3 className="text-sm font-semibold text-slate-900 mb-0.5">
            Marketplace / Invoices
          </h3>
          <p className="text-[11px] text-slate-500 mb-3 leading-tight">
            Amazon / Walmart / Stripe payout reports with gross sales and fee deductions.
          </p>

          <div
            onDragOver={(e) => handleDragOver(e, 'settlements')}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, 'settlements')}
            onClick={() => settleInputRef.current?.click()}
            className={`border-2 border-dashed rounded-md p-4 text-center cursor-pointer transition-colors flex-1 flex flex-col items-center justify-center ${
              dragOverCategory === 'settlements'
                ? "border-slate-800 bg-slate-50"
                : "border-slate-300 hover:border-slate-400 bg-slate-50/50"
            }`}
          >
            <input
              type="file"
              ref={settleInputRef}
              multiple
              accept=".csv,.xlsx,.xls"
              onChange={(e) => handleFileInputChange(e, 'settlements')}
              className="hidden"
            />
            <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 mb-1.5 shadow-2xs">
              <UploadCloud className="w-4 h-4 text-slate-600" />
            </div>
            <p className="text-xs font-medium text-slate-800">
              Drop Settlements
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              or <span className="text-slate-900 font-semibold underline">browse</span>
            </p>
          </div>

          {files.settlements?.length > 0 && (
            <div className="mt-2 space-y-1 max-h-24 overflow-y-auto">
              {files.settlements.map((f, i) => (
                <div key={i} className="flex items-center justify-between text-[11px] bg-slate-50 px-2 py-1 rounded border border-slate-200">
                  <span className="truncate font-medium text-slate-700">{f.name}</span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeFile('settlements', i); }}
                    className="text-slate-400 hover:text-slate-700 ml-1.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upload Actions & Reconcile Button */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="text-xs text-slate-600">
            Selected for processing:{" "}
            <span className="font-semibold text-slate-900 font-tabular">{totalFiles}</span> files
            ({files.shippingBills?.length || 0} SBs, {files.bankStatements?.length || 0} Bank IRMs, {files.settlements?.length || 0} Settlements, {files.bankOutstandingStatement?.length || 0} AD Bank dumps)
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={onUploadAndReconcile}
            disabled={totalFiles === 0 || loading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>Parsing Documents & Matching...</span>
              </>
            ) : (
              <>
                <span>Run Deterministic Auto-Reconciliation</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
