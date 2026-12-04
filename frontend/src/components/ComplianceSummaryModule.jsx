import React from 'react';
import { Scale, Clock, AlertTriangle, ShieldCheck, Download, FileText, FileSpreadsheet, CheckCircle2 } from 'lucide-react';

export default function ComplianceSummaryModule({
  complianceData,
  onDownloadDocx,
  onDownloadPdf,
  onDownloadExcel,
  loading
}) {
  const comp = complianceData || {
    total_quarterly_eligible_entries: 0,
    total_quarterly_eligible_inr: 0,
    export_quarterly_eligible_count: 0,
    import_quarterly_eligible_count: 0,
    approaching_deadline_count: 0,
    overdue_bills_count: 0,
    ebrc_pending_count: 0,
    ebrc_blocked_incentives_est_inr: 0,
    active_regulations: []
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-lg p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
              Reserve Bank of India • FEMA 2026 Master Directive
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-white/10 text-white border border-white/20">
              Audited as of Nov 14, 2026
            </span>
          </div>
          <h2 className="text-xl font-bold mt-1 tracking-tight">
            RBI FEMA 2026 Trade Compliance Executive Dashboard
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Consolidated regulatory tracking across EDPMS (Exports), IDPMS (Imports), and DGFT e-BRC systems reflecting the October 1, 2026 framework and subsequent September 22 & November 2, 2026 statutory amendments.
          </p>
        </div>

        {/* 1-Click Action Hub */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={onDownloadDocx}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-white hover:bg-slate-100 text-slate-900 transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5 text-slate-700" />
            <span>Reg 4(2) Declaration (.docx)</span>
          </button>
          <button
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Reg 4(2) Declaration (.pdf)</span>
          </button>
          <button
            onClick={onDownloadExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-colors shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Quarterly Schedule (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* 4 Core Compliance Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Regulation 4(2) Consolidated Quarterly Self-Declaration */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Reg 4(2) Self-Declaration</span>
            <span className="text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded">≤ ₹10 Lakhs</span>
          </div>
          <div className="mt-2 text-2xl font-bold font-tabular text-slate-900">
            {comp.total_quarterly_eligible_entries} Entries
          </div>
          <div className="mt-1 text-xs text-slate-500 font-tabular font-medium">
            ₹{comp.total_quarterly_eligible_inr?.toLocaleString('en-IN', { maximumFractionDigits: 0 })} aggregate value
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
            <span>{comp.export_quarterly_eligible_count} Exports</span>
            <span>•</span>
            <span>{comp.import_quarterly_eligible_count} Imports</span>
          </div>
        </div>

        {/* Card 2: Approaching Realization Deadline */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Approaching Deadline</span>
            <span className="text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded">7.5m - 9m / 10.5m - 12m</span>
          </div>
          <div className="mt-2 text-2xl font-bold font-tabular text-amber-700">
            {comp.approaching_deadline_count} Bills
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Within 45 days of statutory cutoff
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-amber-800 font-medium">
            Action: Issue buyer payment reminder
          </div>
        </div>

        {/* Card 3: Overdue Statutory Bills */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Overdue Bills</span>
            <span className="text-[10px] font-semibold bg-rose-50 text-rose-800 border border-rose-200 px-1.5 py-0.5 rounded">&gt; 9m (FX) / &gt; 12m (INR)</span>
          </div>
          <div className="mt-2 text-2xl font-bold font-tabular text-rose-700">
            {comp.overdue_bills_count} Bills
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Exceeded FEMA statutory limits
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-rose-800 font-medium">
            Risk: RBI EDPMS Caution Listing
          </div>
        </div>

        {/* Card 4: Missing e-BRCs / Blocked Incentives */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">e-BRC Pending Bank</span>
            <span className="text-[10px] font-semibold bg-rose-50 text-rose-800 border border-rose-200 px-1.5 py-0.5 rounded">DGFT Audit</span>
          </div>
          <div className="mt-2 text-2xl font-bold font-tabular text-slate-900">
            {comp.ebrc_pending_count} Pending
          </div>
          <div className="mt-1 text-xs text-rose-700 font-bold font-tabular">
            ₹{comp.ebrc_blocked_incentives_est_inr?.toLocaleString('en-IN', { maximumFractionDigits: 0 })} Blocked
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
            RoDTEP, Drawback & IGST withheld
          </div>
        </div>
      </div>

      {/* Regulatory Matrix & Provisions Details */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
          <ShieldCheck className="w-5 h-5 text-slate-900" />
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Active RBI FEMA 2026 Regulatory Framework
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600">
          <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-1.5">
            <span className="font-bold text-slate-900">1. Consolidated Quarterly Self-Declaration (Reg 4(2)):</span>
            <p className="leading-relaxed">
              Exporters and importers with individual transaction values up to <b>INR 10,00,000</b> (Rupees Ten Lakhs) are entitled to knock off and close EDPMS/IDPMS entries via consolidated quarterly self-declaration without requiring individual case-by-case bank write-off certificates for deductions, marketplace fees, or buyer discounts.
            </p>
          </div>

          <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-1.5">
            <span className="font-bold text-slate-900">2. Realization Deadlines (Rule 9):</span>
            <p className="leading-relaxed">
              Standard export realization timeframe for foreign currency (USD/EUR/GBP) is <b>9 months</b> from shipment date (alerted at 7.5 months). For export invoices designated in Indian Rupees (INR) under Special Rupee Vostro Accounts (SRVA), the realization window is extended to <b>12 months</b> (alerted at 10.5 months).
            </p>
          </div>

          <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-1.5">
            <span className="font-bold text-slate-900">3. Nov 2, 2026 Service Import IDPMS Exemption:</span>
            <p className="leading-relaxed">
              Per the November 2, 2026 amendment to IDPMS master directions, service imports are completely exempt from IDPMS monitoring when imported by <b>Individuals</b> (sole proprietorships/consumers) or when the invoice value is at or below <b>INR 10,00,000</b>. Corporate service imports exceeding INR 10 Lakh remain tracked.
            </p>
          </div>

          <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-1.5">
            <span className="font-bold text-slate-900">4. DGFT e-BRC & Incentive Release:</span>
            <p className="leading-relaxed">
              Following EDPMS closure by the Authorized Dealer Category-I bank, the bank is legally obligated to transmit electronic realization advice to the DGFT e-BRC server. The platform automatically tracks realization vs. e-BRC generation to prevent blockage of RoDTEP and Duty Drawback cash credits.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
