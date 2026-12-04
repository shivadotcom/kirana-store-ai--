import React from 'react';
import { LayoutDashboard, ArrowUpRight, ArrowDownLeft, Award, Scale, Sparkles } from 'lucide-react';

export default function ModuleSwitcher({ activeModule, onChangeModule, stats }) {
  const modules = [
    {
      id: 'dashboard',
      label: 'Master Dashboard',
      description: 'Executive Risk & Command Center',
      icon: LayoutDashboard,
      badge: stats?.totalAlerts ? `${stats.totalAlerts} Alerts` : 'Command Center',
      badgeColor: stats?.totalAlerts ? 'rose' : 'blue'
    },
    {
      id: 'edpms',
      label: 'EDPMS (Exports)',
      description: 'Shipping Bills & IRM Knock-Off',
      icon: ArrowUpRight,
      badge: stats?.edpmsCount ? `${stats.edpmsCount} Bills` : null
    },
    {
      id: 'idpms',
      label: 'IDPMS (Imports)',
      description: 'Bills of Entry & ORM Clearance',
      icon: ArrowDownLeft,
      badge: stats?.idpmsCount ? `${stats.idpmsCount} BoEs` : null
    },
    {
      id: 'ebrc',
      label: 'e-BRC Tracker',
      description: 'DGFT Realization & Incentive Audit',
      icon: Award,
      badge: stats?.ebrcPending ? `${stats.ebrcPending} Pending` : null,
      badgeColor: 'rose'
    },
    {
      id: 'compliance',
      label: 'RBI 2026 Compliance Summary',
      description: '₹10L Self-Declaration & Deadlines',
      icon: Scale,
      badge: 'FEMA 2026',
      badgeColor: 'amber'
    }
  ];

  return (
    <div className="bg-slate-900 text-white border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between overflow-x-auto py-2">
          <div className="flex items-center space-x-1 sm:space-x-2">
            {modules.map((m) => {
              const Icon = m.icon;
              const isActive = activeModule === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => onChangeModule(m.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium transition-all shrink-0 ${
                    isActive
                      ? "bg-white text-slate-950 font-semibold shadow-xs"
                      : "text-slate-300 hover:text-white hover:bg-slate-800"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? "text-slate-950" : "text-slate-400"}`} />
                  <span>{m.label}</span>
                  {m.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                        isActive
                          ? "bg-slate-100 text-slate-800 border border-slate-200"
                          : m.badgeColor === 'rose'
                          ? "bg-rose-950 text-rose-300 border border-rose-800"
                          : m.badgeColor === 'amber'
                          ? "bg-amber-950 text-amber-300 border border-amber-800"
                          : "bg-slate-800 text-slate-300 border border-slate-700"
                      }`}
                    >
                      {m.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-2 text-[11px] text-slate-400 pl-4 border-l border-slate-800 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Regulations in force: Oct 1, Sept 22 & Nov 2, 2026</span>
          </div>
        </div>
      </div>
    </div>
  );
}
