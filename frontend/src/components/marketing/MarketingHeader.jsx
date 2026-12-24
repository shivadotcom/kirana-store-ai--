import React, { useState } from "react";
import { Store, Menu, X } from "lucide-react";
import { NAV_LINKS } from "./marketingContent";

export default function MarketingHeader({ onSignIn, onStartFree }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand Identity */}
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#0E1A2B] text-white flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
            <div className="leading-none">
              <span className="font-extrabold text-[17px] tracking-tight text-[#0E1A2B] block">
                KiranaStock
              </span>
              <span className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase hidden sm:block">
                Local Commerce
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-5">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-[13px] font-semibold text-slate-600 hover:text-[#0E1A2B] transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSignIn}
              className="hidden sm:inline-flex items-center justify-center px-3.5 py-2 text-[13px] font-semibold text-[#0E1A2B] hover:text-[#1D56D8] transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onStartFree}
              className="mkt-btn-coral inline-flex items-center justify-center px-3.5 sm:px-4 py-2 rounded-lg text-[13px] font-bold min-h-[40px] cursor-pointer whitespace-nowrap"
            >
              <span className="sm:hidden">Create Store</span>
              <span className="hidden sm:inline">Create Your Free Store</span>
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-[#0E1A2B] hover:bg-slate-50 cursor-pointer"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {menuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="block py-2.5 px-2 text-sm font-semibold text-[#0E1A2B] hover:bg-slate-50 rounded-lg"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-2 mt-2 border-t border-slate-100 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onSignIn();
              }}
              className="w-full min-h-[44px] rounded-lg border border-slate-300 text-sm font-semibold text-[#0E1A2B] cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onStartFree();
              }}
              className="mkt-btn-coral w-full min-h-[44px] rounded-lg text-sm font-bold cursor-pointer"
            >
              Create Your Free Store
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
