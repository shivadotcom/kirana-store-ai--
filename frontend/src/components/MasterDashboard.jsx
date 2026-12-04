import React, { useState } from 'react';
import { 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  FileCheck2, 
  ArrowRight, 
  Search, 
  Filter, 
  ShieldAlert, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Award,
  ExternalLink,
  ChevronRight,
  Sparkles
} from 'lucide-react';

// Format currency as Indian Rupee (₹ en-IN) with tabular numbers
export function formatINR(val) {
  if (val === null || val === undefined || isNaN(val)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 2
  }).format(val);
}

export default function MasterDashboard({
  dashboardData,
  onNavigateModule,
  onResolveItem,
  onLoadSamples,
  loading
}) {
  const [priorityFilter, setPriorityFilter] = useState('ALL'); // 'ALL' | 'P1' | 'P2' | 'P3'
  const [searchQuery, setSearchQuery] = useState('');

  const kpis = dashboardData?.executive_kpis || {
    overdue_count: 0,
    overdue_inr: 0,
    approaching_count: 0,
    approaching_inr: 0,
    quarterly_eligible_count: 0,
    quarterly_eligible_inr: 0,
    ebrc_pending_count: 0,
    ebrc_pending_inr: 0
  };

  const accuracy = dashboardData?.accuracy_strip || {
    total_entries: 0,
    matched_entries: 0,
    auto_match_accuracy_pct: 0,
    total_volume_inr: 0,
    edpms_count: 0,
    edpms_matched: 0,
    edpms_overdue: 0,
    idpms_count: 0,
    idpms_matched: 0,
    idpms_overdue: 0,
    ebrc_count: 0,
    ebrc_pending: 0
  };

  const priorityQueue = dashboardData?.priority_queue || [];

  // Filter priority queue
  const filteredQueue = priorityQueue.filter((item) => {
    if (priorityFilter === 'P1' && item.priority_level !== 'P1') return false;
    if (priorityFilter === 'P2' && item.priority_level !== 'P2') return false;
    if (priorityFilter === 'P3' && item.priority_level !== 'P3') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchDoc = item.doc_number?.toLowerCase().includes(q);
      const matchParty = item.counterparty?.toLowerCase().includes(q);
      const matchPort = item.port_code?.toLowerCase().includes(q);
      const matchAction = item.recommended_action?.toLowerCase().includes(q);
      const matchModule = item.module?.toLowerCase().includes(q);
      if (!matchDoc && !matchParty && !matchPort && !matchAction && !matchModule) {
        return false;
      }
    }
    return true;
  });

  const p1Count = priorityQueue.filter(i => i.priority_level === 'P1').length;
  const p2Count = priorityQueue.filter(i => i.priority_level === 'P2').length;
  const p3Count = priorityQueue.filter(i => i.priority_level === 'P3').length;

  return (
    <div className="space-y-6">
      {/* 1. Header & Command Center Overview Banner */}
      <div className="bg-slate-900 text-white rounded-lg p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              RBI FEMA 2026 • Trade Compliance Command Center
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
              Cross-Module Central Feed
            </span>
          </div>
          <h2 className="text-xl font-bold mt-1 tracking-tight">
            Executive Risk & Operational Action Center
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
            Consolidated oversight across EDPMS export knock-offs, IDPMS import bills, and DGFT e-BRCs. Tracks statutory realization cutoffs, RBI caution-list triggers, and Regulation 4(2) ₹10 Lakh quarterly self-declaration pools.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSamples}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded transition-colors shadow-xs"
            title="Reload realistic mock trade data across all modules"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Refresh Mock Data</span>
          </button>
        </div>
      </div>

      {/* 2. Executive Risk & Cash-Flow Strip (4 Compact KPI Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: RBI Caution-List Risk (Overdue) */}
        <div 
          onClick={() => setPriorityFilter('P1')}
          className={`cursor-pointer rounded-lg border p-4 transition-all hover:shadow-xs ${
            kpis.overdue_count > 0 
              ? 'bg-rose-50/70 border-rose-200 text-rose-950 hover:bg-rose-50' 
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
              Caution-List Risk
            </span>
            <span className={`w-2 h-2 rounded-full ${kpis.overdue_count > 0 ? 'bg-rose-600 animate-pulse' : 'bg-emerald-500'}`} />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-tabular tracking-tight text-slate-900">
              {kpis.overdue_count}
              <span className="text-xs font-normal text-slate-500 ml-1">bills</span>
            </span>
            <span className={`text-xs font-bold font-tabular ${kpis.overdue_count > 0 ? 'text-rose-700' : 'text-slate-600'}`}>
              {formatINR(kpis.overdue_inr)}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
            <span>Exceeds 9m FX / 12m INR limit</span>
          </p>
        </div>

        {/* Card 2: Due Within 30 Days */}
        <div 
          onClick={() => setPriorityFilter('P2')}
          className="cursor-pointer rounded-lg border border-amber-200 bg-amber-50/60 p-4 transition-all hover:bg-amber-50 hover:shadow-xs text-amber-950"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800 uppercase tracking-wider">
              Due Within 30 Days
            </span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-tabular tracking-tight text-slate-900">
              {kpis.approaching_count}
              <span className="text-xs font-normal text-slate-500 ml-1">entries</span>
            </span>
            <span className="text-xs font-bold font-tabular text-amber-800">
              {formatINR(kpis.approaching_inr)}
            </span>
          </div>
          <p className="text-[11px] text-amber-800 mt-2 flex items-center gap-1">
            <span>Approaching statutory cutoff</span>
          </p>
        </div>

        {/* Card 3: Reg 4(2) Quick-Close Pool (<= ₹10L) */}
        <div 
          onClick={() => setPriorityFilter('P3')}
          className="cursor-pointer rounded-lg border border-sky-200 bg-sky-50/60 p-4 transition-all hover:bg-sky-50 hover:shadow-xs text-sky-950"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sky-800 uppercase tracking-wider">
              Reg 4(2) Pool (≤ ₹10L)
            </span>
            <FileCheck2 className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-tabular tracking-tight text-slate-900">
              {kpis.quarterly_eligible_count}
              <span className="text-xs font-normal text-slate-500 ml-1">entries</span>
            </span>
            <span className="text-xs font-bold font-tabular text-sky-800">
              {formatINR(kpis.quarterly_eligible_inr)}
            </span>
          </div>
          <p className="text-[11px] text-sky-800 mt-2 flex items-center gap-1">
            <span>Quarterly self-declaration eligible</span>
          </p>
        </div>

        {/* Card 4: Pending e-BRCs (Refunds Held) */}
        <div 
          onClick={() => onNavigateModule('ebrc')}
          className="cursor-pointer rounded-lg border border-slate-200 bg-white p-4 transition-all hover:bg-slate-50 hover:shadow-xs text-slate-900"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
              e-BRCs Pending
            </span>
            <Award className="w-4 h-4 text-slate-500" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-tabular tracking-tight text-slate-900">
              {kpis.ebrc_pending_count}
              <span className="text-xs font-normal text-slate-500 ml-1">unissued</span>
            </span>
            <span className="text-xs font-bold font-tabular text-rose-700" title="Estimated Blocked Incentives">
              {formatINR(kpis.ebrc_pending_inr)}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1">
            <span>RoDTEP & Drawback refunds held</span>
          </p>
        </div>
      </div>

      {/* 3. Reconciliation Accuracy & Module Health Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-3 border-b border-slate-100">
          <div>
            <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Cross-Module Reconciliation Health
            </span>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-lg font-bold text-slate-900 font-tabular">
                {accuracy.auto_match_accuracy_pct}% Auto-Match Accuracy
              </span>
              <span className="text-xs text-slate-500 font-tabular">
                ({accuracy.matched_entries} of {accuracy.total_entries} records cleared)
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[11px] text-slate-500 block">Total Realized & Cleared Volume</span>
            <span className="text-sm font-bold text-slate-900 font-tabular">
              {formatINR(accuracy.total_volume_inr)}
            </span>
          </div>
        </div>

        {/* 3 Quick Module Drill-Down Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3">
          {/* EDPMS Exports Drill-down */}
          <button
            type="button"
            onClick={() => onNavigateModule('edpms')}
            className="flex items-center justify-between p-2.5 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded bg-blue-100 text-blue-700 flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-900 block">EDPMS (Exports)</span>
                <span className="text-[10px] text-slate-500 font-tabular">
                  {accuracy.edpms_count} Bills • {accuracy.edpms_matched} Matched • {accuracy.edpms_overdue} Overdue
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* IDPMS Imports Drill-down */}
          <button
            type="button"
            onClick={() => onNavigateModule('idpms')}
            className="flex items-center justify-between p-2.5 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-900 block">IDPMS (Imports)</span>
                <span className="text-[10px] text-slate-500 font-tabular">
                  {accuracy.idpms_count} BoEs • {accuracy.idpms_matched} Cleared • {accuracy.idpms_overdue} Overdue
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* e-BRC Tracker Drill-down */}
          <button
            type="button"
            onClick={() => onNavigateModule('ebrc')}
            className="flex items-center justify-between p-2.5 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded bg-purple-100 text-purple-700 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-900 block">e-BRC Tracker</span>
                <span className="text-[10px] text-slate-500 font-tabular">
                  {accuracy.ebrc_count} Total • {accuracy.ebrc_pending} Pending Bank Upload
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </div>

      {/* 4. Unified Priority Action Queue (Triage Table) */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        {/* Table Header & Controls */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <span>Priority Action Queue</span>
              <span className="text-xs font-medium text-slate-500 font-tabular">
                ({filteredQueue.length} actionable items)
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Aggregated triage workflow sorted by regulatory urgency across EDPMS, IDPMS, and e-BRC.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Quick Priority Filter Pills */}
            <div className="inline-flex rounded-md border border-slate-300 bg-white p-0.5 text-xs font-medium shadow-2xs">
              <button
                type="button"
                onClick={() => setPriorityFilter('ALL')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  priorityFilter === 'ALL'
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({priorityQueue.length})
              </button>
              <button
                type="button"
                onClick={() => setPriorityFilter('P1')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  priorityFilter === 'P1'
                    ? 'bg-rose-600 text-white font-semibold'
                    : 'text-slate-600 hover:text-rose-700'
                }`}
              >
                P1 Critical ({p1Count})
              </button>
              <button
                type="button"
                onClick={() => setPriorityFilter('P2')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  priorityFilter === 'P2'
                    ? 'bg-amber-600 text-white font-semibold'
                    : 'text-slate-600 hover:text-amber-700'
                }`}
              >
                P2 High ({p2Count})
              </button>
              <button
                type="button"
                onClick={() => setPriorityFilter('P3')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  priorityFilter === 'P3'
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                Batch Ready ({p3Count})
              </button>
            </div>

            {/* Search Input */}
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter doc #, party, port..."
                className="w-full pl-8 pr-3 py-1 text-xs border border-slate-300 rounded focus:outline-hidden focus:ring-1 focus:ring-slate-800 bg-white"
              />
            </div>
          </div>
        </div>

        {/* High-Density Triage Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/80 text-slate-700 font-semibold border-b border-slate-200">
                <th className="py-2.5 px-3 whitespace-nowrap">Priority</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Module</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Document #</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Counterparty & Port</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Amount (INR)</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Regulatory Status</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Recommended Action</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Triage Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredQueue.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No urgent open items match the selected priority filter.
                  </td>
                </tr>
              ) : (
                filteredQueue.map((item) => {
                  const isP1 = item.priority_level === 'P1';
                  const isP2 = item.priority_level === 'P2';
                  const isP3 = item.priority_level === 'P3';

                  return (
                    <tr 
                      key={item.id} 
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isP1 ? 'bg-rose-50/20' : ''
                      }`}
                    >
                      {/* 1. Priority Badge */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span 
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${
                            isP1
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : isP2
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-blue-100 text-blue-800 border-blue-300'
                          }`}
                        >
                          {isP1 && <AlertTriangle className="w-2.5 h-2.5" />}
                          {isP2 && <Clock className="w-2.5 h-2.5" />}
                          {isP3 && <FileCheck2 className="w-2.5 h-2.5" />}
                          <span>{item.priority}</span>
                        </span>
                      </td>

                      {/* 2. Module */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span 
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                            item.module === 'EDPMS'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : item.module === 'IDPMS'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-purple-50 text-purple-700 border-purple-200'
                          }`}
                        >
                          {item.module}
                        </span>
                      </td>

                      {/* 3. Document # */}
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                        {item.doc_number}
                        <span className="text-[10px] text-slate-400 block font-sans">{item.doc_date}</span>
                      </td>

                      {/* 4. Counterparty & Port */}
                      <td className="py-2.5 px-3 max-w-[200px] truncate">
                        <span className="font-medium text-slate-800 block truncate" title={item.counterparty}>
                          {item.counterparty}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {item.port_code}
                        </span>
                      </td>

                      {/* 5. Amount (INR) */}
                      <td className="py-2.5 px-3 text-right font-tabular whitespace-nowrap">
                        <span className="font-semibold text-slate-900 block">
                          {formatINR(item.amount_inr)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {item.currency} {item.amount_fcy.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </td>

                      {/* 6. Regulatory Status */}
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                        <span className={`inline-block ${isP1 ? 'text-rose-700 font-semibold' : isP2 ? 'text-amber-800 font-medium' : 'text-slate-600'}`}>
                          {item.deadline_desc}
                        </span>
                      </td>

                      {/* 7. Recommended Action */}
                      <td className="py-2.5 px-3 text-slate-700">
                        <span className="font-medium block truncate max-w-xs" title={item.recommended_action}>
                          {item.recommended_action}
                        </span>
                      </td>

                      {/* 8. Resolve Action Button */}
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onResolveItem(item)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition-colors shadow-2xs ${
                            isP1
                              ? 'bg-rose-600 hover:bg-rose-700 text-white'
                              : isP2
                              ? 'bg-amber-600 hover:bg-amber-700 text-white'
                              : 'bg-slate-900 hover:bg-slate-800 text-white'
                          }`}
                        >
                          <span>Resolve</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Triage Table Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            P1 items require immediate AD Bank formal knock-off or extension to prevent caution-listing.
          </span>
          <span className="font-medium text-slate-700">
            Showing {filteredQueue.length} of {priorityQueue.length} Priority Items
          </span>
        </div>
      </div>
    </div>
  );
}
