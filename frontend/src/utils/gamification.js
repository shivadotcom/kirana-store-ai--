// KiranaStock Gamified XP & Rewards Engine
// Handles Daily Login Streaks, Sales Milestones, Performance Rewards, Levels and Achievements

const GAMIFICATION_KEY = "kiranastock_gamification_v1";

export const LEVEL_TIERS = [
  { level: 1, title: "Naya Dukandaar", subtitle: "Rookie Shopkeeper", minXP: 0, nextXP: 100, badgeColor: "from-slate-500 to-slate-700" },
  { level: 2, title: "Chust Dukandaar", subtitle: "Active Shopkeeper", minXP: 100, nextXP: 300, badgeColor: "from-blue-500 to-indigo-600" },
  { level: 3, title: "Smart Vyapari", subtitle: "Smart Merchant", minXP: 300, nextXP: 700, badgeColor: "from-emerald-500 to-teal-600" },
  { level: 4, title: "Super Kirana Star", subtitle: "High Performance Store", minXP: 700, nextXP: 1500, badgeColor: "from-amber-500 to-orange-600" },
  { level: 5, title: "Maha Vyapari", subtitle: "Master Merchant", minXP: 1500, nextXP: 3000, badgeColor: "from-purple-500 to-pink-600" },
  { level: 6, title: "Kirana Samrat", subtitle: "Kirana King", minXP: 3000, nextXP: 6000, badgeColor: "from-yellow-400 via-amber-500 to-yellow-600" },
  { level: 7, title: "Kirana Legend", subtitle: "Crorepati Club", minXP: 6000, nextXP: 10000, badgeColor: "from-rose-500 via-purple-600 to-amber-400" },
];

export const STREAK_MILESTONES = [
  { days: 3, xp: 25, label: "3-Day Streak Bonus" },
  { days: 7, xp: 75, label: "7-Day Weekly Master" },
  { days: 14, xp: 150, label: "14-Day Fortnight Hero" },
  { days: 30, xp: 400, label: "30-Day Monthly Legend" },
  { days: 100, xp: 1500, label: "100-Day Century God" },
];

export const DAILY_SALES_MILESTONES = [
  { count: 5, xp: 25, label: "5 Daily Sales" },
  { count: 10, xp: 50, label: "10 Daily Sales" },
  { count: 20, xp: 100, label: "20 Daily Sales" },
  { count: 50, xp: 250, label: "50 Daily Sales Super Rush" },
];

export const ACHIEVEMENTS_CATALOG = [
  {
    id: "first_sale",
    title: "Bohni / First Sale",
    desc: "Record your store's first sale on KiranaStock",
    xp: 15,
    icon: "Receipt",
    category: "Sales",
  },
  {
    id: "speed_seller",
    title: "Rush Hour Hero",
    desc: "Record 10 sales in a single business day",
    xp: 50,
    icon: "Zap",
    category: "Sales",
  },
  {
    id: "revenue_crusher",
    title: "Beat Yesterday",
    desc: "Achieve higher sales revenue than yesterday",
    xp: 20,
    icon: "TrendingUp",
    category: "Growth",
  },
  {
    id: "big_day_10k",
    title: "₹10,000 Day Club",
    desc: "Surpass ₹10,000 sales revenue in a single day",
    xp: 50,
    icon: "IndianRupee",
    category: "Growth",
  },
  {
    id: "inventory_master",
    title: "Shelf Captain",
    desc: "Track 15 or more unique items in your inventory",
    xp: 30,
    icon: "Package",
    category: "Store",
  },
  {
    id: "clearance_saver",
    title: "Zero Waste Hero",
    desc: "Use Clearance Radar or discount to sell fast-expiring milk/bread",
    xp: 35,
    icon: "ShieldAlert",
    category: "Store",
  },
  {
    id: "fefo_champion",
    title: "FEFO Certified",
    desc: "Pick stock using First Expired, First Out to prevent dead stock",
    xp: 30,
    icon: "Clock",
    category: "Store",
  },
  {
    id: "restock_pro",
    title: "Distributor Networker",
    desc: "Place a purchase order or contact a local supplier/mandi",
    xp: 25,
    icon: "Truck",
    category: "Suppliers",
  },
  {
    id: "streak_7",
    title: "7-Day Consistent Shopkeeper",
    desc: "Maintain a 7-day continuous daily login streak",
    xp: 75,
    icon: "Flame",
    category: "Discipline",
  },
];

