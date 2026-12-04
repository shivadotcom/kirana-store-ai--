import React, { useState } from "react";
import {
  X,
  Flame,
  Award,
  Sparkles,
  Trophy,
  CheckCircle2,
  Lock,
  ChevronRight,
  TrendingUp,
  Receipt,
  Zap,
  Package,
  ShieldAlert,
  Clock,
  Truck,
  IndianRupee,
  Star,
  Gift,
  Calendar,
} from "lucide-react";
import {
  getLevelInfo,
  LEVEL_TIERS,
  STREAK_MILESTONES,
  DAILY_SALES_MILESTONES,
  ACHIEVEMENTS_CATALOG,
} from "../utils/gamification";

export default function RewardsModal({
  isOpen,
  onClose,
  gamification,
  todaySalesCount = 0,
  todayRevenue = 0,
  yesterdayRevenue = 0,
}) {
  const [activeTab, setActiveTab] = useState("overview"); // 'overview', 'quests', 'achievements', 'tiers'

  if (!isOpen) return null;

  const levelInfo = getLevelInfo(gamification.xp);
  const streak = gamification.streak || 1;
  const maxStreak = gamification.maxStreak || streak;
  const unlocked = gamification.unlockedAchievements || {};

  // Map icon strings to Lucide components
  const getIcon = (iconName) => {
    switch (iconName) {
      case "Receipt": return <Receipt className="w-5 h-5" />;
      case "Zap": return <Zap className="w-5 h-5" />;
      case "TrendingUp": return <TrendingUp className="w-5 h-5" />;
      case "IndianRupee": return <IndianRupee className="w-5 h-5" />;
      case "Package": return <Package className="w-5 h-5" />;
      case "ShieldAlert": return <ShieldAlert className="w-5 h-5" />;
      case "Clock": return <Clock className="w-5 h-5" />;
      case "Truck": return <Truck className="w-5 h-5" />;
      case "Flame": return <Flame className="w-5 h-5" />;
      case "Calendar": return <Calendar className="w-5 h-5" />;
      default: return <Award className="w-5 h-5" />;
    }
  };

  const unlockedCount = Object.values(unlocked).filter(Boolean).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Top Header with Level Theme Gradient */}
        <div className="relative p-5 sm:p-6 bg-gradient-to-br from-slate-900 via-slate-800 to-[#0d1527] text-white">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pr-8">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400 via-amber-500 to-yellow-300 text-slate-900 flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
                <Trophy className="w-7 h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500 text-white">
                    Level {levelInfo.currentLevel}
                  </span>
                  <span className="text-xs text-amber-300 font-semibold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    {levelInfo.subtitle}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5">
                  {levelInfo.title}
                </h2>
              </div>
            </div>

            {/* Streak Pill */}
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/10 self-start sm:self-auto">
              <div className="p-1.5 rounded-xl bg-orange-500 text-white shadow-xs">
                <Flame className="w-5 h-5 animate-bounce" />
              </div>
              <div>
                <div className="text-xs font-black text-orange-300 uppercase tracking-wider">Daily Streak</div>
                <div className="text-sm font-black text-white">{streak} Days Active</div>
              </div>
            </div>
          </div>

          {/* XP Progress Bar */}
          <div className="mt-5 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-300">
                XP Progress: <span className="text-amber-300 font-bold">{gamification.xp} XP</span>
              </span>
              <span className="text-slate-400">
                {levelInfo.remainingXP} XP to Level {levelInfo.currentLevel + 1}
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-white/10 overflow-hidden flex">
              <div
                style={{ width: `${levelInfo.progressPercent}%` }}
                className="h-full bg-gradient-to-r from-amber-400 via-emerald-400 to-teal-400 rounded-full transition-all duration-500 shadow-sm shadow-emerald-400/50"
              ></div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2 gap-1 overflow-x-auto shrink-0">
          {[
            { id: "overview", label: "Overview & Streak" },
            { id: "quests", label: "Daily Quests" },
            { id: "achievements", label: `Achievements (${unlockedCount}/${ACHIEVEMENTS_CATALOG.length})` },
            { id: "tiers", label: "Level Tiers" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2.5 text-xs font-bold rounded-t-xl transition-all whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? "bg-white text-emerald-800 border-t-2 border-emerald-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {/* TAB 1: OVERVIEW & STREAK */}
          {activeTab === "overview" && (
            <div className="space-y-4">
              {/* Streak Ladder */}
              <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-4 border border-orange-200/80">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Flame className="w-5 h-5 text-orange-600" />
                    <h3 className="font-bold text-slate-900 text-sm">Consecutive Login Streak Bonuses</h3>
                  </div>
                  <span className="text-xs font-semibold text-orange-800 bg-orange-200/60 px-2 py-0.5 rounded-full">
                    Max: {maxStreak} Days
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {STREAK_MILESTONES.map((m) => {
                    const isClaimed = streak >= m.days;
                    return (
                      <div
                        key={m.days}
                        className={`p-3 rounded-xl border text-center transition-all ${
                          isClaimed
                            ? "bg-white border-orange-300 shadow-xs text-orange-950 font-bold"
                            : "bg-white/50 border-slate-200 text-slate-400"
                        }`}
                      >
                        <div className="text-xs text-slate-500 font-semibold">{m.days} Days</div>
                        <div className={`text-base font-black my-0.5 ${isClaimed ? "text-orange-600" : "text-slate-400"}`}>
                          +{m.xp} XP
                        </div>
                        <div className="text-[10px] uppercase font-bold">
                          {isClaimed ? (
                            <span className="text-emerald-700 flex items-center justify-center gap-0.5">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 inline" /> Claimed
                            </span>
                          ) : (
                            <span>{m.days - streak} days left</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Quick Today's Activity Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-semibold text-slate-500">Today's Sales Count</div>
                  <div className="text-xl font-black text-slate-900 mt-1">{todaySalesCount} sales</div>
                  <div className="text-[11px] text-emerald-600 font-medium mt-0.5">+5 XP per completed sale</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-semibold text-slate-500">Today's Revenue</div>
                  <div className="text-xl font-black text-slate-900 mt-1">₹{todayRevenue.toLocaleString("en-IN")}</div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    {yesterdayRevenue > 0
                      ? todayRevenue > yesterdayRevenue
                        ? "Beat yesterday (+20 XP ✓)"
                        : `Target: > ₹${yesterdayRevenue.toLocaleString("en-IN")}`
                      : "Record sales to track"}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-semibold text-slate-500">Badges Unlocked</div>
                  <div className="text-xl font-black text-emerald-700 mt-1">
                    {unlockedCount} / {ACHIEVEMENTS_CATALOG.length}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    {Math.round((unlockedCount / ACHIEVEMENTS_CATALOG.length) * 100)}% achievements completed
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DAILY QUESTS */}
          {activeTab === "quests" && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500 mb-2">
                Complete daily business actions to earn bonus XP every calendar day.
              </p>

              {/* Quest 1: Daily Login */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Daily Kirana Login</div>
                    <div className="text-[11px] text-slate-500">Open KiranaStock AI every morning</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-emerald-700">+10 XP</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    Completed ✓
                  </span>
                </div>
              </div>

              {/* Quest 2: Daily Sales Count Milestones */}
              {DAILY_SALES_MILESTONES.map((m) => {
                const isReached = todaySalesCount >= m.count;
                return (
                  <div
                    key={m.count}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between shadow-2xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                        isReached ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-400"
                      }`}>
                        <Receipt className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">Record {m.count} Sales Today</div>
                        <div className="text-[11px] text-slate-500">
                          Progress: {todaySalesCount} / {m.count} sales completed
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-700">+{m.xp} XP</span>
                      {isReached ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          Claimed ✓
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                          {m.count - todaySalesCount} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Quest 3: Beat Yesterday's Revenue */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Beat Yesterday's Sales Revenue</div>
                    <div className="text-[11px] text-slate-500">
                      Target: &gt; ₹{yesterdayRevenue.toLocaleString("en-IN")} (Today: ₹{todayRevenue.toLocaleString("en-IN")})
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-purple-700">+20 XP</span>
                  {todayRevenue > yesterdayRevenue && yesterdayRevenue > 0 ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      Beat! ✓
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                      In Progress
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ACHIEVEMENTS */}
          {activeTab === "achievements" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACHIEVEMENTS_CATALOG.map((ach) => {
                const isUnlocked = unlocked[ach.id];
                return (
                  <div
                    key={ach.id}
                    className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                      isUnlocked
                        ? "bg-white border-emerald-300 shadow-xs"
                        : "bg-slate-50/70 border-slate-200 opacity-75"
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isUnlocked
                        ? "bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-xs"
                        : "bg-slate-200 text-slate-400"
                    }`}>
                      {getIcon(ach.icon)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 truncate">{ach.title}</span>
                        <span className="text-[11px] font-bold text-amber-600">+{ach.xp} XP</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{ach.desc}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                          {ach.category}
                        </span>
                        {isUnlocked ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            Unlocked ✓
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" /> Locked
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: LEVEL TIERS & STORE TITLES */}
          {activeTab === "tiers" && (
            <div className="space-y-2.5">
              {LEVEL_TIERS.map((tier) => {
                const isCurrent = levelInfo.currentLevel === tier.level;
                const isPassed = levelInfo.currentLevel > tier.level;
                return (
                  <div
                    key={tier.level}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
                      isCurrent
                        ? "bg-emerald-50/70 border-emerald-300 shadow-xs ring-2 ring-emerald-500/20"
                        : isPassed
                        ? "bg-white border-slate-200"
                        : "bg-slate-50 border-slate-200 opacity-60"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-white text-xs bg-gradient-to-tr ${tier.badgeColor}`}>
                        L{tier.level}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{tier.title}</span>
                          {isCurrent && (
                            <span className="text-[10px] bg-emerald-600 text-white font-bold px-2 py-0.2 rounded-full">
                              Current
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">{tier.subtitle}</div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-bold text-slate-700">{tier.minXP} XP</div>
                      <div className="text-[10px] text-slate-400">
                        {tier.nextXP ? `Next: ${tier.nextXP} XP` : "Max Tier"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Bottom Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-xs text-slate-500 font-medium">
            Active Store: <span className="font-bold text-slate-800">Shiv Kirana &amp; General Store</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs cursor-pointer"
          >
            Got it, Let's Sell!
          </button>
        </div>
      </div>
    </div>
  );
}
