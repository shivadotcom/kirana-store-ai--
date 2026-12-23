import React, { useState } from "react";
import {
  LayoutDashboard,
  Boxes,
  Plus,
  ClipboardList,
  Menu,
  X,
  TrendingUp,
  BrainCircuit,
  Truck,
  Sparkles,
  Settings,
  Trophy,
  Download,
  LogOut,
  Users,
  Bike,
} from "lucide-react";
import { canAccessTab } from "../utils/roles";

export default function MobileBottomNav({
  activeTab,
  setActiveTab,
  restockCount = 0,
  onOpenLogSale,
  onOpenRewardsModal,
  activeRole = "owner",
  canInstallPwa = false,
  onInstallPwa,
  onLogout,
  storeName = "",
}) {
  const [moreOpen, setMoreOpen] = useState(false);

  const moreItems = [
    { id: "sales", label: "Sales & CSV", desc: "Upload & track bills", icon: TrendingUp },
    { id: "predictor", label: "AI Predictor", desc: "Demand & runout dates", icon: BrainCircuit },
    { id: "suppliers", label: "Suppliers & Mandis", desc: "WhatsApp PO & contacts", icon: Truck },
    { id: "deliveries", label: "Deliveries", desc: "SLA timer & Maps pin", icon: Bike },
    { id: "customers", label: "Customers & CRM", desc: "Hero VIPs & Khata", icon: Users },
    { id: "insights", label: "Smart Insights", desc: "AI store tips", icon: Sparkles },
    { id: "settings", label: "Settings", desc: "Store profile & languages", icon: Settings },
  ].filter((item) => canAccessTab(activeRole, item.id));

  return (
    <>
      {/* Bottom Navigation Bar (Mobile & Tablet only: < lg) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {/* 1. Home */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("dashboard");
              setMoreOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl cursor-pointer transition-colors ${
              activeTab === "dashboard" ? "text-[#047857] font-bold" : "text-slate-500"
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[10px]">Home</span>
          </button>

          {/* 2. Stock */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("inventory");
              setMoreOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl cursor-pointer transition-colors ${
              activeTab === "inventory" ? "text-[#047857] font-bold" : "text-slate-500"
            }`}
          >
            <Boxes className="w-5 h-5" />
            <span className="text-[10px]">Stock</span>
          </button>

          {/* 3. Center Quick Sale Action */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onOpenLogSale();
              }}
              className="flex flex-col items-center justify-center w-14 h-12 rounded-2xl bg-[#047857] hover:bg-[#065f46] text-white shadow-md shadow-emerald-900/20 active:scale-95 transition-all cursor-pointer"
              aria-label="Log Sale"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              <span className="text-[9px] font-bold leading-none mt-0.5">Sale</span>
            </button>
          </div>

          {/* 4. Restock */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("restock");
              setMoreOpen(false);
            }}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl cursor-pointer transition-colors ${
              activeTab === "restock" ? "text-[#047857] font-bold" : "text-slate-500"
            }`}
          >
            <div className="relative">
              <ClipboardList className="w-5 h-5" />
              {restockCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                  {restockCount}
                </span>
              )}
            </div>
            <span className="text-[10px]">Restock</span>
          </button>

          {/* 5. More Drawer */}
          <button
            type="button"
            onClick={() => setMoreOpen(!moreOpen)}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl cursor-pointer transition-colors ${
              moreOpen || ["sales", "predictor", "suppliers", "insights", "settings"].includes(activeTab)
                ? "text-[#047857] font-bold"
                : "text-slate-500"
            }`}
          >
            {moreOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            <span className="text-[10px]">More</span>
          </button>
        </div>
      </nav>

      {/* Slide-Up Mobile Drawer Sheet */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full bg-white rounded-t-3xl shadow-2xl border-t border-slate-200 p-4 pb-6 max-h-[85vh] overflow-y-auto animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <div>
                <div className="text-sm font-black text-slate-900 truncate max-w-[240px]">
                  {storeName || "KiranaStock AI"}
                </div>
                <div className="text-[11px] text-slate-500">All Store Tools</div>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="min-h-[40px] min-w-[40px] rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              {moreItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMoreOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-left transition-colors cursor-pointer ${
                      isActive
                        ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                        : "hover:bg-slate-50 text-slate-800"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isActive ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold">{item.label}</div>
                      <div className="text-[11px] text-slate-500">{item.desc}</div>
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenRewardsModal();
                }}
                className="w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-left bg-amber-50/80 hover:bg-amber-100/80 border border-amber-200 text-amber-950 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">XP, Streaks &amp; Badges</div>
                  <div className="text-[11px] text-amber-800">View daily quests &amp; rewards</div>
                </div>
              </button>

              {canInstallPwa && onInstallPwa && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onInstallPwa();
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-left bg-emerald-600 text-white cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <Download className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold">Install KiranaStock App</div>
                    <div className="text-[11px] text-emerald-100">
                      Add to phone home screen (works offline)
                    </div>
                  </div>
                </button>
              )}

              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-left text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-xl bg-rose-50 flex items-center justify-center shrink-0">
                    <LogOut className="w-4 h-4" />
                  </div>
                  <div className="text-xs font-bold">Sign Out (Switch Store)</div>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
