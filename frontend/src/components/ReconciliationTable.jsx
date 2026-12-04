import React, { useState, useMemo } from 'react';
import { Search, Filter, FileText, Download, CheckCircle2, AlertCircle, AlertTriangle, ExternalLink, ChevronDown, ChevronRight } from 'lucide-react';

export default function ReconciliationTable({
  items,
  onGenerateBankLetter,
  onViewDetails,
  onExportExcel
}) {
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [letterMenuOpenId, setLetterMenuOpenId] = useState(null);

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      // Tab filter
      if (activeTab === 'MATCHED' && item.status !== 'Matched') return false;
      if (activeTab === 'PARTIAL' && item.status !== 'Partial / Fee Variance') return false;
      if (activeTab === 'OVERDUE' && item.status !== 'Action Required - Overdue') return false;

      // Text search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesSb = item.sb_number?.toLowerCase().includes(q);
        const matchesInv = item.invoice_no?.toLowerCase().includes(q);
        const matchesPort = item.port_code?.toLowerCase().includes(q);
        const matchesBuyer = item.buyer_name?.toLowerCase().includes(q);
        const matchesIrm = item.matched_bank_ref?.toLowerCase().includes(q);
        if (!matchesSb && !matchesInv && !matchesPort && !matchesBuyer && !matchesIrm) {
          return false;
        }
      }
      return true;
    });
  }, [items, activeTab, searchQuery]);

  const counts = useMemo(() => {
    return {
      all: items.length,
      matched: items.filter(i => i.status === 'Matched').length,
      partial: items.filter(i => i.status === 'Partial / Fee Variance').length,
      overdue: items.filter(i => i.status === 'Action Required - Overdue').length
    };
  }, [items]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Matched':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
            Matched
          </span>
        );
      case 'Partial / Fee Variance':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
            Partial / Fee Variance
          </span>
        );
      case 'Action Required - Overdue':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
            Action Required - Overdue
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
      {/* Table Controls Header */}
      <div className="p-4 border-b border-slate-200 space-y-3 sm:space-y-0 sm:flex sm:items-center sm:justify-between">
        {/* Filter Tabs */}
        <div className="flex items-center space-x-1 border-b sm:border-b-0 pb-2 sm:pb-0 border-slate-200">
          <button
            onClick={() => setActiveTab('ALL')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'ALL'
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            All Bills ({counts.all})
          </button>
          <button
            onClick={() => setActiveTab('MATCHED')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'MATCHED'
                ? "bg-emerald-700 text-white"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            Matched ({counts.matched})
          </button>
          <button
            onClick={() => setActiveTab('PARTIAL')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'PARTIAL'
                ? "bg-amber-700 text-white"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            Partial / Fee Variance ({counts.partial})
          </button>
          <button
            onClick={() => setActiveTab('OVERDUE')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'OVERDUE'
                ? "bg-rose-700 text-white"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            Action Required ({counts.overdue})
          </button>
        </div>

        {/* Search Bar & Export Excel Action */}
        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search SB #, Invoice, Port..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-md border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
            />
          </div>

          <button
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 transition-colors shadow-xs shrink-0"
            title="Download full Excel audit report"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* Main Tabular View */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/75 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
              <th className="py-3 px-4">Shipping Bill #</th>
              <th className="py-3 px-3">Date</th>
              <th className="py-3 px-3">Port Code</th>
              <th className="py-3 px-4 text-right">Invoice Value (USD)</th>
              <th className="py-3 px-4 text-right">Matched Bank Credit</th>
              <th className="py-3 px-3 text-right">Fee / FX Var %</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-500">
                  <div className="flex flex-col items-center justify-center">
                    <AlertCircle className="w-8 h-8 text-slate-400 mb-2" />
                    <p className="text-sm font-medium text-slate-700">No matching shipping bills found</p>
                    <p className="text-xs text-slate-400 mt-1">Try adjusting your filters or search query.</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => {
                const isOverdue = item.status === 'Action Required - Overdue';
                const hasVariance = item.fee_variance_amount && item.fee_variance_amount !== 0;

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                    onClick={() => onViewDetails(item)}
                  >
                    {/* SB Number & Invoice */}
                    <td className="py-3 px-4 font-tabular">
                      <div className="font-semibold font-mono text-slate-900 group-hover:text-blue-600 transition-colors flex items-center gap-1.5">
                        <span>{item.sb_number}</span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-blue-600 transition-opacity" />
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        {item.invoice_no} • <span className="text-slate-600">{item.buyer_name}</span>
                      </div>
                    </td>

                    {/* Date */}
                    <td className="py-3 px-3 font-tabular text-slate-600 whitespace-nowrap">
                      {item.sb_date}
                    </td>

                    {/* Port Code */}
                    <td className="py-3 px-3 font-mono">
                      <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium border border-slate-200">
                        {item.port_code}
                      </span>
                    </td>

                    {/* Invoice Value (USD) */}
                    <td className="py-3 px-4 font-tabular text-right font-semibold text-slate-900 whitespace-nowrap">
                      ${item.fob_amount?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    {/* Matched Bank Credit (INR / USD) */}
                    <td className="py-3 px-4 font-tabular text-right whitespace-nowrap">
                      {item.matched_credit_fcy ? (
                        <div>
                          <div className="font-semibold text-slate-900">
                            ${item.matched_credit_fcy?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            ₹{item.matched_credit_inr?.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                            <span className="text-[10px] text-slate-400 ml-1">(@{item.exchange_rate})</span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">No credit traced</span>
                      )}
                    </td>

                    {/* Fee / FX Variance % */}
                    <td className="py-3 px-3 font-tabular text-right whitespace-nowrap">
                      {item.matched_credit_fcy ? (
                        <div>
                          <div className={`font-semibold ${
                            item.fee_variance_pct === 0 
                              ? "text-emerald-700" 
                              : Math.abs(item.fee_variance_pct) <= 6.0 
                              ? "text-amber-700" 
                              : "text-rose-700"
                          }`}>
                            {item.fee_variance_pct > 0 ? `+${item.fee_variance_pct}%` : `${item.fee_variance_pct}%`}
                          </div>
                          {hasVariance && (
                            <div className="text-[10px] text-slate-500">
                              -${Math.abs(item.fee_variance_amount).toFixed(2)}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-rose-600 font-semibold">-100.0%</span>
                      )}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {getStatusBadge(item.status)}
                    </td>

                    {/* Action Column */}
                    <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onViewDetails(item)}
                          className="px-2 py-1 rounded text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          title="View audit breakdown and FEMA notes"
                        >
                          Audit
                        </button>

                        <div className="relative inline-block text-left">
                          <button
                            type="button"
                            onClick={() => setLetterMenuOpenId(letterMenuOpenId === item.id ? null : item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition-colors"
                          >
                            <span>Bank Letter</span>
                            <ChevronDown className="w-3 h-3 text-slate-300" />
                          </button>

                          {/* Dropdown Menu for Format */}
                          {letterMenuOpenId === item.id && (
                            <div className="absolute right-0 mt-1 w-44 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20 py-1 text-left">
                              <button
                                onClick={() => {
                                  onGenerateBankLetter(item, 'pdf');
                                  setLetterMenuOpenId(null);
                                }}
                                className="w-full px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 flex items-center justify-between"
                              >
                                <span>Download PDF Letter</span>
                                <span className="text-[10px] bg-slate-100 text-slate-600 px-1 rounded">.pdf</span>
                              </button>
                              <button
                                onClick={() => {
                                  onGenerateBankLetter(item, 'docx');
                                  setLetterMenuOpenId(null);
                                }}
                                className="w-full px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 flex items-center justify-between"
                              >
                                <span>Download Word Letter</span>
                                <span className="text-[10px] bg-slate-100 text-slate-600 px-1 rounded">.docx</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Footer Summary Bar */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span>Showing <b>{filteredItems.length}</b> of <b>{items.length}</b> records</span>
          <span>•</span>
          <span className="text-slate-600">Click any row to open statutory FEMA / EDPMS audit breakdown</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-400">Tolerance: 6.0% under FED Master Direction 16/2015-16</span>
        </div>
      </div>
    </div>
  );
}
