"use client";

import { Check, Star } from "lucide-react";
import { formatPrice } from "@/lib/currency";
import type { Currency, StoreId } from "@/lib/types";

interface FilterSidebarProps {
  currency: Currency;
  minPriceUsd: number;
  maxPriceUsd: number;
  onMinPriceChange: (val: number) => void;
  onMaxPriceChange: (val: number) => void;
  minRating: number;
  onMinRatingChange: (val: number) => void;
  selectedStores: StoreId[];
  onToggleStore: (store: StoreId) => void;
  onResetStores: () => void;
  deliveryMode: "all" | "fast" | "free";
  onDeliveryModeChange: (mode: "all" | "fast" | "free") => void;
}

const PRICE_FLOOR = 0;
const PRICE_CEIL = 5000;

const STORE_ITEMS: Array<{ id: StoreId; label: string; short: string; color: string }> = [
  { id: "amazon", label: "Amazon", short: "a", color: "#F59E0B" },
  { id: "flipkart", label: "Flipkart", short: "F", color: "#2563EB" },
  { id: "walmart", label: "Walmart", short: "W", color: "#0284C7" },
  { id: "bestbuy", label: "Best Buy", short: "B", color: "#EAB308" },
  { id: "ebay", label: "eBay", short: "e", color: "#EC4899" },
];

export function FilterSidebar({
  currency,
  minPriceUsd,
  maxPriceUsd,
  onMinPriceChange,
  onMaxPriceChange,
  minRating,
  onMinRatingChange,
  selectedStores,
  onToggleStore,
  onResetStores,
  deliveryMode,
  onDeliveryModeChange,
}: FilterSidebarProps) {
  const minPct = ((minPriceUsd - PRICE_FLOOR) / (PRICE_CEIL - PRICE_FLOOR)) * 100;
  const maxPct = ((maxPriceUsd - PRICE_FLOOR) / (PRICE_CEIL - PRICE_FLOOR)) * 100;

  return (
    <aside className="w-full shrink-0 space-y-3.5">
      {/* Price Range Card with Mini Area Histogram & Dual Lower/Upper Slider */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--panel-bg)] p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Price Range
          </h2>
          <button
            type="button"
            onClick={() => {
              onMinPriceChange(PRICE_FLOOR);
              onMaxPriceChange(PRICE_CEIL);
            }}
            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)]"
          >
            Reset
          </button>
        </div>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Average best deal is {formatPrice(340, currency)}
        </p>

        {/* Mini Area Chart Histogram + Dual Range Slider */}
        <div className="mt-3">
          <svg
            viewBox="0 0 220 56"
            className="h-14 w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="priceHistGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.4" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            <path
              d="M0,54 L0,44 L18,36 L34,42 L52,20 L70,32 L88,8 L106,26 L124,14 L144,34 L166,18 L188,38 L205,45 L220,54 Z"
              fill="url(#priceHistGrad)"
            />
            <path
              d="M0,44 L18,36 L34,42 L52,20 L70,32 L88,8 L106,26 L124,14 L144,34 L166,18 L188,38 L205,45 L220,54"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div className="relative mt-2 h-6 flex items-center">
            <div className="h-1.5 w-full rounded-full bg-[var(--border-subtle)]" />
            <div
              className="absolute h-1.5 rounded-full bg-[var(--accent)]"
              style={{ left: `${minPct}%`, width: `${Math.max(0, maxPct - minPct)}%` }}
            />
            <input
              type="range"
              min={PRICE_FLOOR}
              max={PRICE_CEIL}
              step={25}
              value={minPriceUsd}
              onChange={(e) => {
                const next = Math.min(Number(e.target.value), maxPriceUsd - 50);
                onMinPriceChange(next);
              }}
              aria-label="Minimum price limit"
              className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[var(--accent)] [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:cursor-pointer"
            />
            <input
              type="range"
              min={PRICE_FLOOR}
              max={PRICE_CEIL}
              step={25}
              value={maxPriceUsd}
              onChange={(e) => {
                const next = Math.max(Number(e.target.value), minPriceUsd + 50);
                onMaxPriceChange(next);
              }}
              aria-label="Maximum price limit"
              className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[var(--accent)] [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:cursor-pointer"
            />
          </div>

          <div className="mt-2 flex items-center justify-between">
            <span className="rounded-full bg-[#0F172A] px-2.5 py-1 text-xs font-semibold text-white font-mono-num dark:bg-white dark:text-[#0F172A]">
              {formatPrice(minPriceUsd, currency)}
            </span>
            <span className="rounded-full bg-[#0F172A] px-2.5 py-1 text-xs font-semibold text-white font-mono-num dark:bg-white dark:text-[#0F172A]">
              {maxPriceUsd >= PRICE_CEIL
                ? `${formatPrice(PRICE_CEIL, currency)}+`
                : formatPrice(maxPriceUsd, currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Star Rating Card */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--panel-bg)] p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Star Rating
          </h2>
          {minRating > 0 && (
            <button
              type="button"
              onClick={() => onMinRatingChange(0)}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)]"
            >
              Reset
            </button>
          )}
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= (minRating || 4);
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => onMinRatingChange(star === minRating ? 0 : star)}
                  aria-label={`${star} stars and up`}
                  className="p-0.5 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-4 w-4 ${
                      filled
                        ? "fill-amber-400 text-amber-400"
                        : "fill-slate-200 text-slate-200 dark:fill-slate-700 dark:text-slate-700"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
          <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
            {minRating > 0 ? `${minRating}.0+ & up` : "4 Stars & up"}
          </span>
        </div>
      </div>

      {/* Stores Checklist Card */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--panel-bg)] p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Stores
          </h2>
          <button
            type="button"
            onClick={onResetStores}
            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)]"
          >
            Reset
          </button>
        </div>

        <ul className="mt-3 space-y-2.5">
          {STORE_ITEMS.map((store) => {
            const checked =
              selectedStores.length === 0 || selectedStores.includes(store.id);
            return (
              <li key={store.id}>
                <button
                  type="button"
                  onClick={() => onToggleStore(store.id)}
                  aria-pressed={checked}
                  className="flex w-full items-center justify-between text-left text-xs font-medium text-[var(--text-primary)] hover:opacity-85"
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="inline-flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-bold text-white"
                      style={{ backgroundColor: store.color }}
                    >
                      {store.short}
                    </span>
                    <span>{store.label}</span>
                  </span>
                  <span
                    className={`inline-flex h-4.5 w-4.5 items-center justify-center rounded-[5px] border transition-colors ${
                      checked
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                        : "border-[var(--border-subtle)] bg-[var(--card-bg)]"
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" aria-hidden="true" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Delivery Options Segmented Card */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--panel-bg)] p-4">
        <h2 className="text-sm font-bold text-[var(--text-primary)]">
          Delivery Options
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--card-bg)] p-1 border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() =>
              onDeliveryModeChange(deliveryMode === "free" ? "all" : "free")
            }
            aria-pressed={deliveryMode === "free"}
            className={`btn-press rounded-lg py-1.5 text-xs font-semibold transition-colors ${
              deliveryMode === "free" || deliveryMode === "all"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Free Shipping
          </button>
          <button
            type="button"
            onClick={() =>
              onDeliveryModeChange(deliveryMode === "fast" ? "all" : "fast")
            }
            aria-pressed={deliveryMode === "fast"}
            className={`btn-press rounded-lg py-1.5 text-xs font-semibold transition-colors ${
              deliveryMode === "fast"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            1–2 Day Fast
          </button>
        </div>
      </div>
    </aside>
  );
}
