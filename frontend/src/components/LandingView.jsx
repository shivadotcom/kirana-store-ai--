import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Store,
  Smartphone,
  QrCode,
  Truck,
  ShieldCheck,
  Layers,
  Receipt,
  TrendingUp,
  ShoppingBag,
  SlidersHorizontal,
  MapPin,
  Clock,
  Lock,
} from "lucide-react";
import MarketingHeader from "./marketing/MarketingHeader";
import MarketingFooter from "./marketing/MarketingFooter";
import LegalModal from "./LegalModal";
import {
  RETAIL_TYPES,
  FEATURE_GROUPS,
  MERCHANT_CONTROLS,
  ONBOARDING_STEPS,
  SECURITY_SAFEGUARDS,
  FAQS,
} from "./marketing/marketingContent";

const GROUP_STYLES = {
  coral: { badge: "bg-[#FFF1ED] text-[#C83718]", dot: "bg-[#E84A27]", icon: Receipt },
  cobalt: { badge: "bg-[#EFF4FF] text-[#1D56D8]", dot: "bg-[#1D56D8]", icon: Layers },
  ink: { badge: "bg-[#EBF0F7] text-[#0E1A2B]", dot: "bg-[#0E1A2B]", icon: ShoppingBag },
};

export default function LandingView({ onStartFree, onSignIn }) {
  const [openFaq, setOpenFaq] = useState(0);
  const [legalDoc, setLegalDoc] = useState(null);

  return (
    <div id="top" className="min-h-screen bg-white text-[#0E1A2B] flex flex-col">
      <MarketingHeader onSignIn={onSignIn} onStartFree={onStartFree} />

      <main className="flex-1">
        {/* ============================================================
            SECTION 2: HERO (Mobile-First, Communicates Within 5 Seconds)
           ============================================================ */}
        <section className="relative bg-white border-b border-slate-200/80 overflow-x-clip">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left: Positioning & CTAs */}
              <div className="lg:col-span-6 space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF4FF] text-[#1D56D8] text-xs font-bold">
                  <Store className="w-3.5 h-3.5 shrink-0" />
                  <span>For India&apos;s Independent Retailers</span>
                </div>

                <h1 className="text-[32px] leading-[1.12] sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-[#0E1A2B]">
                  Manage Your Shop and Online Store.{" "}
                  <span className="text-[#E84A27]">Both in One Place.</span>
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Manage your physical shop, create your own online store, receive customer orders and manage local deliveries from one platform — built for independent neighbourhood retailers.
                </p>

                {/* Primary + Secondary CTAs */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onStartFree}
                    className="mkt-btn-coral inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-[15px] font-bold min-h-[48px] cursor-pointer"
                  >
                    <span>Create Your Free Store</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                  <a
                    href="#how-it-works"
                    className="mkt-btn-outline inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-[15px] font-semibold min-h-[48px]"
                  >
                    <span>See How It Works</span>
                  </a>
                </div>

                <p className="text-xs text-slate-500">
                  Free Launch Plan • Works on any Android phone • No central delivery fleet
                </p>

                {/* Retail types strip */}
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Built for everyday retail
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {RETAIL_TYPES.map((t) => (
                      <span
                        key={t}
                        className="px-2.5 py-1 rounded-md bg-[#F4F6FA] text-slate-700 text-xs font-medium"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Documentary Hero Photo + Subtle Connected Status Pill */}
              <div className="lg:col-span-6">
                <div className="relative">
                  <div className="rounded-2xl overflow-hidden border border-slate-200 bg-[#F4F6FA] shadow-lg">
                    <img
                      src="/marketing/hero-retailer.jpg"
                      alt="Indian neighbourhood shopkeeper checking a customer order on his smartphone at his retail store counter"
                      width="1200"
                      height="900"
                      fetchPriority="high"
                      className="w-full h-auto object-cover aspect-[4/3]"
                    />
                  </div>
                  {/* Compact Connected Callout Card */}
                  <div className="mt-3 sm:mt-0 sm:absolute sm:-bottom-5 sm:left-5 sm:right-5 bg-white border border-slate-200 rounded-xl p-3 sm:p-3.5 shadow-md flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#EFF4FF] text-[#1D56D8] flex items-center justify-center shrink-0">
                        <Smartphone className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#0E1A2B] truncate">
                          Counter POS + Online Store
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          One stock book • Orders straight to your shop
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#FFF1ED] text-[#C83718] text-[10px] font-bold">
                      Direct
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 3: THE BIG IDEA
           ============================================================ */}
        <section className="bg-[#F4F6FA] py-14 sm:py-20 border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1D56D8]">
                The Big Idea
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0E1A2B]">
                Your Local Shop Can Be Part of Online Shopping Too.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                People already know and trust their neighbourhood retailers. Many independent shops simply lack simple tools to track stock, take online orders and serve customers digitally. KiranaStock puts all of it inside one retailer account.
              </p>
            </div>

            {/* 4-Step Connected Journey */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {[
                { num: "1", title: "Physical Shop", desc: "Bill walk-in customers, track stock, batches and expiry dates." },
                { num: "2", title: "Online Store", desc: "Your own shop page with your prices, link and counter QR code." },
                { num: "3", title: "Customer Order", desc: "Nearby buyers browse and send orders directly to your phone." },
                { num: "4", title: "Local Delivery", desc: "Pack and deliver on your own terms, radius and charges." },
              ].map((step) => (
                <div
                  key={step.num}
                  className="bg-white rounded-xl border border-slate-200 p-5 space-y-2"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#0E1A2B] text-white text-xs font-extrabold flex items-center justify-center">
                    {step.num}
                  </div>
                  <h3 className="text-base font-bold text-[#0E1A2B]">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 4: TWO EXPERIENCES. ONE PLATFORM.
           ============================================================ */}
        <section className="py-14 sm:py-20 bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            {/* For Shopkeepers */}
            <div id="shopkeepers" className="scroll-mt-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-5">
                <span className="inline-block px-3 py-1 rounded-full bg-[#FFF1ED] text-[#C83718] text-xs font-bold">
                  For Shopkeepers
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0E1A2B]">
                  Run Your Shop and Online Business Together.
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Handle everyday counter work and online orders from the same Android phone — without switching between registers, spreadsheets and separate apps.
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-slate-700">
                  {[
                    "Mobile POS billing",
                    "Inventory & barcode scan",
                    "Batch and expiry tracking",
                    "Smart restocking alerts",
                    "Supplier order slips",
                    "Customer Khata ledger",
                    "Sales & period reports",
                    "Your own online storefront",
                    "Unified order management",
                    "Local delivery controls",
                    "Owner / Staff / Rider roles",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#E84A27] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={onStartFree}
                    className="mkt-btn-coral inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold min-h-[44px] cursor-pointer"
                  >
                    <span>Create Your Store</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="lg:col-span-6">
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-[#F4F6FA]">
                  <img
                    src="/marketing/merchant-packing.jpg"
                    alt="Indian woman shopkeeper packing an order into a brown paper bag at her neighbourhood general store"
                    width="1200"
                    height="900"
                    loading="lazy"
                    className="w-full h-auto object-cover aspect-[4/3]"
                  />
                </div>
              </div>
            </div>

            {/* For Customers */}
            <div id="customers" className="scroll-mt-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-6 order-2 lg:order-1">
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-[#F4F6FA]">
                  <img
                    src="/marketing/customer-qr.jpg"
                    alt="Customer scanning a neighbourhood shop QR code while collecting a grocery bag at the counter"
                    width="1200"
                    height="900"
                    loading="lazy"
                    className="w-full h-auto object-cover aspect-[4/3]"
                  />
                </div>
              </div>
              <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
                <span className="inline-block px-3 py-1 rounded-full bg-[#EFF4FF] text-[#1D56D8] text-xs font-bold">
                  For Customers
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0E1A2B]">
                  Shop From Stores Around You.
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Buy directly from participating neighbourhood retailers using the store&apos;s own link or counter QR code. Your order goes straight to that shopkeeper.
                </p>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  {[
                    "Open a participating store's link or scan their counter QR",
                    "Browse available products and prices set by that shop",
                    "Add items to your cart and place orders directly",
                    "Search by typing or speaking in local languages",
                    "Receive orders through the retailer's own delivery setup",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#1D56D8] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="p-3.5 rounded-xl bg-[#F4F6FA] border border-slate-200 text-xs text-slate-600">
                  <strong className="text-[#0E1A2B]">Availability note:</strong> A public city-wide store directory is not yet launched. Today, customers open a participating retailer&apos;s individual store link or scan their QR code directly.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 5: YOUR OWN ONLINE STORE
           ============================================================ */}
        <section id="online-store" className="scroll-mt-20 py-14 sm:py-20 bg-[#0E1A2B] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
                Your Own Online Store
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                Give Your Shop Its Own Online Store.
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Every retailer gets a dedicated online shopping page, shareable link and printable QR code. Share it on WhatsApp or display it at your counter. You sell directly to your customers.
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs sm:text-sm">
                {[
                  "Store name & identity",
                  "Product catalog & photos",
                  "Your own prices",
                  "Shareable link & QR code",
                  "Online stock availability",
                  "Delivery fees & timings",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2 text-slate-200">
                    <Check className="w-4 h-4 text-[#F59E0B] shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Clean Storefront Anatomy Preview (clearly marked as example layout) */}
            <div className="lg:col-span-6">
              <div className="bg-white text-[#0E1A2B] rounded-2xl border border-slate-700 overflow-hidden shadow-2xl max-w-md mx-auto">
                <div className="bg-[#F4F6FA] px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-mono truncate">yourstore.link/?shop=your-store-id</span>
                  <span className="shrink-0 font-bold text-[#1D56D8]">Example layout</span>
                </div>
                <div className="p-4 space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-extrabold text-base text-[#0E1A2B]">
                        Your Neighbourhood Store
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> 15–20 min</span>
                        <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> Your radius</span>
                      </div>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-[#EFF4FF] text-[#1D56D8] flex items-center justify-center shrink-0">
                      <QrCode className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="border border-slate-200 rounded-xl p-2.5 space-y-1.5">
                      <img
                        src="/products/amul-gold-front.jpg"
                        alt="Sample dairy pouch product preview inside an individual store catalog"
                        width="160"
                        height="160"
                        loading="lazy"
                        className="w-full h-24 object-contain rounded-lg bg-[#F4F6FA]"
                      />
                      <div className="text-xs font-bold leading-snug line-clamp-2">
                        Daily Milk Pouch (500ml)
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold">Your Price</span>
                        <span className="px-2 py-0.5 rounded bg-[#E84A27] text-white text-[10px] font-bold">
                          + Add
                        </span>
                      </div>
                    </div>
                    <div className="border border-slate-200 rounded-xl p-2.5 flex flex-col justify-between bg-[#F4F6FA]">
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wide text-[#1D56D8]">
                          Live Synced
                        </div>
                        <div className="text-xs font-bold text-[#0E1A2B]">
                          Your full catalog &amp; stock rules
                        </div>
                        <p className="text-[11px] text-slate-600 leading-snug">
                          Expired lots stay hidden. Out-of-stock items can be hidden or set to Notify Me.
                        </p>
                      </div>
                      <div className="text-[10px] font-semibold text-slate-500 pt-2">
                        Orders go straight to your phone
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 6: CONNECTED INVENTORY AND SALES
           ============================================================ */}
        <section id="connected-stock" className="scroll-mt-20 py-14 sm:py-20 bg-[#F4F6FA] border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#E84A27]">
                Connected Operations
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0E1A2B]">
                One Stock System for Your Counter and Online Orders.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                You do not need separate inventory for your physical counter and your online shop. Both connect to the same product and batch records inside your store.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {[
                { step: "1", title: "Counter sale", desc: "Customer buys an item at your shop counter." },
                { step: "2", title: "Stock updates", desc: "FEFO picks the earliest valid expiry lot and deducts qty." },
                { step: "3", title: "Online order", desc: "Another customer orders via your store link or QR." },
                { step: "4", title: "Order arrives", desc: "Order appears in your unified Deliveries queue." },
                { step: "5", title: "Synced ledger", desc: "Delivered orders sync to Sales, CRM and stock once." },
              ].map((s) => (
                <div key={s.step} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                  <span className="inline-flex w-6 h-6 rounded-full bg-[#EFF4FF] text-[#1D56D8] text-xs font-extrabold items-center justify-center">
                    {s.step}
                  </span>
                  <h3 className="text-sm font-bold text-[#0E1A2B]">{s.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 7: LOCAL DELIVERY
           ============================================================ */}
        <section id="local-delivery" className="scroll-mt-20 py-14 sm:py-20 bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-[#FFF1ED] text-[#E84A27] flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0E1A2B]">
                Your Customers Order. You Decide How to Deliver.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                We do not run a central delivery fleet or take over your customer relationships. You handle fulfilment your way, using your own staff and rules.
              </p>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                "Receive online and POS delivery orders in one queue",
                "Pack orders and handle partial out-of-stock items",
                "Cancel with a clear customer- or shop-side reason",
                "Track target delivery minutes and delays (SLA)",
                "Use Delivery Boy mode for safe rider access",
                "Mark payment collected (Prepaid, Cash, UPI or Khata)",
                "Set delivery charges, handling fee and minimum order",
                "Configure service distance with a map pin",
                "Pause online orders anytime with Vacation Mode",
                "Send WhatsApp updates & post-delivery support",
              ].map((point) => (
                <div key={point} className="p-3.5 rounded-xl bg-[#F4F6FA] border border-slate-200/80 flex items-start gap-2.5 text-sm text-slate-700">
                  <Check className="w-4 h-4 text-[#E84A27] shrink-0 mt-0.5" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 8: PRODUCT FEATURES (4 Understandable Groups)
           ============================================================ */}
        <section id="features" className="scroll-mt-20 py-14 sm:py-20 bg-[#F4F6FA] border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1D56D8]">
                Product Features
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0E1A2B]">
                Everything Needed to Run Everyday Retail.
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {FEATURE_GROUPS.map((group) => {
                const style = GROUP_STYLES[group.accent] || GROUP_STYLES.cobalt;
                const Icon = style.icon || TrendingUp;
                return (
                  <div
                    key={group.id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.badge}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          {group.label}
                        </span>
                        <h3 className="text-base sm:text-lg font-bold text-[#0E1A2B]">
                          {group.title}
                        </h3>
                      </div>
                    </div>
                    <ul className="space-y-2 text-sm text-slate-700">
                      {group.items.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <span className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${style.dot}`} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 9: YOUR SHOP, YOUR RULES
           ============================================================ */}
        <section className="py-14 sm:py-20 bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E84A27]">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Independent Control</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0E1A2B]">
                You Own Your Business. You Make the Decisions.
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Every neighbourhood shop runs differently. Configure the controls that fit your store.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {MERCHANT_CONTROLS.map((ctrl) => (
                <div
                  key={ctrl.title}
                  className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-1"
                >
                  <h3 className="text-sm font-bold text-[#0E1A2B]">{ctrl.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{ctrl.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 10: HOW IT WORKS
           ============================================================ */}
        <section id="how-it-works" className="scroll-mt-20 py-14 sm:py-20 bg-[#F4F6FA] border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1D56D8]">
                How It Works
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0E1A2B]">
                Get Your Shop Running Step by Step.
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ONBOARDING_STEPS.map((s) => (
                <div key={s.step} className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
                  <span className="text-xs font-extrabold tracking-wider text-[#E84A27]">
                    STEP {s.step}
                  </span>
                  <h3 className="text-base font-bold text-[#0E1A2B]">{s.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 11: OUR MISSION
           ============================================================ */}
        <section id="mission" className="scroll-mt-20 py-14 sm:py-20 bg-white border-b border-slate-200/80">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 text-left sm:text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E84A27]">
              Our Mission
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0E1A2B] leading-tight">
              Local Shops Have Always Been Part of India&apos;s Everyday Life. They Deserve a Place in Its Digital Future.
            </h2>
            <p className="text-sm sm:text-lg text-slate-600 leading-relaxed max-w-3xl mx-auto">
              We are not building another platform to replace neighbourhood stores. We are building practical technology that helps independent retailers run their shops better, reach customers online and keep growing on their own terms.
            </p>
          </div>
        </section>

        {/* ============================================================
            SECTION 12: TRUST AND SECURITY
           ============================================================ */}
        <section id="security" className="scroll-mt-20 py-14 sm:py-20 bg-[#F4F6FA] border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D56D8]">
                <ShieldCheck className="w-4 h-4" />
                <span>Trust &amp; Security</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0E1A2B]">
                Built to Keep Each Store&apos;s Data Separate.
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SECURITY_SAFEGUARDS.map((item) => (
                <div key={item.title} className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#1D56D8] shrink-0" />
                    <h3 className="text-sm font-bold text-[#0E1A2B]">{item.title}</h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 13: PRICING (Factual Free Launch Plan)
           ============================================================ */}
        <section id="pricing" className="scroll-mt-20 py-14 sm:py-20 bg-white border-b border-slate-200/80">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border-2 border-[#0E1A2B] bg-white p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-7 space-y-3">
                <span className="inline-block px-3 py-1 rounded-full bg-[#FFF1ED] text-[#C83718] text-xs font-bold">
                  Free Launch Plan
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0E1A2B]">
                  Start Free During Launch.
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Create your store and start managing counter billing, inventory, expiry tracking, customer Khata, your online storefront and local deliveries with no software subscription fee during our launch phase.
                </p>
                <p className="text-xs text-slate-500">
                  No central delivery fleet fee. Any future paid plans or optional add-ons will be communicated clearly in advance.
                </p>
              </div>
              <div className="md:col-span-5 space-y-3">
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                  {[
                    "Mobile POS & Khata",
                    "Inventory, batches & expiry",
                    "Online storefront & QR code",
                    "Unified Deliveries queue",
                    "3-role device mode",
                  ].map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#E84A27] shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={onStartFree}
                  className="mkt-btn-coral w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold min-h-[46px] cursor-pointer"
                >
                  <span>Create Your Free Store</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 14: FAQs (AEO-Ready Accordion)
           ============================================================ */}
        <section id="faqs" className="scroll-mt-20 py-14 sm:py-20 bg-[#F4F6FA] border-b border-slate-200/80">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1D56D8]">
                FAQs
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0E1A2B]">
                Common Questions
              </h2>
            </div>
            <div className="space-y-2.5">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="text-sm sm:text-[15px] font-bold text-[#0E1A2B]">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 15: FINAL CTA
           ============================================================ */}
        <section className="py-16 sm:py-24 bg-[#0E1A2B] text-white">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Your Shop Is Already Serving Customers. Now Give Them Another Way to Buy From You.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Manage daily shop work, take orders online and stay connected with your customers. Start with your shop. Grow at your own pace.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={onStartFree}
                className="mkt-btn-coral w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-[15px] font-bold min-h-[48px] cursor-pointer"
              >
                <span>Create Your Free Store</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onSignIn}
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-xl text-[15px] font-semibold border border-slate-600 text-white hover:bg-white/10 min-h-[48px] cursor-pointer transition-colors"
              >
                Sign In to Existing Store
              </button>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter
        onStartFree={onStartFree}
        onSignIn={onSignIn}
        onOpenLegal={(doc) => setLegalDoc(doc)}
      />

      <LegalModal
        isOpen={Boolean(legalDoc)}
        initialTab={legalDoc || "privacy"}
        onClose={() => setLegalDoc(null)}
      />
    </div>
  );
}
