"use client";

import { useEffect, useState } from "react";
import {
  ChevronUp,
  Columns3,
  Package,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { formatPrice, getBestOffer } from "@/lib/currency";
import type { Currency, Product } from "@/lib/types";

interface SideBySideCompareProps {
  products: Product[];
  currency: Currency;
  onRemove: (productId: string) => void;
  onClear: () => void;
  onViewPrices: (product: Product) => void;
}

function CompareThumb({ product }: { product: Product }) {
  const [imgError, setImgError] = useState(false);

  if (imgError || !product.imageUrl) {
    return (
      <div className="flex h-full w-full items-center justify-center text-[var(--text-secondary)]">
        <Package className="h-4 w-4 opacity-60" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={product.imageUrl}
      alt={product.title}
      onError={() => setImgError(true)}
      className="h-full w-full object-cover"
    />
  );
}

export function SideBySideCompare({
  products,
  currency,
  onRemove,
  onClear,
  onViewPrices,
}: SideBySideCompareProps) {
  const [expanded, setExpanded] = useState(false);
  const canCompare = products.length >= 2;
  const isExpanded = expanded && canCompare;

  useEffect(() => {
    if (!isExpanded) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isExpanded]);

  if (products.length === 0) return null;

  const allSpecKeys: string[] = [];
  const seenSpecs = new Set<string>();
  for (const p of products) {
    for (const key of Object.keys(p.specs)) {
      if (!seenSpecs.has(key)) {
        seenSpecs.add(key);
        allSpecKeys.push(key);
      }
    }
  }

  const bestPrices = products.map(
    (p) => getBestOffer(p.offers)?.priceUsd ?? Infinity
  );
  const globalLowestPrice = Math.min(...bestPrices);

  return (
    <>
      {/* Sticky Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <span className="shrink-0 font-mono-num text-xs font-semibold text-[var(--text-secondary)]">
              Compare ({products.length}/4)
            </span>

            {products.map((product) => (
              <div
                key={product.id}
                className="flex shrink-0 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] py-1 pl-1.5 pr-2.5"
              >
                <div className="h-5 w-5 overflow-hidden rounded-full bg-[var(--bg-surface)]">
                  <CompareThumb product={product} />
                </div>
                <span className="max-w-[130px] truncate text-xs font-medium text-[var(--text-primary)]">
                  {product.title}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(product.id)}
                  aria-label={`Remove ${product.title} from comparison`}
                  className="rounded-full p-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClear}
              className="btn-press inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>

            <button
              type="button"
              disabled={!canCompare}
              onClick={() => setExpanded(true)}
              className="btn-press inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-950"
            >
              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
              {canCompare
                ? `Compare ${products.length} Products`
                : "Select 1 more to compare"}
              {canCompare && (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Side-by-Side Comparison Modal */}
      {isExpanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-modal-title"
          onClick={() => setExpanded(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="compare-modal-title"
                  className="text-lg font-bold text-[var(--text-primary)]"
                >
                  Side-by-Side Matrix
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Comparing {products.length} products across lowest price,
                  ratings, and specifications
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close comparison table"
                className="btn-press rounded-full border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50">
                    <th className="w-44 px-5 py-4 align-top font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Product
                    </th>
                    {products.map((product) => (
                      <th
                        key={product.id}
                        className="px-4 py-4 align-top font-normal"
                      >
                        <div className="flex flex-col gap-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="h-16 w-16 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                              <CompareThumb product={product} />
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemove(product.id)}
                              aria-label={`Remove ${product.title}`}
                              className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                          <div>
                            <div className="text-xs font-medium text-[var(--text-secondary)]">
                              {product.brand}
                            </div>
                            <div className="mt-0.5 line-clamp-2 text-sm font-semibold text-[var(--text-primary)]">
                              {product.title}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setExpanded(false);
                              onViewPrices(product);
                            }}
                            className="btn-press w-fit rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)]"
                          >
                            View Store Prices
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {/* Lowest Price */}
                  <tr>
                    <th
                      scope="row"
                      className="px-5 py-3.5 font-medium text-[var(--text-secondary)]"
                    >
                      Lowest Price
                    </th>
                    {products.map((product) => {
                      const best = getBestOffer(product.offers);
                      const isLowest =
                        best && best.priceUsd === globalLowestPrice;
                      return (
                        <td key={product.id} className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                              {best
                                ? formatPrice(best.priceUsd, currency)
                                : "N/A"}
                            </span>
                            {isLowest && (
                              <span className="rounded-full bg-[var(--deal-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--deal-text)]">
                                Lowest
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Best Store */}
                  <tr className="bg-[var(--bg-surface-muted)]/35">
                    <th
                      scope="row"
                      className="px-5 py-3.5 font-medium text-[var(--text-secondary)]"
                    >
                      Best Store
                    </th>
                    {products.map((product) => {
                      const best = getBestOffer(product.offers);
                      return (
                        <td
                          key={product.id}
                          className="px-4 py-3.5 font-medium text-[var(--text-primary)]"
                        >
                          {best ? best.storeName : "—"}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Rating */}
                  <tr>
                    <th
                      scope="row"
                      className="px-5 py-3.5 font-medium text-[var(--text-secondary)]"
                    >
                      Rating
                    </th>
                    {products.map((product) => (
                      <td key={product.id} className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <Star
                            className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                            aria-hidden="true"
                          />
                          <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                            {product.rating.toFixed(1)}
                          </span>
                          <span className="font-mono-num text-xs text-[var(--text-secondary)]">
                            ({product.reviewCount.toLocaleString("en-US")})
                          </span>
                        </div>
                      </td>
                    ))}
                  </tr>

                  {/* Highlights */}
                  <tr className="bg-[var(--bg-surface-muted)]/35">
                    <th
                      scope="row"
                      className="px-5 py-3.5 align-top font-medium text-[var(--text-secondary)]"
                    >
                      Highlights
                    </th>
                    {products.map((product) => (
                      <td
                        key={product.id}
                        className="px-4 py-3.5 align-top text-xs text-[var(--text-secondary)]"
                      >
                        <ul className="space-y-1.5">
                          {product.highlights.map((h) => (
                            <li key={h} className="flex items-start gap-1.5">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>

                  {/* Unified Specifications */}
                  {allSpecKeys.map((specKey, idx) => (
                    <tr
                      key={specKey}
                      className={
                        idx % 2 === 1 ? "bg-[var(--bg-surface-muted)]/35" : ""
                      }
                    >
                      <th
                        scope="row"
                        className="px-5 py-3 font-medium text-[var(--text-secondary)]"
                      >
                        {specKey}
                      </th>
                      {products.map((product) => (
                        <td
                          key={product.id}
                          className="px-4 py-3 font-mono-num text-xs text-[var(--text-primary)]"
                        >
                          {product.specs[specKey] ?? "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
