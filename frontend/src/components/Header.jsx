import React, { useState, useRef, useEffect } from "react";
import {
  Store,
  ShoppingCart,
  AlertTriangle,
  ChevronDown,
  Flame,
  Trophy,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { getLevelInfo } from "../utils/gamification";
import { getRoleMeta } from "../utils/roles";

export default function Header({
  profile,
  criticalCount,
  clearanceCount = 0,
  onOpenClearanceRadar,
  onOpenLogSale,
  onOpenAddProduct,
  currentLanguage = "en",
  onSelectLanguage,
  t = (key) => key,
  activeTab,
  setActiveTab,
  gamification = { xp: 340, streak: 5 },
  onOpenRewardsModal,
  activeRole = "owner",
  onOpenRoleSwitcher,
  userEmail = "",
  onLogout,
}) {
  const [storeMenuOpen, setStoreMenuOpen] = useState(false);
  const storeMenuRef = useRef(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (storeMenuRef.current && !storeMenuRef.current.contains(event.target)) {
        setStoreMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const levelInfo = getLevelInfo(gamification?.xp || 0);
  const streak = gamification?.streak || 1;

  // Store initials
  const initials = profile?.storeName
    ? profile.storeName
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase())
        .join("") || "SK"
    : "SK";

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200/90 shadow-2xs">
      <div className="w-full px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-3">
          {/* 1. Left: Store identity */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-xs shadow-emerald-200 shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div className="relative min-w-0" ref={storeMenuRef}>
              <button
                onClick={() => setStoreMenuOpen(!storeMenuOpen)}
                className="flex items-center gap-1 sm:gap-1.5 text-left group cursor-pointer min-w-0 min-h-[44px]"
              >
                <span className="hidden sm:inline font-bold text-sm sm:text-base text-slate-900 tracking-tight shrink-0">
                  KiranaStock
                </span>
                <span className="hidden sm:inline text-slate-300 font-light">|</span>
                <span className="hidden sm:inline font-semibold text-xs sm:text-sm text-slate-700 sm:max-w-[240px] truncate">
                  {profile.storeName || "Shiv Kirana & General Store"}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0" />
              </button>

              {storeMenuOpen && (
                <div className="absolute left-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 animate-in fade-in zoom-in-95">
                  <div className="p-2 border-b border-slate-100">
                    <div className="text-xs font-bold text-slate-900">{profile.storeName}</div>
                    <div className="text-[11px] text-slate-500">{profile.ownerName || "Store Owner"}</div>
                    {userEmail && (
                      <div className="text-[10px] text-emerald-700 font-medium truncate mt-0.5">{userEmail}</div>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab("settings");
                      setStoreMenuOpen(false);
                    }}
                    className="w-full text-left px-2 py-2 mt-1 text-xs text-emerald-700 font-semibold hover:bg-emerald-50 rounded-lg cursor-pointer"
                  >
                    Store Profile & Settings →
                  </button>
                  {onLogout && (
                    <button
                      onClick={() => {
                        setStoreMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full text-left px-2 py-2 mt-0.5 text-xs text-rose-600 font-semibold hover:bg-rose-50 rounded-lg cursor-pointer flex items-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out (Switch Store)</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 2. Right: Gamification Streak, Level & Action buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Gamification Streak & Level Button */}
            <button
              onClick={onOpenRewardsModal}
              className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1.5 rounded-xl border border-amber-300/80 bg-gradient-to-r from-amber-50 to-orange-50 hover:from-amber-100 hover:to-orange-100 text-slate-800 transition-all shadow-2xs cursor-pointer group shrink-0"
              title="Click to view KiranaStock XP, Streaks & Achievements"
            >
              <div className="flex items-center gap-1 font-bold text-xs text-orange-600">
                <Flame className="w-3.5 h-3.5 fill-orange-500 text-orange-600 animate-pulse" />
                <span>{streak}d</span>
              </div>
              <div className="h-3 w-px bg-amber-300/80"></div>
              <div className="flex items-center gap-1 font-bold text-xs text-emerald-900">
                <Trophy className="w-3.5 h-3.5 text-amber-600" />
                <span>L{levelInfo.currentLevel}</span>
                <span className="hidden md:inline text-[11px] text-slate-600 font-semibold">({gamification.xp} XP)</span>
              </div>
            </button>

            {/* Urgent Restock alert button */}
            <button
              onClick={() => setActiveTab("restock")}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 transition-colors shadow-2xs cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
              <span className="hidden sm:inline">Urgent Restock</span>
            </button>

            {/* Active Role Switcher Pill (Owner / Staff / Rider) */}
            {onOpenRoleSwitcher && (
              <button
                type="button"
                onClick={onOpenRoleSwitcher}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                  getRoleMeta(activeRole).badgeCls
                }`}
                title="Switch between Owner, Staff, and Delivery Boy mode"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{getRoleMeta(activeRole).shortLabel}</span>
              </button>
            )}

            {/* Log Sale button (dark emerald - hidden on xs mobile because MobileBottomNav has + Sale) */}
            <button
              onClick={onOpenLogSale}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#047857] hover:bg-[#065f46] shadow-xs shadow-emerald-900/20 transition-all cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Log Sale</span>
            </button>

            {/* Avatar Pill */}
            <button
              onClick={() => setActiveTab("settings")}
              className="flex items-center gap-1 pl-1 cursor-pointer group"
              title="Profile & Settings"
            >
              <div className="w-8 h-8 rounded-full bg-[#0d1527] text-white flex items-center justify-center font-bold text-xs shadow-xs group-hover:ring-2 group-hover:ring-emerald-500 transition-all">
                {initials}
              </div>
              <ChevronDown className="hidden sm:inline w-3 h-3 text-slate-400 group-hover:text-slate-600" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
