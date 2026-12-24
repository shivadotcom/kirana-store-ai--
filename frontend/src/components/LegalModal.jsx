import React, { useState, useEffect } from "react";
import { X, ShieldCheck, FileText, RefreshCw, Scale } from "lucide-react";

const TABS = [
  { id: "privacy", label: "Privacy Policy", icon: ShieldCheck },
  { id: "terms", label: "Terms of Use", icon: FileText },
  { id: "refund", label: "Refund & Cancellation", icon: RefreshCw },
  { id: "grievance", label: "Grievance & DPDP (India)", icon: Scale },
];

export default function LegalModal({ isOpen, initialTab = "privacy", onClose }) {
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-[#0d1527] text-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black tracking-tight">
              KiranaStock AI — Legal &amp; Compliance (India)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Aligned with India&apos;s DPDP Act, 2023 &amp; Information Technology Act, 2000
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2 gap-1 overflow-x-auto shrink-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold rounded-t-xl whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? "bg-white text-emerald-800 border-t-2 border-emerald-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 text-xs sm:text-[13px] text-slate-700 leading-relaxed space-y-4">
          {activeTab === "privacy" && (
            <>
              <div className="text-[11px] font-semibold text-slate-400">
                Effective Date: December 2026 • Governed by Indian Law (DPDP Act, 2023)
              </div>
              <h3 className="text-base font-bold text-slate-900">1. Information We Collect</h3>
              <p>
                When you register a store on <strong>KiranaStock AI</strong>, we collect only the
                information required to operate your store account: your Store Name, Owner Name,
                Email Address or Mobile Number (via Firebase Authentication), and the inventory,
                sales, batch/expiry, and supplier records you choose to enter.
              </p>

              <h3 className="text-base font-bold text-slate-900">2. How We Use &amp; Isolate Your Data</h3>
              <p>
                Your business data is used strictly to calculate stock runout predictions, FEFO batch
                deductions, smart insights, and WhatsApp purchase order drafts. Each shopkeeper&apos;s
                data is stored in an isolated cloud path (<code>stores/&#123;uid&#125;/</code>)
                protected by Firebase Security Rules. <strong>We never sell, rent, or share your
                store pricing, sales, or supplier contacts with third parties or competitors.</strong>
              </p>

              <h3 className="text-base font-bold text-slate-900">3. Your Rights Under India&apos;s DPDP Act, 2023</h3>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Right to Access &amp; Correction:</strong> View and edit your store profile, products, and supplier records anytime inside the app.</li>
                <li><strong>Right to Erasure:</strong> You may clear all store data from <em>Settings → Clear All Data</em> or request complete account deletion via our Grievance Officer.</li>
                <li><strong>Consent Withdrawal:</strong> You may stop using the service and delete your data at any time.</li>
              </ul>
            </>
          )}

          {activeTab === "terms" && (
            <>
              <div className="text-[11px] font-semibold text-slate-400">
                Effective Date: December 2026 • Indian Contract Act, 1872 &amp; IT Act, 2000
              </div>
              <h3 className="text-base font-bold text-slate-900">1. Acceptance &amp; Eligibility</h3>
              <p>
                By creating a store account or using KiranaStock AI, you confirm that you are at
                least 18 years old and authorized to manage inventory and records for your retail
                business or kirana store in India.
              </p>

              <h3 className="text-base font-bold text-slate-900">2. Account Security</h3>
              <p>
                You are responsible for maintaining the confidentiality of your login credentials
                (Email/Password, Google Sign-In, or Phone OTP). All actions recorded under your
                authenticated session are attributed to your store account.
              </p>

              <h3 className="text-base font-bold text-slate-900">3. AI Restock &amp; FEFO Estimates</h3>
              <p>
                KiranaStock AI generates restock quantities, reorder dates, and expiry alerts using
                mathematical formulas based on the sales history, stock counts, and supplier lead
                times you enter. These recommendations are decision-support tools; the shopkeeper
                retains final responsibility for verifying physical stock, expiry dates, and supplier
                orders.
              </p>

              <h3 className="text-base font-bold text-slate-900">4. Governing Law &amp; Jurisdiction</h3>
              <p>
                These Terms of Use are governed by the laws of the <strong>Republic of India</strong>.
                Any disputes arising under these terms shall be subject to the exclusive jurisdiction
                of competent courts in India.
              </p>
            </>
          )}

          {activeTab === "refund" && (
            <>
              <div className="text-[11px] font-semibold text-slate-400">
                Consumer Protection (E-Commerce) Rules, 2020
              </div>
              <h3 className="text-base font-bold text-slate-900">1. KiranaStock Single Store Plan</h3>
              <p>
                KiranaStock is offered as one Single Store plan in Indian Rupees (₹), exclusive of
                GST where applicable:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Monthly:</strong> ₹999 per month</li>
                <li><strong>Quarterly:</strong> ₹2,397 per 3 months (₹799/month effective)</li>
                <li><strong>Annual:</strong> ₹7,193 per year (approx. ₹599/month effective)</li>
              </ul>

              <h3 className="text-base font-bold text-slate-900">2. 30-Day Money-Back Guarantee</h3>
              <p>
                First-time paid subscribers may request a refund within{" "}
                <strong>30 calendar days of their first subscription payment</strong> if
                KiranaStock does not meet their expectations.
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Eligibility:</strong> Applies to the first subscription payment on monthly, quarterly and annual billing cycles.</li>
                <li><strong>Renewal &amp; Cancellation:</strong> You can cancel before the next billing cycle to avoid future charges. Subsequent renewal payments are not covered under the first-time 30-day guarantee.</li>
                <li><strong>How to Request:</strong> Email <strong>support@kiranastock.in</strong> from your registered account email with your store name and payment reference.</li>
                <li><strong>Processing Time:</strong> Approved refunds are processed back to the original payment method. Standard bank or payment gateway settlement timelines apply.</li>
              </ul>
            </>
          )}

          {activeTab === "grievance" && (
            <>
              <div className="text-[11px] font-semibold text-slate-400">
                Published pursuant to IT (Intermediary Guidelines) Rules, 2021 &amp; DPDP Act, 2023
              </div>
              <h3 className="text-base font-bold text-slate-900">1. Grievance Redressal Officer</h3>
              <p>
                If you have any questions, privacy requests, account deletion requests, or
                complaints regarding KiranaStock AI, please contact our designated Grievance Officer:
              </p>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div><strong>Designation:</strong> Grievance Officer — KiranaStock AI</div>
                <div><strong>Support Email:</strong> support@kiranastock.in</div>
                <div><strong>Location:</strong> New Delhi, India</div>
                <div><strong>Response SLA:</strong> Acknowledgement within 48 hours; resolution within 15 days.</div>
              </div>

              <h3 className="text-base font-bold text-slate-900">2. Data Localization &amp; Cloud Security</h3>
              <p>
                Authentication and database traffic are encrypted in transit via HTTPS/TLS and
                stored securely on Google Cloud / Firebase infrastructure with per-user access
                enforcement.
              </p>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
