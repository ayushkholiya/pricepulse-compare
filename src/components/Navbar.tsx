"use client";

import { useEffect, useState } from "react";
import {
  GitCompareArrows,
  Link2,
  Loader2,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Truck,
  X,
} from "lucide-react";
import type { Currency } from "@/lib/types";

interface NavbarProps {
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onCompareUrl: (input: string) => void;
  urlLoading: boolean;
  compareCount: number;
  onOpenCompare: () => void;
}

export function Navbar({
  currency,
  onCurrencyChange,
  searchQuery,
  onSearchChange,
  onCompareUrl,
  urlLoading,
  compareCount,
  onOpenCompare,
}: NavbarProps) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("pricepulse-theme");
    const prefersDark =
      saved === "dark" ||
      (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDark(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("pricepulse-theme", next ? "dark" : "light");
  };

  const isUrl = /^https?:\/\//i.test(searchQuery.trim());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length >= 2) {
      onCompareUrl(searchQuery.trim());
    }
  };

  return (
    <div className="shrink-0">
      {/* Top Amazon/Uniwears-style Utility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--topbar-bg)] px-5 py-1.5 text-[11px] font-medium text-white/90 sm:px-7">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            Live comparison across Amazon, Flipkart, Walmart, Best Buy &amp; eBay
          </span>
          <span className="hidden items-center gap-1.5 text-white/75 md:inline-flex">
            <Truck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            Direct store links with zero markup
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div
            role="group"
            aria-label="Currency selector"
            className="inline-flex items-center rounded-full bg-white/10 p-0.5"
          >
            {(["USD", "INR"] as const).map((curr) => {
              const active = currency === curr;
              return (
                <button
                  key={curr}
                  type="button"
                  onClick={() => onCurrencyChange(curr)}
                  aria-pressed={active}
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                    active
                      ? "bg-white text-[#0F2F2A]"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  {curr === "USD" ? "$ USD" : "₹ INR"}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/90 hover:bg-white/20"
          >
            {dark ? (
              <>
                <Sun className="h-3 w-3 text-amber-400" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3 w-3 text-white/80" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Commerce Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--shell-bg)] px-5 py-3 sm:px-7">
        <a
          href="#"
          className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-[var(--text-primary)]"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-sm font-black text-white">
            P
          </span>
          <span>
            Price<span className="text-[var(--accent-text)]">Pulse</span>
          </span>
        </a>

        {/* Wide Amazon/Flipkart-inspired Search + URL Lookup Bar */}
        <form
          onSubmit={handleSubmit}
          className="relative flex w-full max-w-2xl flex-1 items-center"
        >
          <Search
            className="pointer-events-none absolute left-4 h-4 w-4 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search products, brands, or paste any Amazon / Flipkart / Walmart URL..."
            aria-label="Search products or paste any store URL"
            className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--studio-bg)] py-2.5 pl-11 pr-28 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:bg-[var(--card-bg)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-24 rounded-full p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="submit"
            disabled={urlLoading || searchQuery.trim().length < 2}
            className="btn-press absolute right-1.5 inline-flex items-center gap-1.5 rounded-full bg-[var(--amber-accent)] px-3.5 py-1.5 text-xs font-bold text-[#111827] hover:bg-[var(--amber-accent-hover)] disabled:opacity-45"
          >
            {urlLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isUrl ? "Fetch URL" : "Compare"}</span>
          </button>
        </form>

        {/* Right: Compare Basket Pill */}
        <button
          type="button"
          onClick={onOpenCompare}
          className="btn-press inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
        >
          <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
          <span>Compare List</span>
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1.5 text-[11px] font-bold text-white tabular-nums">
            {compareCount}
          </span>
        </button>
      </header>
    </div>
  );
}