// Helper to calculate current level and progress
export function getLevelInfo(xp) {
  let currentTier = LEVEL_TIERS[0];
  for (let i = LEVEL_TIERS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_TIERS[i].minXP) {
      currentTier = LEVEL_TIERS[i];
      break;
    }
  }

  const currentLevel = currentTier.level;
  const currentMin = currentTier.minXP;
  const nextTarget = currentTier.nextXP;
  const progressInLevel = xp - currentMin;
  const levelSpan = nextTarget - currentMin;
  const progressPercent = Math.min(100, Math.max(0, Math.round((progressInLevel / levelSpan) * 100)));

  return {
    ...currentTier,
    currentLevel,
    progressInLevel,
    levelSpan,
    progressPercent,
    remainingXP: Math.max(0, nextTarget - xp),
  };
}

// Initial state
const INITIAL_GAMIFICATION = {
  xp: 340, // demo base for realistic level 3 Smart Vyapari
  streak: 5,
  maxStreak: 5,
  lastLoginDate: "",
  todayDate: "",
  todaySalesCount: 0,
  claimedStreakMilestones: [3],
  claimedDailySalesMilestones: [],
  beatYesterdayClaimed: false,
  claimedRevenueMilestones: [],
  unlockedAchievements: {
    first_sale: true,
    inventory_master: true,
    fefo_champion: true,
  },
  history: [
    { id: "init-1", title: "Account Created & Initialized", xp: 50, timestamp: new Date().toISOString(), icon: "Sparkles" },
    { id: "init-2", title: "3-Day Consecutive Streak Bonus", xp: 25, timestamp: new Date().toISOString(), icon: "Flame" },
    { id: "init-3", title: "15 Items Catalogued (Shelf Captain)", xp: 30, timestamp: new Date().toISOString(), icon: "Package" },
    { id: "init-4", title: "First Sale Completed (Bohni)", xp: 15, timestamp: new Date().toISOString(), icon: "Receipt" },
  ],
};

export function loadGamification() {
  try {
    const raw = localStorage.getItem(GAMIFICATION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...INITIAL_GAMIFICATION,
        ...parsed,
        unlockedAchievements: {
          ...INITIAL_GAMIFICATION.unlockedAchievements,
          ...(parsed.unlockedAchievements || {}),
        },
      };
    }
  } catch (e) {
    console.error("Failed to load gamification data", e);
  }
  return INITIAL_GAMIFICATION;
}

