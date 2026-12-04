import React, { useState } from 'react';
import { UploadCloud, FileText, CheckCircle2, AlertCircle, Scale, Download, RefreshCw, Sparkles, Filter, Search, ArrowRight, ShieldCheck, X } from 'lucide-react';

export default function IDPMSModule({
  items,
  summary,
  loading,
  onLoadSamples,
  onReconcileFiles,
  onExportExcel
}) {
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBoE, setSelectedBoE] = useState(null);

  const [files, setFiles] = useState({
    boes: [],
    orms: []
  });

  const handleFileChange = (e, cat) => {
    if (e.target.files && e.target.files.length > 0) {
      setFiles(prev => ({
        ...prev,
        [cat]: [...prev[cat], ...Array.from(e.target.files)]
      }));
    }
  };

  const removeFile = (cat, idx) => {
    setFiles(prev => ({
      ...prev,
      [cat]: prev[cat].filter((_, i) => i !== idx)
    }));
  };

  const handleUploadAndRun = () => {
    if (files.boes.length === 0 && files.orms.length === 0) return;
    onReconcileFiles(files);
  };

  const filteredItems = items.filter(it => {
    if (activeTab === 'MATCHED' && it.status !== 'Matched') return false;
    if (activeTab === 'PARTIAL' && it.status !== 'Partial / Exchange Variance') return false;
    if (activeTab === 'OVERDUE' && it.status !== 'Action Required - Overdue') return false;
    if (activeTab === 'EXEMPT' && !it.is_service_exempt) return false;
    if (activeTab === 'QUARTERLY' && !it.fema_quarterly_eligible) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchBoE = it.boe_number?.toLowerCase().includes(q);
      const matchInv = it.invoice_no?.toLowerCase().includes(q);
      const matchSupplier = it.supplier_name?.toLowerCase().includes(q);
      const matchOrm = it.matched_orm_ref?.toLowerCase().includes(q);
      if (!matchBoE && !matchInv && !matchSupplier && !matchOrm) return false;
    }
    return true;
  });

  const counts = {
    all: items.length,
    matched: items.filter(i => i.status === 'Matched').length,
    partial: items.filter(i => i.status === 'Partial / Exchange Variance').length,
    overdue: items.filter(i => i.status === 'Action Required - Overdue').length,
    exempt: items.filter(i => i.is_service_exempt).length,
    quarterly: items.filter(i => i.fema_quarterly_eligible).length
  };

  return (
    <div className="space-y-6">
      {/* Module Overview Banner */}
      <div className="bg-slate-900 text-white rounded-lg p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              RBI IDPMS Module • Import Trade Knock-Off
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30">
              Nov 2, 2026 Amendment Active
            </span>
          </div>
          <h2 className="text-xl font-bold mt-1 tracking-tight">
            Import Bill of Entry (BoE) & Outward Remittance (ORM) Reconciliation
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Automates three-way matching between ICEGATE Import Bills of Entry and AD Bank Form A2 / Outward Wire messages. Enforces the Nov 2, 2026 Service Import IDPMS exemption and Regulation 4(2) ₹10 Lakh quarterly self-declaration thresholds.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSamples}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-md transition-colors shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Load Mock Import Data</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Import CIF</div>
            <div className="mt-2 text-2xl font-bold font-tabular text-slate-900">
              ${summary.total_cif_usd?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              ₹{summary.total_cif_inr?.toLocaleString('en-IN', { maximumFractionDigits: 0 })} INR assessable value
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Outward Remittances</div>
            <div className="mt-2 text-2xl font-bold font-tabular text-slate-900">
              ${summary.total_paid_usd?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
            </div>
            <div className="mt-1 text-xs text-emerald-700 font-medium">
              ✓ {summary.matched_count} Matched ORM linkages
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Service Imports Exempt</span>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200 font-medium">Nov 2, 2026</span>
            </div>
            <div className="mt-2 text-2xl font-bold font-tabular text-slate-900">
              {summary.service_exempt_count} Entries
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Individuals or values ≤ ₹10L exempt from IDPMS
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Reg 4(2) Self-Declaration</span>
              <span className="text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200 font-medium">≤ ₹10 Lakhs</span>
            </div>
            <div className="mt-2 text-2xl font-bold font-tabular text-slate-900">
              {summary.quarterly_eligible_count} BoEs
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Eligible for Consolidated Quarterly Closure
            </div>
          </div>
        </div>
      )}

      {/* Upload Dropzones (Shown when empty or expandable) */}
      {items.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white border border-slate-200 rounded-lg p-6">
          {/* Dropzone 1: Import BoE */}
          <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center bg-slate-50/50">
            <div className="w-10 h-10 mx-auto rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 mb-2">
              <UploadCloud className="w-5 h-5 text-slate-600" />
            </div>
            <h4 className="text-sm font-semibold text-slate-900">Import Bills of Entry (BoE)</h4>
            <p className="text-xs text-slate-500 mt-1 mb-3">Upload ICEGATE EDI Home Consumption copies (PDF/CSV/Excel)</p>
            <label className="inline-flex items-center px-3 py-1.5 rounded text-xs font-medium bg-slate-900 text-white cursor-pointer hover:bg-slate-800">
              Browse Files
              <input type="file" multiple accept=".pdf,.csv,.xlsx,.xls" onChange={(e) => handleFileChange(e, 'boes')} className="hidden" />
            </label>
            {files.boes.length > 0 && (
              <div className="mt-3 text-xs text-slate-700 font-medium">
                {files.boes.length} file(s) selected
              </div>
            )}
          </div>

          {/* Dropzone 2: Outward Remittances */}
          <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center bg-slate-50/50">
            <div className="w-10 h-10 mx-auto rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 mb-2">
              <UploadCloud className="w-5 h-5 text-slate-600" />
            </div>
            <h4 className="text-sm font-semibold text-slate-900">Outward Remittances (ORM / Form A2)</h4>
            <p className="text-xs text-slate-500 mt-1 mb-3">Bank outward SWIFT confirmations & Form A2 statements (CSV/Excel)</p>
            <label className="inline-flex items-center px-3 py-1.5 rounded text-xs font-medium bg-slate-900 text-white cursor-pointer hover:bg-slate-800">
              Browse Files
              <input type="file" multiple accept=".csv,.xlsx,.xls" onChange={(e) => handleFileChange(e, 'orms')} className="hidden" />
            </label>
            {files.orms.length > 0 && (
              <div className="mt-3 text-xs text-slate-700 font-medium">
                {files.orms.length} file(s) selected
              </div>
            )}
          </div>

          {(files.boes.length > 0 || files.orms.length > 0) && (
            <div className="md:col-span-2 flex justify-end">
              <button
                type="button"
                onClick={handleUploadAndRun}
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800"
              >
                <span>Run IDPMS Deterministic Knock-Off</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* IDPMS Knock-Off Review Table */}
      {items.length > 0 && (
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
          {/* Controls Bar */}
          <div className="p-4 border-b border-slate-200 space-y-3 sm:space-y-0 sm:flex sm:items-center sm:justify-between">
            <div className="flex items-center space-x-1 overflow-x-auto pb-2 sm:pb-0">
              <button
                onClick={() => setActiveTab('ALL')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTab === 'ALL' ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                All BoEs ({counts.all})
              </button>
              <button
                onClick={() => setActiveTab('MATCHED')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTab === 'MATCHED' ? "bg-emerald-700 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Matched ({counts.matched})
              </button>
              <button
                onClick={() => setActiveTab('EXEMPT')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTab === 'EXEMPT' ? "bg-teal-700 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Service Exempt ({counts.exempt})
              </button>
              <button
                onClick={() => setActiveTab('QUARTERLY')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTab === 'QUARTERLY' ? "bg-amber-700 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                ≤ ₹10L Self-Decl ({counts.quarterly})
              </button>
              <button
                onClick={() => setActiveTab('OVERDUE')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTab === 'OVERDUE' ? "bg-rose-700 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Overdue ({counts.overdue})
              </button>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search BoE #, Supplier, Invoice..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-md border border-slate-300 text-xs focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <button
                onClick={onExportExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-xs shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" />
                <span>BoE Closure Dossier (.xlsx)</span>
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-4">Bill of Entry #</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Port</th>
                  <th className="py-3 px-4">Category & Importer</th>
                  <th className="py-3 px-4 text-right">CIF Value (FCY / INR)</th>
                  <th className="py-3 px-4 text-right">Matched Remittance</th>
                  <th className="py-3 px-3 text-right">FX Var %</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-left">FEMA 2026 Treatment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedBoE(item)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                      <div>{item.boe_number}</div>
                      <div className="text-[11px] text-slate-500 font-normal">{item.invoice_no}</div>
                    </td>

                    <td className="py-3 px-3 font-tabular text-slate-600 whitespace-nowrap">
                      {item.boe_date}
                    </td>

                    <td className="py-3 px-3 font-mono">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                        {item.port_code}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800 truncate max-w-[180px]">{item.supplier_name}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <span className="font-semibold">{item.import_type}</span>
                        <span>•</span>
                        <span>{item.importer_type}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 font-tabular text-right whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {item.currency === 'INR' ? `₹${item.cif_value?.toLocaleString('en-IN')}` : `$${item.cif_value?.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        ₹{item.cif_inr?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-tabular text-right whitespace-nowrap">
                      {item.paid_amount_fcy ? (
                        <div>
                          <div className="font-semibold text-slate-900">
                            {item.currency === 'INR' ? `₹${item.paid_amount_fcy?.toLocaleString('en-IN')}` : `$${item.paid_amount_fcy?.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {item.matched_orm_ref}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">No ORM traced</span>
                      )}
                    </td>

                    <td className="py-3 px-3 font-tabular text-right whitespace-nowrap font-medium">
                      {item.paid_amount_fcy ? (
                        <span className={item.variance_pct === 0 ? "text-emerald-700" : "text-amber-700"}>
                          {item.variance_pct > 0 ? `+${item.variance_pct}%` : `${item.variance_pct}%`}
                        </span>
                      ) : (
                        <span className="text-rose-600">-100%</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {item.is_service_exempt ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                          Exempt from IDPMS
                        </span>
                      ) : item.status === 'Matched' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Matched
                        </span>
                      ) : item.status === 'Partial / Exchange Variance' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          Partial / FX
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          Action Required
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      {item.fema_quarterly_eligible && !item.is_service_exempt && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-medium">
                          Reg 4(2) ≤ ₹10L Self-Decl
                        </span>
                      )}
                      {item.is_service_exempt && (
                        <span className="text-[11px] text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 font-medium">
                          Nov 2, 2026 Exempt
                        </span>
                      )}
                      {!item.fema_quarterly_eligible && !item.is_service_exempt && (
                        <span className="text-[11px] text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 font-medium">
                          Bank Dossier (&gt; ₹10L)
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex justify-between items-center">
            <span>Showing <b>{filteredItems.length}</b> of <b>{items.length}</b> BoE records</span>
            <span>FEMA IDPMS Directive • Standard knock-off window: 6 months from remittance date</span>
          </div>
        </div>
      )}

      {/* Drill-down Modal */}
      {selectedBoE && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-slate-200" />
                <h3 className="font-semibold text-base font-mono">BoE #{selectedBoE.boe_number} Details</h3>
              </div>
              <button onClick={() => setSelectedBoE(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded border border-slate-200">
                <div>
                  <div className="text-slate-500">Supplier Name</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedBoE.supplier_name}</div>
                </div>
                <div>
                  <div className="text-slate-500">Commercial Invoice</div>
                  <div className="font-mono text-slate-900 mt-0.5">{selectedBoE.invoice_no}</div>
                </div>
                <div>
                  <div className="text-slate-500">Declared CIF Value</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5">
                    ${selectedBoE.cif_value?.toLocaleString('en-US', { minimumFractionDigits: 2 })} (₹{selectedBoE.cif_inr?.toLocaleString('en-IN')})
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Outward Payment (ORM)</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5">
                    {selectedBoE.matched_orm_ref ? `${selectedBoE.matched_orm_ref} / ${selectedBoE.matched_swift_ref}` : 'Unmatched'}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded bg-slate-100 border border-slate-200">
                <div className="font-bold text-slate-800">FEMA 2026 Regulatory Finding:</div>
                <div className="text-slate-600 mt-1 leading-relaxed">{selectedBoE.status_reason}</div>
              </div>
            </div>
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setSelectedBoE(null)}
                className="px-4 py-1.5 rounded bg-slate-900 text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
