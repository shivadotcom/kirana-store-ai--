import React, { useState } from "react";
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
} from "lucide-react";
import LegalModal from "./LegalModal";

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
            <a href="#features" className="hover:text-emerald-700 transition-colors py-2">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-emerald-700 transition-colors py-2">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-emerald-700 transition-colors py-2">
              Pricing
            </a>
            <a href="#faq" className="hover:text-emerald-700 transition-colors py-2">
              FAQ
            </a>
          </nav>

          {/* Right Controls: Compact Language Toggle + Desktop Actions / Mobile Drawer Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Compact EN | हिं Pill (44px tap target) */}
            <button
              type="button"
              onClick={handleToggleLang}
              aria-label="Switch language between English and Hindi"
              className="min-h-[44px] px-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span className={!isHindi ? "text-emerald-700" : "text-slate-400"}>EN</span>
              <span className="text-slate-300">|</span>
              <span className={isHindi ? "text-emerald-700" : "text-slate-400"}>हिं</span>
            </button>

            {/* Desktop Sign In & Start Free */}
            <button
              onClick={onSignIn}
              className="hidden md:inline-flex items-center min-h-[44px] px-3.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              onClick={onStartFree}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl text-xs font-bold text-white bg-[#047857] hover:bg-[#065f46] shadow-xs transition-all cursor-pointer"
            >
              <span>Start Free</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {/* Mobile Drawer Trigger (44x44px tap target) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="md:hidden min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-lg">
            {[
              { href: "#features", label: "Features" },
              { href: "#how-it-works", label: "How It Works" },
              { href: "#pricing", label: "Pricing" },
              { href: "#faq", label: "FAQ" },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center min-h-[44px] px-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50"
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
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800 cursor-pointer"
              >
                Sign In to Store
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onStartFree();
                }}
                className="w-full min-h-[44px] rounded-xl bg-[#047857] text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Create Free Store Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section */}
      <section className="relative bg-gradient-to-b from-emerald-50/70 via-white to-white pt-8 pb-12 sm:pt-14 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100/80 border border-emerald-200 text-emerald-900 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>
                  {isHindi
                    ? "भारतीय किराना स्टोर्स के लिए पूरा स्मार्टफोन POS + स्टॉक सिस्टम"
                    : "Complete Smartphone POS + Smart Inventory for Indian Kirana"}
                </span>
              </div>

              <h1 className="text-[28px] sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-[1.15]">
                {isHindi ? (
                  <>
                    फोन से चलाएं पूरा किराना POS।{" "}
                    <span className="text-emerald-700">स्टॉक और मुनाफा अपने हाथ में।</span>
                  </>
                ) : (
                  <>
                    Run Your Kirana POS on Your Phone.{" "}
                    <span className="text-emerald-700">Zero Stockouts. Zero Expiry Loss.</span>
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
                  className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-2xl bg-[#047857] hover:bg-[#065f46] text-white text-sm font-bold shadow-lg shadow-emerald-900/15 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{isHindi ? "मुफ़्त स्टोर अकाउंट बनाएं" : "Create Free Store Account"}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  onClick={onSignIn}
                  className="w-full sm:w-auto min-h-[46px] px-5 py-3 rounded-2xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-sm font-bold transition-all flex items-center justify-center cursor-pointer"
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

            {/* Right Interactive Dashboard Preview Card (Light Crisp Surface) */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xl shadow-slate-200/70 space-y-4">
                {/* Preview Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Store className="w-4 h-4" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      Shree Ganesh Kirana Store
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 shrink-0">
                    🔥 7d Streak • L3 Vyapari
                  </span>
                </div>

                {/* Delivery Alert + Interactive WhatsApp PO Trigger */}
                <div className="rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50/70 border border-emerald-200 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                    className="w-full sm:w-auto min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp PO</span>
                  </button>
                </div>

                {/* 3 KPI Stat Cards (Stacked on Mobile, 3-col on sm+) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80">
                    <div className="text-[11px] text-slate-500 font-semibold">Inventory Value</div>
                    <div className="text-lg font-black text-slate-900 mt-0.5">₹27,536</div>
                    <div className="text-[11px] text-emerald-600 font-bold mt-0.5">
                      ↑ 12% this week
                    </div>
                  </div>
                  <div className="bg-rose-50/60 p-3.5 rounded-2xl border border-rose-200/70">
                    <div className="text-[11px] text-rose-700 font-semibold">Running Low</div>
                    <div className="text-lg font-black text-rose-600 mt-0.5">6 items</div>
                    <div className="text-[11px] text-rose-500 font-bold mt-0.5">
                      ≤ 2 days stock left
                    </div>
                  </div>
                  <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80">
                    <div className="text-[11px] text-slate-500 font-semibold">Today&apos;s Sales</div>
                    <div className="text-lg font-black text-slate-900 mt-0.5">₹10,007</div>
                    <div className="text-[11px] text-emerald-600 font-bold mt-0.5">
                      ↑ 26% vs yesterday
                    </div>
                  </div>
                </div>

                {/* FEFO Clearance Pill */}
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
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

                {/* Beat Zepto/Blinkit Free 500m Delivery Pill */}
                <div className="rounded-2xl bg-blue-50/80 border border-blue-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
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
      </section>

      {/* 3. Features Grid with Visual Cue Snippets */}
      <section id="features" className="py-12 sm:py-20 bg-slate-50 border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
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
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-emerald-200 transition-all flex flex-col justify-between gap-4"
                >
                  <div>
                    <div
                      className={`w-11 h-11 rounded-xl ${f.color} flex items-center justify-center mb-3.5`}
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
      <section id="how-it-works" className="py-12 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-8 sm:mb-12">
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
            ].map((item) => (
              <div
                key={item.step}
                className="p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200/80"
              >
                <div className="text-2xl sm:text-3xl font-black text-emerald-600/30 mb-1.5">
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

      {/* 5. Pricing / Free Plan */}
      <section id="pricing" className="py-14 sm:py-16 bg-[#0d1527] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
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

          <div className="mt-7 bg-white/5 border border-white/10 rounded-3xl p-5 sm:p-8 max-w-lg mx-auto text-left">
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
              className="w-full min-h-[46px] py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Create Free Store Account</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 6. FAQ Section */}
      <section id="faq" className="py-12 sm:py-20 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-10">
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
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full min-h-[52px] px-4 sm:px-5 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="text-sm font-bold text-slate-900">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-4 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                      {item.a}
                    </div>
                  )}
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
                  className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center hover:border-pink-300 hover:shadow-xs transition-all"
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
                  className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center hover:border-blue-300 hover:shadow-xs transition-all"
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
                  className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center hover:border-rose-300 hover:shadow-xs transition-all"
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
                  className="flex-1 min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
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
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white text-xs font-bold flex items-center justify-center gap-1.5"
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
