import React, { useState, useEffect, useRef } from "react";
import {
  Store,
  ArrowRight,
  BrainCircuit,
  Clock,
  MessageSquare,
  TrendingUp,
  Languages,
  Trophy,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  ChevronDown,
  Rocket,
  Sparkles,
  Package,
  Menu,
  X,
  Copy,
  Check,
  ExternalLink,
  Star,
  Quote,
  Send,
  Lock,
} from "lucide-react";
import LegalModal from "./LegalModal";

const PILOT_TESTIMONIALS = [
  {
    name: "Ramesh Gupta",
    store: "Gupta General Store, Lucknow",
    quote:
      "Earlier 4–5 pouches of milk and bread used to expire every week. Now FEFO alerts remind us in the morning, and billing blocks expired packets automatically.",
    badge: "Saved ₹1,800/mo on dairy",
  },
  {
    name: "Sunita Patil",
    store: "Mahalaxmi Kirana, Pune",
    quote:
      "I don't own a computer. I bill customers right from my Android phone in Marathi/Hinglish and send WhatsApp orders to my distributor in one click.",
    badge: "2-tap mobile POS",
  },
  {
    name: "Arjun Nair",
    store: "Nair Mart, Kochi",
    quote:
      "Offering free 500m delivery on ₹200+ bills brought back neighborhood families who had shifted to delivery apps—with zero commission.",
    badge: "Zero app commission",
  },
];

const DEMO_WEEKLY_SALES = [
  { day: "Mon", rev: 6420, bills: 89 },
  { day: "Tue", rev: 7180, bills: 102 },
  { day: "Wed", rev: 6890, bills: 95 },
  { day: "Thu", rev: 8140, bills: 118 },
  { day: "Fri", rev: 8790, bills: 126 },
  { day: "Sat", rev: 9420, bills: 134 },
  { day: "Sun", rev: 10007, bills: 142 },
];

const DEMO_FEFO_QUEUE = [
  { name: "Amul Taaza Milk (500ml)", batch: "LOT-M24A", exp: "2 days left", qty: "14 Pouches", tone: "amber" },
  { name: "Harvest Atta Bread", batch: "LOT-B09", exp: "1 day left", qty: "6 Packs", tone: "rose" },
  { name: "Amul Spiced Chaas", batch: "LOT-C12", exp: "3 days left", qty: "18 Pouches", tone: "emerald" },
];

function useInViewOnce(threshold = 0.12) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return [ref, visible];
}

