import React from 'react';
import { X, FileText, Download, Building, Landmark, CheckCircle2, AlertTriangle, ShieldCheck, Scale } from 'lucide-react';

export default function DetailModal({ item, onClose, onGenerateBankLetter }) {
  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-3xl w-full border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-slate-800 flex items-center justify-center text-slate-200">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold font-mono tracking-tight">
                  SB #{item.sb_number}
                </h3>
                <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-200 border border-slate-700">
                  Port: {item.port_code}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Customs Export Declaration & Bank Payment Audit Trail
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Status & Compliance Banner */}
          <div className={`p-4 rounded-md border flex items-start gap-3 ${
            item.status === 'Matched'
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : item.status === 'Partial / Fee Variance'
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}>
            {item.status === 'Matched' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : item.status === 'Partial / Fee Variance' ? (
              <Scale className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider">
                Reconciliation Status: {item.status}
              </div>
              <p className="text-xs mt-0.5 font-medium">
                {item.status_reason}
              </p>
              <div className="mt-2 text-[11px] opacity-90 flex items-center gap-3">
                <span>Matching Method: <b>{item.match_method}</b></span>
                <span>•</span>
                <span>EDPMS Directive: <b>{item.edpms_status}</b></span>
              </div>
            </div>
          </div>

          {/* 2-Column Comparison Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Column 1: Customs Shipping Bill (ICEGATE) */}
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-200">
                <Building className="w-4 h-4 text-slate-700" />
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  ICEGATE Customs Copy
                </h4>
              </div>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Shipping Bill #</dt>
                  <dd className="font-mono font-semibold text-slate-900">{item.sb_number}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Date of Export</dt>
                  <dd className="font-tabular text-slate-900">{item.sb_date}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Customs Port</dt>
                  <dd className="font-mono text-slate-900">{item.port_code}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Commercial Invoice</dt>
                  <dd className="font-mono text-slate-900">{item.invoice_no}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Overseas Consignee</dt>
                  <dd className="font-medium text-slate-900 truncate max-w-[180px]">{item.buyer_name}</dd>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-semibold">
                  <dt className="text-slate-700">Declared FOB Value</dt>
                  <dd className="font-mono text-slate-900">${item.fob_amount?.toLocaleString('en-US', { minimumFractionDigits: 2 })}</dd>
                </div>
              </dl>
            </div>

            {/* Column 2: Bank Realization / IRM */}
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-200">
                <Landmark className="w-4 h-4 text-slate-700" />
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Bank Realization (IRM)
                </h4>
              </div>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Bank Reference (IRM/UTR)</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {item.matched_bank_ref || <span className="text-rose-600 font-normal italic">Pending</span>}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Value / Settlement Date</dt>
                  <dd className="font-tabular text-slate-900">{item.settlement_date || 'N/A'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Exchange Rate (INR/USD)</dt>
                  <dd className="font-tabular text-slate-900">
                    {item.exchange_rate ? `₹${item.exchange_rate.toFixed(2)}` : 'N/A'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Inward FCY Credited</dt>
                  <dd className="font-mono text-slate-900">
                    {item.matched_credit_fcy ? `$${item.matched_credit_fcy?.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : 'N/A'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Net INR Realized</dt>
                  <dd className="font-mono text-slate-900">
                    {item.matched_credit_inr ? `₹${item.matched_credit_inr?.toLocaleString('en-IN', { minimumFractionDigits: 0 })}` : 'N/A'}
                  </dd>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-semibold">
                  <dt className="text-slate-700">Variance / Fee Deduction</dt>
                  <dd className="font-mono text-slate-900">
                    {item.matched_credit_fcy ? (
                      <span className={item.fee_variance_pct === 0 ? "text-emerald-700" : "text-amber-700"}>
                        -${Math.abs(item.fee_variance_amount).toFixed(2)} ({item.fee_variance_pct}%)
                      </span>
                    ) : (
                      <span className="text-rose-600">-$100.0%</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* FEMA & RBI Master Direction Compliance Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="w-4 h-4 text-slate-700" />
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                RBI Master Direction 16/2015-16 Compliance Note
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {item.breakdown?.rbi_guideline_note || "AD Category-I banks are empowered to knock off EDPMS entries against IRMs where deductions towards customary banking charges, foreign commission, or marketplace fees do not exceed 10% of FOB value."}
            </p>
            <div className="mt-3 flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5 text-slate-700">
                <span className="font-semibold">Allowable Deduction:</span>
                <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                  item.allowable_deduction ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                }`}>
                  {item.allowable_deduction ? "YES - ELIGIBLE" : "ACTION REQUIRED"}
                </span>
              </div>
              <div className="text-slate-500">
                Statutory Window: 9 Months from date of export
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            Generate formal request letter for HDFC / ICICI / SBI Authorized Dealer Desk.
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onGenerateBankLetter(item, 'docx')}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Word Letter (.docx)</span>
            </button>
            <button
              type="button"
              onClick={() => onGenerateBankLetter(item, 'pdf')}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5 text-slate-200" />
              <span>PDF Letter (.pdf)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
