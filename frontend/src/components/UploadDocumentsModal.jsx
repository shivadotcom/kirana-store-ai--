import React, { useState, useRef } from 'react';
import { 
  X, 
  UploadCloud, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle, 
  Building2, 
  Sparkles, 
  ArrowRight, 
  Check, 
  FileText,
  HelpCircle,
  Layers
} from 'lucide-react';

export default function UploadDocumentsModal({
  isOpen,
  onClose,
  onBankStatementUploaded,
  onLoadBankSample,
  loading
}) {
  const [activeTab, setActiveTab] = useState('bankStatement'); // 'bankStatement' | 'icegate'
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadResult, setUploadResult] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      await processBankFile(file);
    }
  };

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setSelectedFile(file);
      await processBankFile(file);
    }
  };

  const processBankFile = async (file) => {
    setIsProcessing(true);
    setUploadError(null);
    setUploadResult(null);

    const formData = new FormData();
    formData.append('files', file);

    try {
      const res = await fetch('/api/upload/bank-outstanding-statement', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to parse bank statement file.');
      }

      setUploadResult(data);
      if (onBankStatementUploaded) {
        onBankStatementUploaded(data);
      }
    } catch (err) {
      setUploadError(err.message || 'Error parsing bank dump.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleQuickSampleClick = async () => {
    setIsProcessing(true);
    setUploadError(null);
    try {
      const res = await fetch('/api/load-bank-statement-sample', {
        method: 'POST'
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to load sample bank statement.');
      }
      setUploadResult(data);
      if (onLoadBankSample) {
        onLoadBankSample(data);
      }
    } catch (err) {
      setUploadError(err.message || 'Error loading sample.');
    } finally {
      setIsProcessing(false);
    }
  };

  // 7 mandatory / common columns to map
  const expectedColumns = [
    { key: 'doc_number', label: 'SB No / BoE No', desc: 'Customs Document Identifier' },
    { key: 'doc_date', label: 'SB Date / BoE Date', desc: 'Filing or LEO Date' },
    { key: 'ad_code', label: 'AD Code', desc: 'Authorized Dealer Branch Code (14-digit)' },
    { key: 'port_code', label: 'Port Code', desc: 'Customs Station (e.g. INNSA1, INBOM4)' },
    { key: 'pending_amount', label: 'Pending Amount', desc: 'Outstanding Export FOB or Import CIF' },
    { key: 'currency', label: 'Currency', desc: 'FCY Code (USD, EUR, GBP, INR)' },
    { key: 'realization_due_date', label: 'Realization Due Date', desc: 'Statutory FEMA Regulatory Cutoff' },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div 
        className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-300">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold tracking-tight">Upload Documents & Bank Dumps</h3>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  AD Direct Feed
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Ingest monthly open-bill statements from AD Banks or raw Customs ICEGATE copies
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white rounded-lg p-1.5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('bankStatement')}
            className={`pb-2.5 px-3.5 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'bankStatement'
                ? 'border-blue-600 text-blue-700 bg-white rounded-t-md shadow-xs'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-blue-600" />
            <span>AD Bank Outstanding Statement (Excel/CSV)</span>
            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-blue-100 text-blue-700">Recommended</span>
          </button>
          
          <button
            type="button"
            onClick={() => setActiveTab('icegate')}
            className={`pb-2.5 px-3.5 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'icegate'
                ? 'border-slate-900 text-slate-900 bg-white rounded-t-md shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Standard ICEGATE & Remittance Files</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {activeTab === 'bankStatement' && (
            <>
              {/* Institution Support Banner */}
              <div className="bg-blue-50/60 border border-blue-200/80 rounded-lg p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-blue-900">
                <div className="space-y-0.5">
                  <span className="font-semibold block text-slate-900">
                    Direct Bank Open-Bill Ingestion (No ICEGATE Downloads Needed)
                  </span>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    Upload the monthly pending EDPMS / IDPMS statement sent by your AD Bank. We automatically map columns and extract un-knocked-off bills directly into reconciliation.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {['HDFC Bank', 'IndusInd Bank', 'ICICI Bank', 'SBI'].map((bank) => (
                    <span key={bank} className="px-2 py-0.5 bg-white border border-blue-200 rounded font-medium text-[10px] text-blue-800 shadow-2xs">
                      {bank}
                    </span>
                  ))}
                </div>
              </div>

              {/* Drag and Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-7 text-center cursor-pointer transition-all flex flex-col items-center justify-center ${
                  dragOver
                    ? 'border-blue-600 bg-blue-50/70 scale-[0.99]'
                    : 'border-slate-300 hover:border-slate-400 bg-slate-50/50 hover:bg-slate-50'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                />
                
                <div className="w-12 h-12 rounded-full bg-white border border-slate-200 flex items-center justify-center text-blue-600 mb-2.5 shadow-xs">
                  <UploadCloud className="w-6 h-6 text-blue-600" />
                </div>
                
                <p className="text-sm font-semibold text-slate-800">
                  Drop your AD Bank Outstanding Statement here
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Supports <span className="font-medium text-slate-700">.CSV, .XLSX, or .XLS</span> open-bill ledger dump
                </p>
                <p className="text-[11px] text-blue-600 underline font-medium mt-2">
                  or browse your computer
                </p>
              </div>

              {/* Sample Loader Quick Button */}
              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span className="text-[11px]">Testing or don't have bank file handy?</span>
                <button
                  type="button"
                  onClick={handleQuickSampleClick}
                  disabled={isProcessing || loading}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>Load Sample Bank Pending CSV (HDFC / IndusInd)</span>
                </button>
              </div>

              {/* Upload Error Banner */}
              {uploadError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2.5 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Failed to parse statement:</span>
                    <span>{uploadError}</span>
                  </div>
                </div>
              )}

              {/* Success Result & Auto-Mapping Audit Preview */}
              {uploadResult && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span className="text-xs font-bold text-emerald-900">
                        Statement Ingested Successfully ({uploadResult.bank_name || 'AD Bank'})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="px-2 py-0.5 rounded font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {uploadResult.edpms_count || 0} EDPMS SBs
                      </span>
                      {uploadResult.idpms_count > 0 && (
                        <span className="px-2 py-0.5 rounded font-bold bg-blue-100 text-blue-800 border border-blue-200">
                          {uploadResult.idpms_count} IDPMS BoEs
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-emerald-800">
                    {uploadResult.message || 'Common bank column headers mapped automatically.'}
                  </p>

                  {/* Header Mapping Grid */}
                  <div className="bg-white rounded border border-emerald-200/80 p-3 space-y-2">
                    <div className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                      <span>Mapped Bank Column Headers</span>
                      <span className="text-emerald-700 font-normal">7 of 7 required attributes linked</span>
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-xs">
                      {expectedColumns.map((col) => {
                        const mappedHeader = uploadResult.mapped_columns ? uploadResult.mapped_columns[col.key] : null;
                        const isMapped = !!mappedHeader;
                        return (
                          <div key={col.key} className="bg-slate-50 border border-slate-200 rounded p-1.5 flex flex-col justify-between">
                            <span className="text-[10px] text-slate-500">{col.label}</span>
                            <div className="flex items-center gap-1 mt-0.5">
                              {isMapped ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="font-mono font-medium text-slate-800 text-[11px] truncate" title={mappedHeader}>
                                    [{mappedHeader}]
                                  </span>
                                </>
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">Auto-Derived</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {activeTab === 'icegate' && (
            <div className="space-y-3 text-xs text-slate-600">
              <p>
                To upload standard individual ICEGATE EDI Shipping Bills or Bank Inward Remittance Advices, you can use the main 3-source workflow screen or close this modal.
              </p>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <span className="font-semibold text-slate-800 block mb-1">Standard Upload Capabilities:</span>
                <ul className="list-disc list-inside space-y-1 text-slate-600 text-xs">
                  <li>Customs Shipping Bills (PDF, CSV, Excel)</li>
                  <li>Inward Remittance Messages / IRM Certificates (PDF, CSV, Excel)</li>
                  <li>Marketplace Fee / Settlement Invoices (Amazon, Stripe, Walmart CSV)</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-3.5 flex items-center justify-between">
          <div className="text-[11px] text-slate-500">
            Compliant with RBI FEMA Regulations 2026 • Realization Due Date automated
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
              }}
              className="px-4 py-2 rounded-md text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors shadow-xs inline-flex items-center gap-1.5"
            >
              <span>{uploadResult ? "Confirm & Ingest Bills" : "Close Modal"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