function CountUpValue({ target, prefix = "", suffix = "", duration = 700, active = true }) {
  const [val, setVal] = useState(target);

  useEffect(() => {
    if (!active) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setVal(target);
      return;
    }
    let rafId;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(target * eased));
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration, active]);

  return (
    <span className="font-tabular">
      {prefix}
      {val.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

const SAMPLE_PO_TEXT = `*Kirana Purchase Order (दुकान आर्डर)*
From: *Shree Ganesh Kirana Store*
Date: ${new Date().toLocaleDateString("en-IN")}

Items Required:
1. Parle-G Gluco Biscuits (800g) — *24 Packets*
2. Amul Taaza Toned Milk (500ml) — *40 Pouches*
3. Fortune Sunlite Sunflower Oil (1L) — *12 Bottles*
4. Maggi Masala Noodles (70g) — *48 Packets*

Please confirm wholesale rate & delivery time. Thank you!`;

const FEATURES = [
  {
    icon: TrendingUp,
    color: "bg-teal-50 text-teal-600",
    title: "2-Tap Smartphone POS Billing",
    desc: "Record customer sales in 2 seconds with Cash, UPI, or Credit. Stock updates automatically.",
    snippet: {
      label: "Bill #104 • ₹145 (UPI) • Stock auto-updated ✓",
      style: "bg-teal-50 text-teal-800 border-teal-200",
    },
  },
  {
    icon: BrainCircuit,
    color: "bg-emerald-50 text-emerald-600",
    title: "AI Restock Predictor",
    desc: "Know exact days of stock left and reorder quantities from your real daily POS sales.",
    snippet: {
      label: "Maggi 70g • 2.1 days left → Order 48 pkts",
      style: "bg-emerald-50 text-emerald-800 border-emerald-200",
    },
  },
  {
    icon: Clock,
    color: "bg-amber-50 text-amber-600",
    title: "FEFO & Expiry Clearance",
    desc: "Auto-pick earliest-expiring batches on every POS sale and clear Milk & Bread early.",
    snippet: {
      label: "FEFO Pick: LOT-M24A • Exp: 2 days",
      style: "bg-amber-50 text-amber-800 border-amber-200",
    },
  },
  {
    icon: MessageSquare,
    color: "bg-blue-50 text-blue-600",
    title: "1-Click WhatsApp Supplier PO",
    desc: "Save your own local distributors and send formatted purchase orders in one tap.",
    snippet: {
      label: "PO Ready: 4 items • Send via WhatsApp →",
      style: "bg-blue-50 text-blue-800 border-blue-200",
    },
  },
  {
    icon: Languages,
    color: "bg-purple-50 text-purple-600",
    title: "14+ Indian Languages",
    desc: "Use comfortably in English, Hindi, Hinglish, Marathi, Gujarati, Tamil, Telugu & more.",
    snippet: {
      label: "EN • हिं • Hinglish • मराठी • தமிழ்",
      style: "bg-purple-50 text-purple-800 border-purple-200",
    },
  },
  {
    icon: Trophy,
    color: "bg-orange-50 text-orange-600",
    title: "Gamified XP & Daily Streaks",
    desc: "Earn daily login streaks and POS sales milestones from Naya Dukandaar to Kirana Legend.",
    snippet: {
      label: "🔥 7-Day Streak • +75 Bonus XP",
      style: "bg-orange-50 text-orange-800 border-orange-200",
    },
  },
];

const FAQS = [
  {
    q: "Is my shop's inventory and sales data private from other shopkeepers?",
    a: "Yes. Every shopkeeper signs in with their own Email, Phone OTP, or Google account. Your products, sales, suppliers, and XP are stored in an isolated cloud folder protected by Firebase Security Rules.",
  },
  {
    q: "Can I add my own local suppliers and mandi contacts?",
    a: "Yes! KiranaStock AI lets you add your own distributors with their WhatsApp number, area, payment terms, and delivery lead time so you can send restock orders in 1 click.",
  },
  {
    q: "Do I need a barcode scanner or special hardware?",
    a: "No. Everything works right on your phone, tablet, or computer browser. You can enter products manually, scan/type barcodes optionally, or import sales via CSV.",
  },
  {
    q: "How does FEFO help reduce losses on Milk, Bread, and Dairy?",
    a: "When you log a sale, KiranaStock AI automatically deducts from the batch expiring earliest (First Expired, First Out) and alerts you before perishable items spoil.",
  },
];

export default function LandingView({
  onStartFree,
  onSignIn,
  currentLanguage = "en",
  onSelectLanguage,
}) {
  const [openFaq, setOpenFaq] = useState(0);
  const [legalTab, setLegalTab] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [poSheetOpen, setPoSheetOpen] = useState(false);
  const [copiedPo, setCopiedPo] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const [previewTab, setPreviewTab] = useState("overview"); // 'overview' | 'chart' | 'fefo'
  const [hoveredBarIdx, setHoveredBarIdx] = useState(6);
  const [demoExtraSales, setDemoExtraSales] = useState(0);
  const [demoFlash, setDemoFlash] = useState(false);

  // Interactive Seller Feedback state
  const [fbRating, setFbRating] = useState(5);
  const [fbStore, setFbStore] = useState("");
  const [fbComment, setFbComment] = useState("");
  const [fbSubmitted, setFbSubmitted] = useState(false);
  const [userFeedbacks, setUserFeedbacks] = useState(() => {
    try {
      const raw = localStorage.getItem("kiranastock_landing_feedback");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [heroRef, heroVisible] = useInViewOnce(0.08);
  const [featuresRef, featuresVisible] = useInViewOnce(0.1);
  const [stepsRef, stepsVisible] = useInViewOnce(0.12);
  const [trustRef, trustVisible] = useInViewOnce(0.1);
  const [pricingRef, pricingVisible] = useInViewOnce(0.12);
  const [faqRef, faqVisible] = useInViewOnce(0.12);

  useEffect(() => {
    const ids = ["features", "how-it-works", "trust", "pricing", "faq"];
    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: 0.01 }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const isHindi = currentLanguage === "hi" || currentLanguage === "hinglish";

  const handleToggleLang = () => {
    if (onSelectLanguage) {
      onSelectLanguage(isHindi ? "en" : "hi");
    }
  };

  const handleCopyPo = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_PO_TEXT);
      setCopiedPo(true);
      setTimeout(() => setCopiedPo(false), 2000);
    } catch (_) {
      setCopiedPo(false);
    }
  };

  const whatsappPreviewUrl = `https://wa.me/?text=${encodeURIComponent(SAMPLE_PO_TEXT)}`;

  const handleFeedbackSubmit = (e) => {
    e.preventDefault();
    if (!fbComment.trim()) return;
    const entry = {
      id: `fb-${Date.now()}`,
      rating: fbRating,
      store: fbStore.trim() || "Kirana Store Owner",
      comment: fbComment.trim(),
      date: new Date().toLocaleDateString("en-IN"),
    };
    const next = [entry, ...userFeedbacks].slice(0, 4);
    setUserFeedbacks(next);
    try {
      localStorage.setItem("kiranastock_landing_feedback", JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    setFbComment("");
    setFbStore("");
    setFbSubmitted(true);
    setTimeout(() => setFbSubmitted(false), 3500);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans overflow-x-hidden">
      {/* 1. Mobile-First Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          {/* Brand */}
          <a href="#" className="flex items-center gap-2 shrink-0 min-h-[44px]">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-xs shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div className="flex items-center">
              <span className="font-black text-base sm:text-lg tracking-tight text-slate-900">
                KiranaStock
              </span>
              <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                AI
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
            {[
              { id: "features", label: "Features" },
              { id: "how-it-works", label: "How It Works" },
              { id: "trust", label: "Seller Trust" },
              { id: "pricing", label: "Pricing" },
              { id: "faq", label: "FAQ" },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`ks-nav-link py-2 ${activeSection === item.id ? "is-active" : ""}`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right Controls: Compact Language Toggle + Desktop Actions / Mobile Drawer Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Compact EN | हिं Pill (44px tap target) */}
            <button
              type="button"
              onClick={handleToggleLang}
              aria-label="Switch language between English and Hindi"
              className="ks-icon-btn min-h-[44px] px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
            >
              <span className={!isHindi ? "text-emerald-700" : "text-slate-400"}>EN</span>
              <span className="text-slate-300">|</span>
              <span className={isHindi ? "text-emerald-700" : "text-slate-400"}>हिं</span>
            </button>

            {/* Desktop Sign In & Start Free */}
            <button
              onClick={onSignIn}
              className="ks-btn-secondary hidden md:inline-flex items-center min-h-[44px] px-3.5 rounded-xl border border-transparent text-xs font-bold text-slate-700 cursor-pointer"
            >
              Sign In
            </button>
            <button
              onClick={onStartFree}
              className="ks-btn-primary hidden sm:inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl text-xs font-bold text-white bg-[#047857] hover:bg-[#065f46] shadow-xs cursor-pointer"
            >
              <span>Start Free</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {/* Mobile Drawer Trigger (44x44px tap target) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="ks-icon-btn md:hidden min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Smooth Sliding Mobile Navigation Drawer */}
        <div
          className={`md:hidden grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
            mobileMenuOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"
          }`}
        >
          <div className="overflow-hidden">
            <div className="border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-lg">
              {[
                { href: "#features", id: "features", label: "Features" },
                { href: "#how-it-works", id: "how-it-works", label: "How It Works" },
                { href: "#trust", id: "trust", label: "Seller Trust" },
                { href: "#pricing", id: "pricing", label: "Pricing" },
                { href: "#faq", id: "faq", label: "FAQ" },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center min-h-[44px] px-3 rounded-xl text-sm font-semibold transition-colors ${
                    activeSection === link.id
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {link.label}
                </a>
              ))}
              <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSignIn();
                  }}
                  className="ks-btn-secondary w-full min-h-[44px] rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800 cursor-pointer"
                >
                  Sign In to Store
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onStartFree();
                  }}
                  className="ks-btn-primary w-full min-h-[44px] rounded-xl bg-[#047857] text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Create Free Store Account</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/80 via-white to-white pt-8 pb-12 sm:pt-14 sm:pb-20">
        {/* Subtle Ambient Mesh Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full bg-gradient-to-tr from-emerald-200/35 via-teal-100/25 to-amber-100/20 blur-3xl"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100/90 border border-emerald-200/90 text-emerald-900 text-xs font-bold shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>
                  {isHindi
                    ? "भारतीय किराना स्टोर्स के लिए पूरा स्मार्टफोन POS + स्टॉक सिस्टम"
                    : "Complete Smartphone POS + Smart Inventory for Indian Kirana"}
                </span>
              </div>

              <h1 className="text-[28px] sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-[1.14]">
                {isHindi ? (
                  <>
                    फोन से चलाएं पूरा किराना POS।{" "}
                    <span className="bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-600 bg-clip-text text-transparent">
                      स्टॉक और मुनाफा अपने हाथ में।
                    </span>
                  </>
                ) : (
                  <>
                    Run Your Kirana POS on Your Phone.{" "}
                    <span className="bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-600 bg-clip-text text-transparent">
                      Zero Stockouts. Zero Expiry Loss.
                    </span>
                  </>
                )}
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                {isHindi
                  ? "2 सेकंड में ग्राहक का बिल बनाएं (Cash/UPI), स्टॉक अपने-आप अपडेट करें, और 1 टैप में WhatsApp पर सप्लायर को ऑर्डर भेजें—बिना PC के।"
                  : "Bill customers in 2 taps (Cash & UPI), auto-deduct stock with FEFO expiry tracking, and send WhatsApp restock orders—no PC required."}
              </p>

              {/* Thumb-Friendly Full-Width CTAs on Mobile */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                <button
                  onClick={onStartFree}
                  className="ks-btn-primary w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-2xl bg-[#047857] hover:bg-[#065f46] text-white text-sm font-bold shadow-lg shadow-emerald-900/15 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{isHindi ? "मुफ़्त स्टोर अकाउंट बनाएं" : "Create Free Store Account"}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  onClick={onSignIn}
                  className="ks-btn-secondary w-full sm:w-auto min-h-[46px] px-5 py-3 rounded-2xl bg-white border border-slate-300 text-slate-800 text-sm font-bold flex items-center justify-center cursor-pointer"
                >
                  <span>{isHindi ? "स्टोर में साइन इन करें" : "Sign In to Store"}</span>
                </button>
              </div>

              {/* Crisp Trust Indicators */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs text-slate-600 font-medium">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Email, Phone OTP &amp; Google</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>100% Isolated Cloud Data</span>
                </div>
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Mobile &amp; Desktop Ready</span>
                </div>
              </div>
            </div>

            {/* Right Interactive Dashboard Preview Card (Sleek SaaS App Window) */}
            <div ref={heroRef} className={`lg:col-span-6 ks-reveal ${heroVisible ? "is-visible" : ""}`}>
              <div className="rounded-3xl bg-white border border-slate-200/90 shadow-2xl shadow-emerald-950/10 overflow-hidden hover:border-emerald-300/80 transition-colors duration-300">
                {/* Browser/App Window Top Bar */}
                <div className="px-3 sm:px-4 py-2.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80 shrink-0" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80 shrink-0" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80 shrink-0" />
                    <span className="ml-1.5 text-[11px] font-semibold text-slate-500 truncate whitespace-nowrap">
                      kiranastock.ai<span className="hidden sm:inline"> • Live POS Demo</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDemoExtraSales((prev) => prev + 145);
                      setDemoFlash(true);
                      setTimeout(() => setDemoFlash(false), 1200);
                    }}
                    className="ks-btn-secondary px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-[10px] sm:text-[11px] font-bold text-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {demoFlash ? "✓ +₹145 (+5 XP)" : "⚡ +₹145 Sale"}
                  </button>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                {/* Preview Header + Interactive View Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Store className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 truncate block">
                        Shree Ganesh Kirana Store
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400">
                        Interactive Demo Preview
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    {[
                      { id: "overview", label: "Overview" },
                      { id: "chart", label: "7d Sales" },
                      { id: "fefo", label: "FEFO" },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPreviewTab(tab.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all duration-200 cursor-pointer ${
                          previewTab === tab.id
                            ? "bg-white text-emerald-700 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Delivery Alert + Interactive WhatsApp PO Trigger */}
                <div className="ks-widget rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50/70 border border-emerald-200 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Rocket className="w-4 h-4 -rotate-45" />
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-slate-900">
                        4 Items at Risk Before Delivery
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        Parle-G, Amul Milk, Fortune Oil, Maggi
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPoSheetOpen(true)}
                    className="ks-btn-primary w-full sm:w-auto min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp PO</span>
                  </button>
                </div>

                {/* Tab Content Container (Fixed Smooth Min-Height to Prevent Layout Jump) */}
                <div className="min-h-[168px] flex flex-col justify-between gap-3">
                  {previewTab === "overview" && (
                    <>
                      {/* 3 KPI Stat Cards with Count-Up */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="ks-widget bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80">
                          <div className="text-[11px] text-slate-500 font-semibold">Inventory Value</div>
                          <div className="text-lg font-black text-slate-900 mt-0.5">
                            <CountUpValue target={27536} prefix="₹" active={heroVisible} />
                          </div>
                          <div className="text-[11px] text-emerald-600 font-bold mt-0.5">
                            ↑ 12% this week
                          </div>
                        </div>
                        <div className="ks-widget bg-rose-50/60 p-3.5 rounded-2xl border border-rose-200/70">
                          <div className="text-[11px] text-rose-700 font-semibold">Running Low</div>
                          <div className="text-lg font-black text-rose-600 mt-0.5">
                            <CountUpValue target={6} suffix=" items" duration={500} active={heroVisible} />
                          </div>
                          <div className="text-[11px] text-rose-500 font-bold mt-0.5">
                            ≤ 2 days stock left
                          </div>
                        </div>
                        <div className="ks-widget bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80">
                          <div className="text-[11px] text-slate-500 font-semibold">Today&apos;s Sales</div>
                          <div className="text-lg font-black text-slate-900 mt-0.5 font-tabular">
                            {demoExtraSales > 0 ? (
                              `₹${(10007 + demoExtraSales).toLocaleString("en-IN")}`
                            ) : (
                              <CountUpValue target={10007} prefix="₹" active={heroVisible} />
                            )}
                          </div>
                          <div className="text-[11px] text-emerald-600 font-bold mt-0.5">
                            ↑ 26% vs yesterday
                          </div>
                        </div>
                      </div>

                      {/* FEFO Clearance Pill */}
                      <div className="ks-widget rounded-2xl bg-amber-50 border border-amber-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-start sm:items-center gap-2.5">
                          <Package className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
                          <span className="text-xs font-semibold text-slate-800">
                            FEFO Active: Amul Milk LOT-M24A picked first (Exp: 2 days)
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full w-fit shrink-0">
                          Saved ₹650
                        </span>
                      </div>
                    </>
                  )}

                  {previewTab === "chart" && (
                    <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">
                          7-Day Store Sales (Demo Data)
                        </span>
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          {DEMO_WEEKLY_SALES[hoveredBarIdx]?.day}: ₹
                          {DEMO_WEEKLY_SALES[hoveredBarIdx]?.rev.toLocaleString("en-IN")} •{" "}
                          {DEMO_WEEKLY_SALES[hoveredBarIdx]?.bills} bills
                        </span>
                      </div>
                      <div className="grid grid-cols-7 gap-2 items-end h-28 pt-3">
                        {DEMO_WEEKLY_SALES.map((d, idx) => {
                          const pct = Math.round((d.rev / 10500) * 100);
                          const isSelected = hoveredBarIdx === idx;
                          return (
                            <button
                              key={d.day}
                              type="button"
                              onMouseEnter={() => setHoveredBarIdx(idx)}
                              onClick={() => setHoveredBarIdx(idx)}
                              className="flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer"
                            >
                              <div className="w-full flex-1 flex items-end justify-center">
                                <div
                                  style={{ height: `${pct}%` }}
                                  className={`ks-bar w-full max-w-[26px] rounded-t-lg transition-all duration-300 ${
                                    isSelected
                                      ? "bg-emerald-600 shadow-sm shadow-emerald-500/30"
                                      : "bg-emerald-200 group-hover:bg-emerald-400"
                                  }`}
                                />
                              </div>
                              <span
                                className={`text-[10px] font-bold ${
                                  isSelected ? "text-emerald-700" : "text-slate-500"
                                }`}
                              >
                                {d.day}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {previewTab === "fefo" && (
                    <div className="space-y-2">
                      {DEMO_FEFO_QUEUE.map((row) => (
                        <div
                          key={row.batch}
                          className="ks-widget p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{row.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {row.batch} • {row.qty}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                              row.tone === "rose"
                                ? "bg-rose-100 text-rose-700"
                                : row.tone === "amber"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {row.exp}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Beat Zepto/Blinkit Free 500m Delivery Pill */}
                <div className="ks-widget rounded-2xl bg-blue-50/80 border border-blue-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-800">
                    🚲 <b>Free 500m Delivery</b> on ₹200+ orders — Beat Quick Commerce (₹0 fee)
                  </div>
                  <span className="text-[11px] font-bold text-blue-700 bg-blue-100 px-2.5 py-0.5 rounded-full w-fit shrink-0">
                    ₹0 API Cost
                  </span>
                </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick-Commerce Shield Value Strip */}
          <div className="mt-10 sm:mt-14 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { stat: "0% Commission", sub: "Keep 100% of every sale vs delivery apps" },
              { stat: "500m Free Delivery", sub: "Turn ₹200+ neighborhood bills into loyal VIPs" },
              { stat: "< 2s Phone POS", sub: "Multi-item search, SKU & barcode scan" },
              { stat: "Auto FEFO Guard", sub: "Flags expired batches before billing" },
            ].map((item) => (
              <div
                key={item.stat}
                className="ks-widget rounded-2xl bg-white/90 border border-slate-200/90 px-4 py-3.5 shadow-2xs"
              >
                <div className="text-sm sm:text-base font-black text-emerald-700">{item.stat}</div>
                <div className="text-[11px] sm:text-xs text-slate-600 mt-0.5">{item.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Features Grid with Visual Cue Snippets */}
      <section id="features" ref={featuresRef} className="py-12 sm:py-20 bg-slate-50 border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`text-center max-w-2xl mx-auto mb-8 sm:mb-12 ks-reveal ${featuresVisible ? "is-visible" : ""}`}>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Everything Your Kirana Needs
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              Full Kirana POS + AI Restocking in One App
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Start billing from your phone in 30 seconds—no computer, barcode gun, or accounting
              knowledge needed.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {FEATURES.map((f, idx) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  style={{ "--ks-delay": `${idx * 60}ms` }}
                  className={`ks-card ks-reveal ${featuresVisible ? "is-visible" : ""} bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between gap-4`}
                >
                  <div>
                    <div
                      className={`ks-card-icon w-11 h-11 rounded-xl ${f.color} flex items-center justify-center mb-3.5`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{f.title}</h3>
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mt-1.5">
                      {f.desc}
                    </p>
                  </div>
                  {/* Concrete Visual Cue Snippet */}
                  <div
                    className={`px-3 py-2 rounded-xl border text-[11px] font-bold ${f.snippet.style}`}
                  >
                    {f.snippet.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. How It Works */}
      <section id="how-it-works" ref={stepsRef} className="py-12 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`text-center max-w-xl mx-auto mb-8 sm:mb-12 ks-reveal ${stepsVisible ? "is-visible" : ""}`}>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              3 Simple Steps
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              Start in Under 2 Minutes
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {[
              {
                step: "01",
                title: "30-Second Store Setup",
                desc: "Sign up with Phone OTP, Google, or Email and load the Top 18 Indian Kirana items in 1 click.",
              },
              {
                step: "02",
                title: "Bill Customers in 2 Taps",
                desc: "Use the phone POS button (+ Sale) to record Cash or UPI sales—stock & FEFO batches update automatically.",
              },
              {
                step: "03",
                title: "Reorder on Time via WhatsApp",
                desc: "Follow AI reorder alerts and send 1-click WhatsApp POs before best-sellers hit zero.",
              },
            ].map((item, idx) => (
              <div
                key={item.step}
                style={{ "--ks-delay": `${idx * 80}ms` }}
                className={`ks-card ks-reveal ${stepsVisible ? "is-visible" : ""} p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200/80`}
              >
                <div className="ks-card-icon inline-block text-2xl sm:text-3xl font-black text-emerald-600/35 mb-1.5">
                  {item.step}
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mt-1.5">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4.5 Seller Trust & Shopkeeper Feedback */}
      <section id="trust" ref={trustRef} className="py-12 sm:py-20 bg-slate-50 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className={`text-center max-w-2xl mx-auto ks-reveal ${trustVisible ? "is-visible" : ""}`}>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Built on Seller Trust
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              Why Indian Kirana Owners Trust KiranaStock AI
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Your store data stays 100% private to your account—no third-party ads, no hidden
              commissions, and full Indian compliance.
            </p>
          </div>

          {/* 4 Trust Pillars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {[
              {
                icon: Lock,
                title: "100% Isolated Cloud",
                desc: "Every shopkeeper has a private Firebase folder—other stores never see your prices or sales.",
              },
              {
                icon: ShieldCheck,
                title: "DPDP Act 2023 Ready",
                desc: "Built for Indian retail privacy with Owner PIN protection on voiding bills & deleting CRM.",
              },
              {
                icon: Smartphone,
                title: "Zero Commission POS",
                desc: "Keep 100% of every ₹100 sold—unlike quick-commerce apps that charge 15–25%.",
              },
              {
                icon: Languages,
                title: "14+ Indian Languages",
                desc: "Switch between English, Hindi, Hinglish, Marathi, Tamil, Telugu, Gujarati & more.",
              },
            ].map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  style={{ "--ks-delay": `${idx * 50}ms` }}
                  className={`ks-widget ks-reveal ${trustVisible ? "is-visible" : ""} bg-white p-4 rounded-2xl border border-slate-200/90 flex items-start gap-3`}
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{pillar.title}</div>
                    <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">{pillar.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pilot Store Stories */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {PILOT_TESTIMONIALS.map((t, idx) => (
              <div
                key={t.name}
                style={{ "--ks-delay": `${idx * 70}ms` }}
                className={`ks-card ks-reveal ${trustVisible ? "is-visible" : ""} bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between gap-4`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      ))}
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      Pilot Store Story
                    </span>
                  </div>
                  <div className="relative">
                    <Quote className="w-4 h-4 text-emerald-200 mb-1" />
                    <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-900">{t.name}</div>
                    <div className="text-[11px] text-slate-500">{t.store}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold shrink-0">
                    {t.badge}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Shopkeeper Feedback Box */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs max-w-3xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Share Your Feedback or Feature Request
                </h3>
                <p className="text-xs text-slate-500">
                  Tell us what would make KiranaStock AI even better for your shop.
                </p>
              </div>
              <div className="flex items-center gap-1" aria-label="Rate KiranaStock AI">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setFbRating(star)}
                    className="p-1 cursor-pointer transition-transform hover:scale-110 active:scale-95"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= fbRating
                          ? "fill-amber-400 text-amber-500"
                          : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleFeedbackSubmit} className="pt-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={fbStore}
                  onChange={(e) => setFbStore(e.target.value)}
                  placeholder="Your Store Name & City (optional)"
                  className="sm:col-span-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
                <input
                  type="text"
                  required
                  value={fbComment}
                  onChange={(e) => setFbComment(e.target.value)}
                  placeholder="Write your feedback or suggestion..."
                  className="sm:col-span-2 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="text-[11px] font-semibold text-emerald-700">
                  {fbSubmitted && "✓ Thank you! Your feedback has been saved."}
                </div>
                <button
                  type="submit"
                  className="ks-btn-primary px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Feedback</span>
                </button>
              </div>
            </form>

            {userFeedbacks.length > 0 && (
              <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Your Recent Feedback
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {userFeedbacks.map((fb) => (
                    <div
                      key={fb.id}
                      className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 truncate">{fb.store}</span>
                        <span className="text-[10px] font-bold text-amber-600 shrink-0">
                          {"★".repeat(fb.rating)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-700 mt-1">{fb.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. Pricing / Free Plan */}
      <section id="pricing" ref={pricingRef} className="relative overflow-hidden py-14 sm:py-16 bg-[#0d1527] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[340px] rounded-full bg-emerald-500/15 blur-3xl"
        />
        <div className={`relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center ks-reveal ${pricingVisible ? "is-visible" : ""}`}>
          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            Free Launch Plan
          </span>
          <h2 className="text-2xl sm:text-4xl font-black mt-4">
            Start Managing Your Kirana Store for ₹0
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-3 max-w-xl mx-auto">
            Full access to AI restock predictions, FEFO batch tracking, WhatsApp supplier orders,
            Indian language support, and XP rewards.
          </p>

          <div className="ks-widget mt-7 bg-white/5 border border-white/10 rounded-3xl p-5 sm:p-8 max-w-lg mx-auto text-left">
            <div className="flex items-baseline justify-between border-b border-white/10 pb-4 mb-4">
              <div>
                <div className="text-base font-bold">Kirana Store Starter</div>
                <div className="text-xs text-slate-400">Everything needed for daily store ops</div>
              </div>
              <div className="text-3xl font-black text-emerald-400">
                ₹0<span className="text-xs font-medium text-slate-400">/mo</span>
              </div>
            </div>

            <ul className="space-y-3 text-xs sm:text-[13px] text-slate-200 mb-6">
              {[
                "Unlimited products, batches & FEFO expiry tracking",
                "AI restock predictor & delivery risk alerts",
                "Private cloud backup per shopkeeper (Firebase)",
                "Custom supplier directory with 1-click WhatsApp PO",
                "14+ Indian languages & gamified daily streaks",
              ].map((perk) => (
                <li key={perk} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={onStartFree}
              className="ks-btn-primary w-full min-h-[46px] py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Create Free Store Account</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 6. FAQ Section */}
      <section id="faq" ref={faqRef} className="py-12 sm:py-20 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`text-center mb-8 sm:mb-10 ks-reveal ${faqVisible ? "is-visible" : ""}`}>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  style={{ "--ks-delay": `${idx * 50}ms` }}
                  className={`ks-widget ks-reveal ${faqVisible ? "is-visible" : ""} rounded-2xl border ${
                    isOpen ? "border-emerald-200 bg-emerald-50/25" : "border-slate-200 bg-slate-50/50"
                  } overflow-hidden`}
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full min-h-[52px] px-4 sm:px-5 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="text-sm font-bold text-slate-900">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-emerald-700" : ""
                      }`}
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-240 ease-out ${
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-4 sm:px-5 pb-4 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                        {item.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Footer with Indian Legal Policies & Original Social Icons */}
      <footer className="border-t border-slate-200 bg-slate-50 pt-10 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-slate-200/80">
            {/* Brand & Socials */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-black text-base text-slate-900">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center">
                  <Store className="w-4 h-4" />
                </div>
                <span>KiranaStock AI</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed max-w-xs">
                Smart inventory, AI restock predictions, FEFO expiry protection, and WhatsApp
                supplier ordering built for Indian kirana stores.
              </p>

              {/* Original Social Icons: Instagram, Facebook, YouTube */}
              <div className="flex items-center gap-2.5 pt-1">
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  title="Follow KiranaStock on Instagram"
                  className="ks-icon-btn w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center"
                >
                  <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none">
                    <defs>
                      <linearGradient id="igGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#FD5949" />
                        <stop offset="50%" stopColor="#D6249F" />
                        <stop offset="100%" stopColor="#285AEB" />
                      </linearGradient>
                    </defs>
                    <rect
                      x="2"
                      y="2"
                      width="20"
                      height="20"
                      rx="5.5"
                      stroke="url(#igGrad)"
                      strokeWidth="2.2"
                    />
                    <circle cx="12" cy="12" r="4.2" stroke="url(#igGrad)" strokeWidth="2.2" />
                    <circle cx="17.5" cy="6.5" r="1.3" fill="url(#igGrad)" />
                  </svg>
                </a>

                <a
                  href="https://www.facebook.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  title="Follow KiranaStock on Facebook"
                  className="ks-icon-btn w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center"
                >
                  <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="#1877F2">
                    <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.43c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.235 2.686.235v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.249h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
                  </svg>
                </a>

                <a
                  href="https://www.youtube.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  title="Watch KiranaStock on YouTube"
                  className="ks-icon-btn w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"
                      fill="#FF0000"
                    />
                    <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="#FFFFFF" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Product Links */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
                Product
              </div>
              <ul className="space-y-1 text-xs text-slate-600">
                <li>
                  <a href="#features" className="inline-flex items-center min-h-[36px] hover:text-emerald-700 font-medium">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="inline-flex items-center min-h-[36px] hover:text-emerald-700 font-medium">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="inline-flex items-center min-h-[36px] hover:text-emerald-700 font-medium">
                    Free Launch Plan
                  </a>
                </li>
                <li>
                  <a href="#faq" className="inline-flex items-center min-h-[36px] hover:text-emerald-700 font-medium">
                    FAQ
                  </a>
                </li>
                <li>
                  <button
                    onClick={onSignIn}
                    className="inline-flex items-center min-h-[36px] hover:text-emerald-700 font-semibold cursor-pointer"
                  >
                    Sign In
                  </button>
                </li>
                <li>
                  <button
                    onClick={onStartFree}
                    className="inline-flex items-center min-h-[36px] text-emerald-700 hover:text-emerald-900 font-bold cursor-pointer"
                  >
                    Start Free →
                  </button>
                </li>
              </ul>
            </div>

            {/* Legal & Compliance (India) */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
                Legal &amp; Policies (India)
              </div>
              <ul className="space-y-1 text-xs text-slate-600">
                <li>
                  <button
                    onClick={() => setLegalTab("privacy")}
                    className="inline-flex items-center min-h-[36px] hover:text-emerald-700 font-medium cursor-pointer"
                  >
                    Privacy Policy (DPDP Act, 2023)
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setLegalTab("terms")}
                    className="inline-flex items-center min-h-[36px] hover:text-emerald-700 font-medium cursor-pointer"
                  >
                    Terms of Use
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setLegalTab("refund")}
                    className="inline-flex items-center min-h-[36px] hover:text-emerald-700 font-medium cursor-pointer"
                  >
                    Refund &amp; Cancellation Policy
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setLegalTab("grievance")}
                    className="inline-flex items-center min-h-[36px] hover:text-emerald-700 font-medium cursor-pointer"
                  >
                    Grievance Officer &amp; IT Rules
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500 text-center sm:text-left">
            <div>© 2026 KiranaStock AI. Built in India for Indian Kirana &amp; Retail Stores.</div>
            <div className="flex items-center gap-1.5 font-semibold text-emerald-700">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Compliant with India DPDP Act 2023 &amp; IT Act 2000</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Interactive Sample WhatsApp PO Mobile Sheet / Modal */}
      {poSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in duration-150">
            <div className="p-4 sm:p-5 bg-emerald-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MessageSquare className="w-5 h-5" />
                <div>
                  <div className="text-sm font-bold">Sample WhatsApp Purchase Order</div>
                  <div className="text-[11px] text-emerald-100">
                    1-Click Restock Slip Preview
                  </div>
                </div>
              </div>
              <button
                onClick={() => setPoSheetOpen(false)}
                aria-label="Close purchase order preview"
                className="min-h-[40px] min-w-[40px] rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 leading-relaxed">
                {SAMPLE_PO_TEXT}
              </pre>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyPo}
                  className="ks-btn-secondary flex-1 min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedPo ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Copied PO!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy PO Message</span>
                    </>
                  )}
                </button>
                <a
                  href={whatsappPreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ks-btn-primary flex-1 min-h-[44px] px-4 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <span>Open in WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      <LegalModal
        isOpen={Boolean(legalTab)}
        initialTab={legalTab || "privacy"}
        onClose={() => setLegalTab(null)}
      />
    </div>
  );
}
