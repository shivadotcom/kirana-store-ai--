import React from "react";
import { Store } from "lucide-react";

export default function MarketingFooter({ onStartFree, onSignIn, onOpenLegal }) {
  return (
    <footer className="bg-[#0E1A2B] text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-8 text-sm">
          {/* Brand Column */}
          <div className="col-span-2 sm:col-span-3 lg:col-span-2 space-y-3">
            <a href="#top" className="inline-flex items-center gap-2.5 text-white">
              <div className="w-9 h-9 rounded-xl bg-[#E84A27] text-white flex items-center justify-center">
                <Store className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-lg tracking-tight">KiranaStock</span>
            </a>
            <p className="text-xs leading-relaxed text-slate-400 max-w-xs">
              Modern commerce technology for India&apos;s independent retailers and their customers. Manage your shop, run your own online store, and serve nearby families from one platform.
            </p>
          </div>

          {/* Product */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Product</h3>
            <ul className="space-y-2 text-xs">
              <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
              <li><a href="#connected-stock" className="hover:text-white transition-colors">Connected Inventory</a></li>
              <li><a href="#online-store" className="hover:text-white transition-colors">Online Storefront</a></li>
              <li><a href="#pricing" className="hover:text-white transition-colors">Pricing</a></li>
            </ul>
          </div>

          {/* For Shopkeepers */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">For Shopkeepers</h3>
            <ul className="space-y-2 text-xs">
              <li>
                <button type="button" onClick={onStartFree} className="hover:text-white transition-colors cursor-pointer">
                  Create Free Store
                </button>
              </li>
              <li>
                <button type="button" onClick={onSignIn} className="hover:text-white transition-colors cursor-pointer">
                  Sign In
                </button>
              </li>
              <li><a href="#local-delivery" className="hover:text-white transition-colors">Local Delivery</a></li>
              <li><a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a></li>
            </ul>
          </div>

          {/* For Customers */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">For Customers</h3>
            <ul className="space-y-2 text-xs">
              <li><a href="#customers" className="hover:text-white transition-colors">How Ordering Works</a></li>
              <li><a href="#online-store" className="hover:text-white transition-colors">Store Links &amp; QR</a></li>
              <li><a href="#faqs" className="hover:text-white transition-colors">FAQs</a></li>
            </ul>
          </div>

          {/* Company & Legal */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Company &amp; Legal</h3>
            <ul className="space-y-2 text-xs">
              <li><a href="#mission" className="hover:text-white transition-colors">Our Mission</a></li>
              <li><a href="#security" className="hover:text-white transition-colors">Security</a></li>
              <li>
                <button type="button" onClick={() => onOpenLegal?.("privacy")} className="hover:text-white transition-colors cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onOpenLegal?.("terms")} className="hover:text-white transition-colors cursor-pointer">
                  Terms of Use
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} KiranaStock. Built for independent retailers across India.</p>
          <p>Single Store Plan • 30-day money-back guarantee • Merchant-controlled stores</p>
        </div>
      </div>
    </footer>
  );
}
