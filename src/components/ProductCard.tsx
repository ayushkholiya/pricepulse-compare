"use client";

import { useState } from "react";
import { Check, Heart, Package, ShoppingBag, Star } from "lucide-react";
import {
  formatPrice,
  getBestOffer,
  getMaxSavingsPercent,
} from "@/lib/currency";
import type { Currency, Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  currency: Currency;
  isCompared: boolean;
  compareDisabled?: boolean;
  featured?: boolean;
  onViewPrices: (product: Product) => void;
  onToggleCompare: (product: Product) => void;
}

export function ProductCard({
  product,
  currency,
  isCompared,
  compareDisabled = false,
  featured = false,
  onViewPrices,
  onToggleCompare,
}: ProductCardProps) {
  const [imgError, setImgError] = useState(false);

  const sortedOffers = [...product.offers]
    .filter((o) => o.inStock)
    .sort((a, b) => a.priceUsd - b.priceUsd);
  const bestOffer = getBestOffer(product.offers);
  const highestPrice = Math.max(...product.offers.map((o) => o.priceUsd));
  const maxSavings = getMaxSavingsPercent(product);

  if (featured) {
    return (
      <article className="card-lift relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F4C42] via-[#115E59] to-[#0A2E28] p-4 text-white">
        {!imgError && product.imageUrl && (
          <img
            src={product.imageUrl}
            alt={product.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="photo-zoom absolute inset-0 h-full w-full object-cover opacity-45 mix-blend-luminosity"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#081F1B]/95 via-[#0F4C42]/45 to-transparent" />

        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            {sortedOffers.slice(0, 3).map((offer, idx) => (
              <span
                key={offer.storeId}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#111827] shadow-xs font-mono-num"
              >
                {idx === 0 && (
                  <Star
                    className="h-3 w-3 fill-amber-400 text-amber-400"
                    aria-hidden="true"
                  />
                )}
                <span>{offer.storeName}</span>
                <span>{formatPrice(offer.priceUsd, currency)}</span>
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onToggleCompare(product)}
            disabled={compareDisabled && !isCompared}
            aria-pressed={isCompared}
            aria-label={isCompared ? "Remove from compare" : "Add to compare"}
            className={`btn-press inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              isCompared
                ? "bg-[var(--amber-accent)] text-[#111827]"
                : "bg-white/90 text-[#111827] hover:bg-white"
            }`}
          >
            {isCompared ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Heart className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="relative z-10 mt-16">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
            {product.brand} · Top Price Spread
          </p>
          <h3 className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-white">
            {product.title}
          </h3>
          <button
            type="button"
            onClick={() => onViewPrices(product)}
            className="btn-press mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--amber-accent)] px-4 py-2 text-xs font-bold text-[#111827] hover:bg-[var(--amber-accent-hover)] font-mono-num"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Best: {bestOffer ? formatPrice(bestOffer.priceUsd, currency) : "Compare"} across{" "}
              {sortedOffers.length} stores
            </span>
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="card-lift flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--card-bg)] p-3.5">
      {/* Studio Image Box + Overlapping Deal Pill + Top-Right Compare */}
      <div className="relative">
        <button
          type="button"
          onClick={() => onViewPrices(product)}
          className="block w-full overflow-hidden rounded-xl bg-[var(--studio-bg)] aspect-[4/3]"
          aria-label={`View all store prices for ${product.title}`}
        >
          {!imgError && product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.title}
              loading="lazy"
              onError={() => setImgError(true)}
              className="photo-zoom h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[var(--text-secondary)]">
              <Package className="h-8 w-8 opacity-60" aria-hidden="true" />
              <span className="text-xs font-medium">{product.brand}</span>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={() => onToggleCompare(product)}
          disabled={compareDisabled && !isCompared}
          aria-pressed={isCompared}
          title={
            compareDisabled && !isCompared
              ? "Max 4 products in comparison"
              : isCompared
                ? "Remove from comparison"
                : "Add to comparison"
          }
          className={`btn-press absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
            isCompared
              ? "border-[var(--accent)] bg-[var(--accent)] text-white"
              : "border-[var(--border-subtle)] bg-[var(--card-bg)]/95 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:opacity-45"
          }`}
        >
          {isCompared ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Heart className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {maxSavings > 0 && (
          <span className="pointer-events-none absolute -bottom-2.5 left-3 whitespace-nowrap rounded-full bg-[var(--deal-yellow)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--deal-yellow-text)] tabular-nums">
            Save {maxSavings}% · {bestOffer?.storeName}
          </span>
        )}
      </div>

      {/* Amazon/Flipkart-inspired Rich Product Info + Editorial Price Row */}
      <div className="mt-4 flex flex-1 flex-col justify-between px-0.5">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
            <span className="font-semibold uppercase tracking-wide">
              {product.brand}
            </span>
            <span className="inline-flex items-center gap-1 font-medium tabular-nums">
              <Star
                className="h-3 w-3 fill-amber-400 text-amber-400"
                aria-hidden="true"
              />
              <span className="text-[var(--text-primary)] font-semibold">
                {product.rating.toFixed(1)}
              </span>
              <span>({product.reviewCount.toLocaleString("en-US")})</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => onViewPrices(product)}
            className="mt-1 text-left line-clamp-2 text-sm font-semibold leading-snug text-[var(--text-primary)] hover:text-[var(--accent-text)]"
          >
            {product.title}
          </button>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)]">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-[var(--text-primary)] font-mono-num">
                {bestOffer ? formatPrice(bestOffer.priceUsd, currency) : "N/A"}
              </span>
              {bestOffer && highestPrice > bestOffer.priceUsd && (
                <span className="text-xs text-[var(--text-secondary)] line-through font-mono-num">
                  {formatPrice(highestPrice, currency)}
                </span>
              )}
            </div>
            <span className="text-[11px] font-medium text-[var(--deal-text)] tabular-nums">
              {sortedOffers.length} stores
            </span>
          </div>

          <button
            type="button"
            onClick={() => onViewPrices(product)}
            className="btn-press mt-2.5 w-full rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Compare All Stores
          </button>
        </div>
      </div>
    </article>
  );
}
