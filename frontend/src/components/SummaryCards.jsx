import React from 'react';
import { DollarSign, Landmark, Percent, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

export default function SummaryCards({ summary }) {
  if (!summary) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Card 1: Total Export FOB Value */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Export Value</span>
          <span className="text-[11px] font-medium bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
            FOB (USD)
          </span>
        </div>
        <div className="mt-2 text-2xl font-bold font-tabular text-slate-900">
          ${summary.total_fob_usd?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-semibold text-slate-700 font-tabular">{summary.total_shipping_bills}</span> Shipping Bills declared
        </div>
      </div>

      {/* Card 2: Realized Inward Remittance */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Realized Proceeds</span>
          <span className="text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded">
            Bank Credited
          </span>
        </div>
        <div className="mt-2 text-2xl font-bold font-tabular text-slate-900">
          ${summary.total_realized_usd?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
        </div>
        <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
          <span className="font-medium text-slate-700 font-tabular">
            ₹{summary.total_realized_inr?.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) || '0'}
          </span>
          <span>INR equivalent</span>
        </div>
      </div>

      {/* Card 3: Intermediary Fee / Deductions */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Allowable Deductions</span>
          <span className="text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded">
            SWIFT / Mktplace
          </span>
        </div>
        <div className="mt-2 text-2xl font-bold font-tabular text-slate-900">
          ${Math.abs(summary.total_fee_variance_usd || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div className="mt-1 text-xs text-slate-500">
          Foreign banking & marketplace fee variance
        </div>
      </div>

      {/* Card 4: EDPMS Knock-Off Compliance Rate */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">EDPMS Compliance</span>
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
            Part III FEMA
          </span>
        </div>
        <div className="mt-2 text-2xl font-bold font-tabular text-slate-900 flex items-baseline gap-2">
          <span>{summary.edpms_compliance_rate}%</span>
          <span className="text-xs font-normal text-slate-500">Regularized</span>
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs">
          <span className="text-emerald-700 font-medium font-tabular">✓ {summary.matched_count} Matched</span>
          <span className="text-slate-300">•</span>
          <span className="text-amber-700 font-medium font-tabular">~ {summary.partial_count} Partial</span>
          <span className="text-slate-300">•</span>
          <span className="text-rose-700 font-medium font-tabular">! {summary.overdue_count} Overdue</span>
        </div>
      </div>
    </div>
  );
}