export function saveGamification(state) {
  try {
    localStorage.setItem(GAMIFICATION_KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save gamification data", e);
  }
}

// Process Daily Login Logic
// Awards +10 XP once per calendar day and increments streak
export function processDailyLogin(currentState) {
  const today = new Date().toISOString().split("T")[0];
  const lastLogin = currentState.lastLoginDate;

  // Already logged in today
  if (lastLogin === today) {
    return {
      updatedState: currentState,
      events: [],
    };
  }

  const events = [];
  let newStreak = 1;
  let newXp = currentState.xp + 10;
  events.push({ title: "Daily Login Reward", xp: 10, icon: "Calendar" });

  if (lastLogin) {
    const lastDate = new Date(lastLogin);
    const currentDate = new Date(today);
    const diffDays = Math.round((currentDate - lastDate) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      // Consecutive day!
      newStreak = (currentState.streak || 0) + 1;
    } else if (diffDays === 0) {
      newStreak = currentState.streak || 1;
    } else {
      // Streak broken
      newStreak = 1;
    }
  }

  const newMaxStreak = Math.max(currentState.maxStreak || 0, newStreak);
  const claimedStreaks = [...(currentState.claimedStreakMilestones || [])];

  // Check streak milestones (3, 7, 14, 30, 100 days)
  STREAK_MILESTONES.forEach((m) => {
    if (newStreak >= m.days && !claimedStreaks.includes(m.days)) {
      newXp += m.xp;
      claimedStreaks.push(m.days);
      events.push({ title: `${m.days}-Day Streak Bonus!`, xp: m.xp, icon: "Flame" });
    }
  });

  // Check 7-day streak achievement
  const unlocked = { ...(currentState.unlockedAchievements || {}) };
  if (newStreak >= 7 && !unlocked.streak_7) {
    unlocked.streak_7 = true;
    newXp += 75;
    events.push({ title: "Achievement Unlocked: 7-Day Consistent Shopkeeper!", xp: 75, icon: "Award" });
  }

  const updatedState = {
    ...currentState,
    xp: newXp,
    streak: newStreak,
    maxStreak: newMaxStreak,
    lastLoginDate: today,
    todayDate: today,
    todaySalesCount: currentState.todayDate === today ? currentState.todaySalesCount : 0,
    claimedDailySalesMilestones: currentState.todayDate === today ? currentState.claimedDailySalesMilestones : [],
    beatYesterdayClaimed: currentState.todayDate === today ? currentState.beatYesterdayClaimed : false,
    claimedRevenueMilestones: currentState.todayDate === today ? currentState.claimedRevenueMilestones : [],
    claimedStreakMilestones: claimedStreaks,
    unlockedAchievements: unlocked,
    history: [
      ...events.map((ev, i) => ({
        id: `login-${Date.now()}-${i}`,
        title: ev.title,
        xp: ev.xp,
        timestamp: new Date().toISOString(),
        icon: ev.icon,
      })),
      ...(currentState.history || []),
    ].slice(0, 50),
  };

  saveGamification(updatedState);
  return { updatedState, events };
}

// Process Sale Recorded Reward (+5 XP per sale + daily count milestones)
export function processSaleRecorded(currentState, { todayTotalCount, todayRevenue, yesterdayRevenue }) {
  const today = new Date().toISOString().split("T")[0];
  const events = [];
  let newXp = currentState.xp + 5;
  events.push({ title: "Sale Recorded (+5 XP)", xp: 5, icon: "Receipt" });

  const unlocked = { ...(currentState.unlockedAchievements || {}) };
  if (!unlocked.first_sale) {
    unlocked.first_sale = true;
    newXp += 15;
    events.push({ title: "Achievement: Bohni (First Sale)!", xp: 15, icon: "Sparkles" });
  }

  // Count milestones for today (5, 10, 20, 50 sales)
  const count = todayTotalCount || (currentState.todaySalesCount + 1);
  const claimedCounts = currentState.todayDate === today ? [...(currentState.claimedDailySalesMilestones || [])] : [];

  DAILY_SALES_MILESTONES.forEach((m) => {
    if (count >= m.count && !claimedCounts.includes(m.count)) {
      newXp += m.xp;
      claimedCounts.push(m.count);
      events.push({ title: `Milestone: ${m.label}!`, xp: m.xp, icon: "Zap" });

      if (m.count === 10 && !unlocked.speed_seller) {
        unlocked.speed_seller = true;
        events.push({ title: "Achievement: Rush Hour Hero (10 Sales in 1 Day)!", xp: 0, icon: "Award" });
      }
    }
  });

  // Sales Performance: Beat yesterday's revenue (+20 XP)
  let beatYesterday = currentState.todayDate === today ? currentState.beatYesterdayClaimed : false;
  if (!beatYesterday && yesterdayRevenue > 0 && todayRevenue > yesterdayRevenue) {
    beatYesterday = true;
    newXp += 20;
    events.push({ title: "Performance: Beat Yesterday's Revenue!", xp: 20, icon: "TrendingUp" });
    if (!unlocked.revenue_crusher) {
      unlocked.revenue_crusher = true;
    }
  }

  // Sales Performance: ₹10,000 day club (+50 XP)
  const claimedRev = currentState.todayDate === today ? [...(currentState.claimedRevenueMilestones || [])] : [];
  if (todayRevenue >= 10000 && !claimedRev.includes(10000)) {
    claimedRev.push(10000);
    newXp += 50;
    events.push({ title: "Performance: ₹10,000 Day Club Milestone!", xp: 50, icon: "IndianRupee" });
    if (!unlocked.big_day_10k) {
      unlocked.big_day_10k = true;
    }
  }

  const updatedState = {
    ...currentState,
    xp: newXp,
    todayDate: today,
    todaySalesCount: count,
    claimedDailySalesMilestones: claimedCounts,
    beatYesterdayClaimed: beatYesterday,
    claimedRevenueMilestones: claimedRev,
    unlockedAchievements: unlocked,
    history: [
      ...events.map((ev, i) => ({
        id: `sale-${Date.now()}-${i}`,
        title: ev.title,
        xp: ev.xp,
        timestamp: new Date().toISOString(),
        icon: ev.icon,
      })),
      ...(currentState.history || []),
    ].slice(0, 50),
  };

  saveGamification(updatedState);
  return { updatedState, events };
}

// Award Custom Business Achievement (e.g. Clearance Saver, Shelf Captain)
export function awardAchievement(currentState, achievementId) {
  const ach = ACHIEVEMENTS_CATALOG.find((a) => a.id === achievementId);
  if (!ach) return { updatedState: currentState, awarded: false };

  const unlocked = { ...(currentState.unlockedAchievements || {}) };
  if (unlocked[achievementId]) {
    return { updatedState: currentState, awarded: false };
  }

  unlocked[achievementId] = true;
  const newXp = currentState.xp + ach.xp;
  const event = { title: `Achievement: ${ach.title}!`, xp: ach.xp, icon: ach.icon };

  const updatedState = {
    ...currentState,
    xp: newXp,
    unlockedAchievements: unlocked,
    history: [
      {
        id: `ach-${Date.now()}`,
        title: event.title,
        xp: event.xp,
        timestamp: new Date().toISOString(),
        icon: event.icon,
      },
      ...(currentState.history || []),
    ].slice(0, 50),
  };

  saveGamification(updatedState);
  return { updatedState, awarded: true, event };
}
