"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  ExternalLink,
  Globe,
  Package,
  Star,
  Truck,
  X,
} from "lucide-react";
import { STORE_META } from "@/lib/catalog";
import { formatPrice, getBestOffer } from "@/lib/currency";
import type { CompareUrlResult, Currency, Product } from "@/lib/types";

interface StoreDetailPanelProps {
  isOpen: boolean;
  product: Product | null;
  compareResult?: CompareUrlResult | null;
  currency: Currency;
  onClose: () => void;
}

function PanelThumb({ imageUrl, title }: { imageUrl: string; title: string }) {
  const [imgError, setImgError] = useState(false);

  if (imgError || !imageUrl) {
    return (
      <div className="flex h-full w-full items-center justify-center text-[var(--text-secondary)]">
        <Package className="h-6 w-6 opacity-60" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={title}
      onError={() => setImgError(true)}
      className="h-full w-full object-cover"
    />
  );
}

export function StoreDetailPanel({
  isOpen,
  product,
  compareResult,
  currency,
  onClose,
}: StoreDetailPanelProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const bestOffer = getBestOffer(product.offers);
  const sortedOffers = [...product.offers].sort((a, b) => {
    if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
    return a.priceUsd - b.priceUsd;
  });
  const specEntries = Object.entries(product.specs);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-panel-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-start gap-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]">
              <PanelThumb
                key={product.imageUrl}
                imageUrl={product.imageUrl}
                title={product.title}
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">
                  {product.brand}
                </span>
                <span>/</span>
                <span>{product.category}</span>
                {compareResult && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      compareResult.source === "live"
                        ? "bg-[var(--deal-bg)] text-[var(--deal-text)]"
                        : "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    }`}
                  >
                    {compareResult.source === "live" ? (
                      <>
                        <Globe className="h-3 w-3" aria-hidden="true" />
                        Live-fetched
                      </>
                    ) : (
                      <>
                        <Database className="h-3 w-3" aria-hidden="true" />
                        Catalog match
                      </>
                    )}
                  </span>
                )}
              </div>

              <h2
                id="store-panel-title"
                className="mt-1 text-base font-bold leading-snug text-[var(--text-primary)] sm:text-lg"
              >
                {product.title}
              </h2>

              <div className="mt-1 flex items-center gap-1.5 text-xs">
                <Star
                  className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                  aria-hidden="true"
                />
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {product.rating.toFixed(1)}
                </span>
                <span className="font-mono-num text-[var(--text-secondary)]">
                  ({product.reviewCount.toLocaleString("en-US")} reviews)
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close store comparison panel"
            className="btn-press shrink-0 rounded-full border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {compareResult?.message && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-xs text-[var(--text-secondary)]">
              {compareResult.message}
            </div>
          )}

          {/* Store Offers */}
          <section aria-labelledby="offers-heading">
            <div className="mb-3 flex items-center justify-between">
              <h3
                id="offers-heading"
                className="text-sm font-semibold text-[var(--text-primary)]"
              >
                Store Prices ({sortedOffers.length})
              </h3>
              <span className="font-mono-num text-[11px] text-[var(--text-secondary)]">
                Sorted by lowest price
              </span>
            </div>

            <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
              {sortedOffers.map((offer) => {
                const isBest =
                  bestOffer?.storeId === offer.storeId &&
                  bestOffer?.priceUsd === offer.priceUsd &&
                  offer.inStock;
                const meta = STORE_META[offer.storeId];

                return (
                  <div
                    key={`${offer.storeId}-${offer.url}`}
                    className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
                      isBest
                        ? "bg-[var(--deal-bg)]/50"
                        : "bg-[var(--bg-surface)]"
                    }`}
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold"
                          style={
                            meta
                              ? {
                                  backgroundColor: meta.badgeBg,
                                  color: meta.badgeText,
                                }
                              : undefined
                          }
                        >
                          {offer.storeName}
                        </span>

                        {isBest && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--deal-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--deal-text)]">
                            <CheckCircle2
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            Best Deal
                          </span>
                        )}

                        {offer.isLiveFetched && (
                          <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-text)]">
                            Live
                          </span>
                        )}

                        {!offer.inStock && (
                          <span className="rounded-full bg-[var(--warn-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--warn-text)]">
                            Out of stock
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                          {offer.shippingLabel} ({offer.deliveryDays})
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono-num">
                          <Star
                            className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                            aria-hidden="true"
                          />
                          {offer.sellerRating.toFixed(1)} seller
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <div className="font-mono-num text-lg font-bold text-[var(--text-primary)]">
                          {formatPrice(offer.priceUsd, currency)}
                        </div>
                        {offer.originalPriceUsd &&
                          offer.originalPriceUsd > offer.priceUsd && (
                            <div className="font-mono-num text-xs text-[var(--text-secondary)] line-through">
                              {formatPrice(offer.originalPriceUsd, currency)}
                            </div>
                          )}
                      </div>

                      <a
                        href={offer.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`btn-press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                          isBest
                            ? "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] dark:text-slate-950"
                            : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)]"
                        }`}
                      >
                        Visit Store
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Highlights */}
          {product.highlights.length > 0 && (
            <section aria-labelledby="highlights-heading">
              <h3
                id="highlights-heading"
                className="mb-2.5 text-sm font-semibold text-[var(--text-primary)]"
              >
                Key Highlights
              </h3>
              <ul className="space-y-1.5 text-sm text-[var(--text-secondary)]">
                {product.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Specifications */}
          {specEntries.length > 0 && (
            <section aria-labelledby="specs-heading">
              <h3
                id="specs-heading"
                className="mb-3 text-sm font-semibold text-[var(--text-primary)]"
              >
                Technical Specifications
              </h3>
              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
                <table className="w-full text-left text-sm">
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {specEntries.map(([key, value], idx) => (
                      <tr
                        key={key}
                        className={
                          idx % 2 === 0
                            ? "bg-[var(--bg-surface-muted)]/50"
                            : "bg-[var(--bg-surface)]"
                        }
                      >
                        <th
                          scope="row"
                          className="w-2/5 px-4 py-2.5 font-medium text-[var(--text-secondary)]"
                        >
                          {key}
                        </th>
                        <td className="px-4 py-2.5 font-mono-num text-xs text-[var(--text-primary)]">
                          {value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
