import React, { useState } from "react";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import {
  BILLING_CYCLES,
  DEFAULT_BILLING_CYCLE,
  GST_NOTE,
  REFUND_GUARANTEE_DAYS,
  formatInrExact,
  getPlanQuote,
} from "../../data/pricingConfig";

export default function PricingSection({
  planId = "single_store",
  onSelectPlan,
  onOpenRefundPolicy,
}) {
  const [billingCycle, setBillingCycle] = useState(DEFAULT_BILLING_CYCLE);
  const quote = getPlanQuote(planId, billingCycle);
  const { plan, cycle } = quote;

  const handleGetStarted = () => {
    onSelectPlan?.({
      planId: plan.id,
      planName: plan.name,
      billingCycle: cycle.id,
      months: cycle.months,
      payableAmountInr: quote.payable,
      effectiveMonthlyInr: quote.effectiveMonthly,
      savingsInr: quote.savings,
    });
  };

  return (
    <section
      id="pricing"
      className="scroll-mt-20 py-14 sm:py-20 bg-[#F4F6FA] border-b border-slate-200/80"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#1D56D8]">
            Simple Pricing
          </p>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0E1A2B]">
            One Plan. Everything Your Shop Needs.
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Manage your daily billing, keep track of stock, handle customer accounts and start selling online. All from one place.
          </p>
        </div>

        {/* Single Store Pricing Card */}
        <div className="bg-white rounded-2xl border-2 border-[#0E1A2B] shadow-sm overflow-hidden">
          {/* Card Header + Billing Selector */}
          <div className="p-5 sm:p-8 border-b border-slate-200 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#0E1A2B]">
                  {plan.name}
                </h3>
                <p className="text-sm text-slate-600">{plan.tagline}</p>
              </div>
              <div className="inline-flex items-center self-start px-3 py-1 rounded-full bg-[#EFF4FF] text-[#1D56D8] text-xs font-bold whitespace-nowrap">
                {REFUND_GUARANTEE_DAYS}-Day Money-Back Guarantee
              </div>
            </div>

            {/* Interactive Billing Selector (Monthly / Quarterly / Annual) */}
            <div
              role="radiogroup"
              aria-label="Choose billing period"
              className="grid grid-cols-3 gap-1.5 sm:gap-2 p-1.5 rounded-xl bg-[#F4F6FA] border border-slate-200"
            >
              {BILLING_CYCLES.map((opt) => {
                const isSelected = opt.id === billingCycle;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setBillingCycle(opt.id)}
                    className={`relative rounded-lg px-2 py-2.5 sm:px-3 sm:py-3 text-center transition-colors cursor-pointer min-h-[54px] flex flex-col items-center justify-center gap-0.5 ${
                      isSelected
                        ? "bg-[#0E1A2B] text-white shadow-xs"
                        : "text-slate-700 hover:bg-white"
                    }`}
                  >
                    <span className="text-xs sm:text-sm font-bold leading-tight">
                      {opt.label}
                    </span>
                    {opt.badge ? (
                      <span
                        className={`text-[10px] font-bold leading-tight ${
                          isSelected ? "text-[#FBBF24]" : "text-[#C83718]"
                        }`}
                      >
                        {opt.badge}
                      </span>
                    ) : (
                      <span
                        className={`text-[10px] font-medium leading-tight ${
                          isSelected ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        Flexible
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Dynamic Price Display */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pt-1">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0E1A2B] font-tabular">
                    {formatInrExact(quote.payable)}
                  </span>
                  <span className="text-sm sm:text-base font-semibold text-slate-500">
                    {cycle.shortLabel}
                  </span>
                  {quote.savings > 0 && (
                    <span className="text-sm text-slate-400 line-through font-tabular">
                      {formatInrExact(quote.regularTotal)}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                  {cycle.months > 1 ? (
                    <span className="font-semibold text-[#0E1A2B]">
                      {quote.approxMonthly ? "Approx. " : ""}
                      {formatInrExact(quote.effectiveMonthly)}/month effective
                    </span>
                  ) : (
                    <span className="font-semibold text-slate-700">
                      Standard monthly rate
                    </span>
                  )}
                  <span className="text-slate-300">•</span>
                  <span
                    className={`font-bold ${
                      quote.savings > 0 ? "text-[#C83718]" : "text-slate-600"
                    }`}
                  >
                    {quote.savingsLabel}
                  </span>
                </div>

                <p className="text-xs text-slate-500">
                  {cycle.periodDesc} • {GST_NOTE}
                </p>
              </div>

              {/* Primary CTA */}
              <div className="w-full md:w-auto md:min-w-[230px] shrink-0 space-y-1.5">
                <button
                  type="button"
                  onClick={handleGetStarted}
                  className="mkt-btn-coral w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-[15px] font-bold min-h-[48px] cursor-pointer"
                >
                  <span>Get Started — {cycle.label}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <p className="text-[11px] text-center text-slate-500">
                  {formatInrExact(quote.payable)} {cycle.shortLabel} excl. GST
                </p>
              </div>
            </div>
          </div>

          {/* Complete Included Features List */}
          <div className="p-5 sm:p-8 bg-white">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-5">
              Everything included in {plan.name}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {plan.featureGroups.map((group) => (
                <div key={group.title} className="space-y-2.5">
                  <h4 className="text-sm font-bold text-[#0E1A2B]">
                    {group.title}
                  </h4>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {group.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#E84A27] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500">
              Built as practical kirana store management software, grocery POS software, inventory management for shops, and an online store for independent retailers in India.
            </p>
          </div>
        </div>

        {/* Separate 30-Day Money-Back Guarantee Section */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col sm:flex-row items-start gap-4 sm:gap-5">
          <div className="w-11 h-11 rounded-xl bg-[#EFF4FF] text-[#1D56D8] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-3 text-sm text-slate-600 leading-relaxed min-w-0">
            <h3 className="text-lg sm:text-xl font-extrabold text-[#0E1A2B] leading-snug">
              Use KiranaStock in Your Shop. If It Doesn&apos;t Work for You, Get Your Money Back.
            </h3>
            <p>
              A product demo can show you how KiranaStock works. But the real test is how it works in your shop.
            </p>
            <p>
              Use it to manage your daily billing, keep track of stock, handle customer accounts and manage online orders.
            </p>
            <p>
              If KiranaStock doesn&apos;t meet your expectations, you can request a refund within 30 days of your first subscription payment.
            </p>
            <p className="font-semibold text-[#0E1A2B]">
              Try it in your business. See the difference for yourself. Your satisfaction matters. That&apos;s why you get 30 days to decide.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onOpenRefundPolicy?.()}
                className="text-sm font-bold text-[#1D56D8] hover:underline cursor-pointer"
              >
                Read the full refund policy →
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
