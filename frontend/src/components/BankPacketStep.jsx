import React from 'react';
import { Download, FileSpreadsheet, FileText, CheckCircle2, ShieldAlert, ArrowLeft, Building2, Landmark, CheckSquare } from 'lucide-react';

export default function BankPacketStep({
  items,
  summary,
  onExportExcel,
  onGenerateBankLetter,
  onBackToReview
}) {
  const knockOffReadyItems = items.filter(
    i => i.status === 'Matched' || i.status === 'Partial / Fee Variance'
  );
  const actionRequiredItems = items.filter(
    i => i.status === 'Action Required - Overdue'
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 text-white rounded-lg p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
        <div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Step 3 of 3 • Bank Submission Package
          </span>
          <h2 className="text-xl font-bold mt-1 tracking-tight">
            Export Bank Reconciliation & EDPMS Knock-Off Packet
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Generate your complete compliance dossier for submission to your Authorized Dealer (AD) Bank Trade Services desk for Inward Remittance Message (IRM) mapping and RBI EDPMS portal closure.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBackToReview}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Table</span>
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Download Master Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* 2-Column Layout: Bank Dossier & Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Eligible Bills for IRM Creation */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Bills Eligible for Immediate EDPMS Knock-Off ({knockOffReadyItems.length})
                </h3>
              </div>
              <span className="text-xs font-mono font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                ${knockOffReadyItems.reduce((acc, it) => acc + (it.matched_credit_fcy || 0), 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} Total Realized
              </span>
            </div>

            <p className="text-xs text-slate-500 mt-2 mb-4">
              These export transactions have full or allowable-variance inward remittances linked. Click below to download the pre-filled, legally vetted Bank Request Letter for each.
            </p>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-md overflow-hidden">
              {knockOffReadyItems.map((item) => (
                <div key={item.id} className="p-3.5 bg-slate-50/50 hover:bg-slate-50 flex items-center justify-between gap-4 transition-colors">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-slate-900 text-xs">SB #{item.sb_number}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-xs font-mono text-slate-600">{item.port_code}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-xs text-slate-500 font-mono">{item.invoice_no}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                      <span>FOB: <b>${item.fob_amount?.toLocaleString('en-US', { minimumFractionDigits: 2 })}</b></span>
                      <span>→</span>
                      <span>Realized: <b className="text-slate-900">${item.matched_credit_fcy?.toLocaleString('en-US', { minimumFractionDigits: 2 })}</b> (₹{item.matched_credit_inr?.toLocaleString('en-IN')})</span>
                      {item.fee_variance_amount !== 0 && (
                        <span className="text-amber-700 font-medium">
                          (Fee: -${Math.abs(item.fee_variance_amount).toFixed(2)})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onGenerateBankLetter(item, 'docx')}
                      className="px-2.5 py-1 rounded text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition-colors"
                      title="Download as Word docx"
                    >
                      Word (.docx)
                    </button>
                    <button
                      type="button"
                      onClick={() => onGenerateBankLetter(item, 'pdf')}
                      className="px-3 py-1 rounded text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 transition-colors shadow-xs"
                      title="Download as signed PDF"
                    >
                      PDF (.pdf)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Overdue / Exception Notice */}
          {actionRequiredItems.length > 0 && (
            <div className="bg-rose-50/60 border border-rose-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-1">
                <ShieldAlert className="w-4 h-4 text-rose-700" />
                <h4 className="text-xs font-bold text-rose-900 uppercase tracking-wider">
                  Pending Attention / Overdue Shipping Bills ({actionRequiredItems.length})
                </h4>
              </div>
              <p className="text-xs text-rose-800">
                The following bills cannot be regularized automatically because no remittance is traced or the variance exceeds 6%. Issue a payment tracer to the overseas consignee to avoid caution listing on the RBI EDPMS portal.
              </p>
              <div className="mt-3 space-y-1.5">
                {actionRequiredItems.map((item) => (
                  <div key={item.id} className="text-xs bg-white/80 p-2 rounded border border-rose-200 flex justify-between items-center">
                    <span className="font-mono font-medium text-slate-800">SB #{item.sb_number} ({item.port_code}) - {item.invoice_no}</span>
                    <span className="font-mono text-rose-700 font-semibold">${item.fob_amount?.toLocaleString('en-US', { minimumFractionDigits: 2 })} Overdue</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Col: AD Bank Submission Checklist */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
              <CheckSquare className="w-4 h-4 text-slate-800" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Bank Submission Checklist
              </h3>
            </div>
            
            <ul className="mt-3 space-y-3 text-xs text-slate-600">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">1</span>
                <div>
                  <span className="font-semibold text-slate-800">Signed Request Letter</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">Print the generated PDF letter on company letterhead with official seal & signature.</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">2</span>
                <div>
                  <span className="font-semibold text-slate-800">ICEGATE Shipping Bill Copy</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">Attach the Customs Export Promotion Copy bearing the Let Export Order (LEO).</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">3</span>
                <div>
                  <span className="font-semibold text-slate-800">Commercial Invoice & Packing List</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">Corresponding invoice showing FOB value and consignee details.</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">4</span>
                <div>
                  <span className="font-semibold text-slate-800">Foreign Inward Advice / UTR</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">Bank NOSTRO credit statement referencing the inward wire.</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">5</span>
                <div>
                  <span className="font-semibold text-slate-800">FEMA Master Direction Clause</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">Declaration for allowable intermediary deductions up to 10% under Rule 16.</p>
                </div>
              </li>
            </ul>

            <div className="mt-5 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={onExportExcel}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Master Dossier (.xlsx)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
