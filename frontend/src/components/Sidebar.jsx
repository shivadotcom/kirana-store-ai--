import React from "react";
import {
  LayoutDashboard,
  Boxes,
  TrendingUp,
  BrainCircuit,
  ClipboardList,
  Truck,
  Sparkles,
  Settings,
  Store,
  ChevronRight,
  TrendingDown,
  Users,
  Bike,
} from "lucide-react";
import { canAccessTab } from "../utils/roles";

export default function Sidebar({
  activeTab,
  setActiveTab,
  restockCount,
  deliveryRiskCount,
  activeDeliveryCount = 0,
  activeRole = "owner",
  targetDays,
  currentLanguage = "en",
  t = (key) => key,
  onOpenRewardsModal,
}) {
  const isEn = currentLanguage === "en";

  const navItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      id: "sales",
      label: "Sales & CSV",
      subLabel: "Upload • Track • EOD",
      icon: TrendingUp,
    },
    {
      id: "inventory",
      label: "Inventory Stock",
      subLabel: "Scan GRN • FEFO • Expiry",
      icon: Boxes,
    },
    {
      id: "restock",
      label: "Restock Orders",
      subLabel: "Pending Orders",
      badgeCount: restockCount > 0 ? restockCount : undefined,
      alert: deliveryRiskCount > 0,
      icon: ClipboardList,
    },
    {
      id: "deliveries",
      label: "Deliveries",
      subLabel: "SLA • On-Time • Maps",
      badgeCount: activeDeliveryCount > 0 ? activeDeliveryCount : undefined,
      icon: Bike,
    },
    {
      id: "customers",
      label: "Customers & CRM",
      subLabel: "Hero VIPs • Khata",
      icon: Users,
    },
    {
      id: "suppliers",
      label: "Suppliers & Mandis",
      subLabel: "Compare • Buy",
      badge: "Real",
      icon: Truck,
    },
    {
      id: "predictor",
      label: "AI Predictor",
      badge: "Smart",
      icon: BrainCircuit,
    },
    {
      id: "insights",
      label: "Smart Insights",
      subLabel: "AI Powered",
      icon: Sparkles,
    },
    {
      id: "settings",
      label: "Settings",
      subLabel: "Profile • Store • Preferences",
      icon: Settings,
    },
  ].filter((item) => canAccessTab(activeRole, item.id));

  return (
    <aside className="hidden lg:flex w-64 bg-[#0d1527] text-slate-300 flex-col shrink-0 min-h-screen border-r border-slate-800/80 z-20">
      {/* Brand Header */}
      <div className="p-5 pb-6 border-b border-slate-800/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 text-white flex items-center justify-center shadow-md shadow-emerald-950/40 shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-base text-white tracking-tight leading-tight">
              KiranaStock
            </h1>
          </div>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="p-3.5 space-y-1.5 flex-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                isActive
                  ? "bg-[#059669] text-white font-semibold shadow-md shadow-emerald-950/30"
                  : "text-slate-300 hover:text-white hover:bg-slate-800/60"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? "text-white" : "text-slate-400"
                  }`}
                />
                <div className="text-left truncate">
                  <div className="truncate leading-tight">{item.label}</div>
                  {item.subLabel && (
                    <div className="text-[10px] text-slate-400 font-normal leading-tight mt-0.5">
                      {item.subLabel}
                    </div>
                  )}
                </div>
              </div>

              {/* Badges */}
              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                {item.badge && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#4338ca]/60 text-indigo-200 border border-indigo-400/30">
                    {item.badge}
                  </span>
                )}
                {item.badgeCount !== undefined && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500 text-white shadow-xs">
                    {item.badgeCount}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </nav>

      {/* Bottom Promo Card: Smarter Stock. Higher Profits. */}
      <div className="p-3.5 mt-auto">
        <button
          onClick={onOpenRewardsModal}
          title="Click to view Store Achievements & Rewards"
          className="w-full text-left relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800/90 via-slate-800/50 to-slate-900 border border-slate-700/60 p-4 shadow-lg hover:border-emerald-500/50 transition-all cursor-pointer group"
        >
          {/* Awning Graphic */}
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
              <Store className="w-5 h-5" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Rewards</span>
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-1 rounded-md bg-emerald-500/20 text-emerald-400">
                <TrendingUp className="w-3.5 h-3.5" />
              </div>
              <div className="text-xs font-bold text-white leading-tight">
                Smarter Stock.<br />Higher Profits.
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors" />
          </div>
        </button>
      </div>
    </aside>
  );
}
