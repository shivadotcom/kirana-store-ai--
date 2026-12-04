import React, { useState } from 'react';
import { Award, CheckCircle2, AlertTriangle, ShieldAlert, Download, RefreshCw, Sparkles, Search, Filter } from 'lucide-react';

export default function EbrcTrackerModule({
  items,
  totalClosed,
  ebrcGenerated,
  ebrcPending,
  blockedIncentives,
  loading,
  onLoadSamples,
  onExportExcel
}) {
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const filteredItems = items.filter(it => {
    if (filter === 'PENDING' && it.ebrc_status !== 'e-BRC Pending Bank Upload') return false;
    if (filter === 'GENERATED' && it.ebrc_status !== 'e-BRC Generated') return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      const mSb = it.sb_number?.toLowerCase().includes(q);
      const mInv = it.invoice_no?.toLowerCase().includes(q);
      const mBrc = it.ebrc_number?.toLowerCase().includes(q);
      const mBank = it.bank_name?.toLowerCase().includes(q);
      if (!mSb && !mInv && !mBrc && !mBank) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="bg-slate-900 text-white rounded-lg p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              DGFT Export Realization Audit
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
              Incentive Clearance Critical
            </span>
          </div>
          <h2 className="text-xl font-bold mt-1 tracking-tight">
            DGFT e-BRC Generation & Export Incentive Tracker
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Audits settled EDPMS shipping bills against the DGFT electronic Bank Realization Certificate (e-BRC) portal. Detects bank transmission failures blocking RoDTEP, Duty Drawback, and IGST refunds.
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
            <span>Load DGFT e-BRC Dump</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Audited Export Bills</div>
          <div className="mt-2 text-2xl font-bold font-tabular text-slate-900">{totalClosed} Bills</div>
          <div className="mt-1 text-xs text-slate-500">Cross-referenced with DGFT gateway</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">e-BRC Confirmed</div>
          <div className="mt-2 text-2xl font-bold font-tabular text-emerald-700">✓ {ebrcGenerated} Bills</div>
          <div className="mt-1 text-xs text-emerald-600 font-medium">RoDTEP & Drawback claims unlocked</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Pending Bank Upload</div>
          <div className="mt-2 text-2xl font-bold font-tabular text-rose-700">! {ebrcPending} Bills</div>
          <div className="mt-1 text-xs text-rose-600 font-medium">Bank transmission delayed at AD Desk</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Blocked Incentives Est.</div>
          <div className="mt-2 text-2xl font-bold font-tabular text-rose-800">
            ₹{blockedIncentives?.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <div className="mt-1 text-xs text-slate-500">Est. 4% RoDTEP + Drawback withheld</div>
        </div>
      </div>

      {/* Audit Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setFilter('ALL')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                filter === 'ALL' ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              All Audited Bills ({items.length})
            </button>
            <button
              onClick={() => setFilter('PENDING')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                filter === 'PENDING' ? "bg-rose-700 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Pending Upload ({ebrcPending})
            </button>
            <button
              onClick={() => setFilter('GENERATED')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                filter === 'GENERATED' ? "bg-emerald-700 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Generated ({ebrcGenerated})
            </button>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search SB #, e-BRC, Bank..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-md border border-slate-300 text-xs focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <button
              onClick={onExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 shadow-xs shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-rose-700" />
              <span>Missing e-BRC Escalation Sheet (.xlsx)</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4">Shipping Bill #</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Port</th>
                <th className="py-3 px-4 text-right">FOB Value (USD)</th>
                <th className="py-3 px-4 text-center">e-BRC Status</th>
                <th className="py-3 px-4">e-BRC Number & Date</th>
                <th className="py-3 px-4">Authorized Dealer Bank</th>
                <th className="py-3 px-4">Incentive Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredItems.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                    <div>{item.sb_number}</div>
                    <div className="text-[11px] text-slate-500 font-normal">{item.invoice_no}</div>
                  </td>
                  <td className="py-3 px-3 font-tabular text-slate-600 whitespace-nowrap">{item.sb_date}</td>
                  <td className="py-3 px-3 font-mono">
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                      {item.port_code}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-tabular text-right font-semibold text-slate-900 whitespace-nowrap">
                    ${item.fob_amount?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    {item.ebrc_status === 'e-BRC Generated' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        e-BRC Generated
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Pending Bank Upload
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono whitespace-nowrap">
                    {item.ebrc_number ? (
                      <div>
                        <span className="font-semibold text-slate-900">{item.ebrc_number}</span>
                        <div className="text-[11px] text-slate-500 font-sans">{item.ebrc_date}</div>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic font-sans">Awaiting Transmission</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{item.bank_name || 'HDFC Bank Ltd'}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {item.ebrc_status === 'e-BRC Generated' ? (
                      <span className="text-[11px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-medium">
                        RoDTEP & Drawback Claimable
                      </span>
                    ) : (
                      <span className="text-[11px] text-rose-800 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 font-medium font-bold">
                        Incentives Blocked
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
