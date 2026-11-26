"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  PackageSearch,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { FilterSidebar } from "@/components/FilterSidebar";
import { Navbar } from "@/components/Navbar";
import { ProductCard } from "@/components/ProductCard";
import { SideBySideCompare } from "@/components/SideBySideCompare";
import { StoreDetailPanel } from "@/components/StoreDetailPanel";
import type {
  Category,
  CompareUrlResult,
  Currency,
  Product,
  StoreId,
} from "@/lib/types";

type CategoryTab = Category | "All Categories" | "Best Deals";

const CATEGORY_TABS: CategoryTab[] = [
  "All Categories",
  "Best Deals",
  "Electronics",
  "Home Appliances",
  "Fashion",
  "Books",
];

const PAGE_SIZE = 6;

export default function HomePage() {
  const [currency, setCurrency] = useState<Currency>("USD");
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const catalogRef = useRef<HTMLElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<CategoryTab>("All Categories");
  const [minPriceUsd, setMinPriceUsd] = useState(0);
  const [maxPriceUsd, setMaxPriceUsd] = useState(5000);
  const [minRating, setMinRating] = useState(0);
  const [selectedStores, setSelectedStores] = useState<StoreId[]>([]);
  const [deliveryMode, setDeliveryMode] = useState<"all" | "fast" | "free">("all");

  const [urlLoading, setUrlLoading] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [compareUrlResult, setCompareUrlResult] =
    useState<CompareUrlResult | null>(null);
  const [compareList, setCompareList] = useState<Product[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const fetchProducts = useCallback(
    async (targetPage: number, append: boolean, signal?: AbortSignal) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const params = new URLSearchParams();
        if (searchQuery.trim() && !/^https?:\/\//i.test(searchQuery.trim())) {
          params.set("q", searchQuery.trim());
        }
        if (activeTab !== "All Categories" && activeTab !== "Best Deals") {
          params.set("category", activeTab);
        }
        if (minPriceUsd > 0) params.set("minPrice", String(minPriceUsd));
        if (maxPriceUsd < 5000) params.set("maxPrice", String(maxPriceUsd));
        if (minRating > 0) params.set("minRating", String(minRating));
        if (selectedStores.length > 0) {
          params.set("stores", selectedStores.join(","));
        }
        if (deliveryMode !== "all") {
          params.set("delivery", deliveryMode);
        }
        params.set("sort", "best-deal");
        params.set("page", String(targetPage));
        params.set("limit", String(PAGE_SIZE));

        const res = await fetch(`/api/products?${params.toString()}`, {
          signal,
        });
        if (!res.ok) throw new Error("Failed to load products.");
        const data = (await res.json()) as {
          products: Product[];
          total: number;
          hasMore: boolean;
          page: number;
        };
        setProducts((prev) =>
          append
            ? [
                ...prev,
                ...data.products.filter(
                  (next) => !prev.some((existing) => existing.id === next.id)
                ),
              ]
            : data.products
        );
        setPage(data.page);
        setTotalCount(data.total);
        setHasMore(data.hasMore);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError("Unable to load catalog right now.");
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [
      searchQuery,
      activeTab,
      minPriceUsd,
      maxPriceUsd,
      minRating,
      selectedStores,
      deliveryMode,
    ]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => fetchProducts(1, false, controller.signal), 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchProducts]);

  // Auto-load next batch when scrolling to the bottom of the catalog pane
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !hasMore || loading || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loadingMore) {
          fetchProducts(page + 1, true);
        }
      },
      {
        root: catalogRef.current,
        rootMargin: "160px",
        threshold: 0.1,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, page, fetchProducts]);

  const filteredProducts = products;

  const handleResetAll = () => {
    setSearchQuery("");
    setActiveTab("All Categories");
    setMinPriceUsd(0);
    setMaxPriceUsd(5000);
    setMinRating(0);
    setSelectedStores([]);
    setDeliveryMode("all");
  };

  const handleCompareUrl = async (input: string) => {
    setUrlLoading(true);
    setUrlError(null);
    try {
      const res = await fetch("/api/compare-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input }),
      });
      const data = (await res.json()) as CompareUrlResult & { error?: string };
      if (!res.ok) {
        setUrlError(data.error ?? "Could not compare that URL or product.");
        return;
      }
      setCompareUrlResult(data);
      setActiveProduct(data.product);
    } catch {
      setUrlError("Network error while looking up product.");
    } finally {
      setUrlLoading(false);
    }
  };

  const handleToggleStore = (store: StoreId) => {
    setSelectedStores((prev) =>
      prev.includes(store) ? prev.filter((s) => s !== store) : [...prev, store]
    );
  };

  const handleToggleCompare = (product: Product) => {
    setCompareList((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) return prev.filter((p) => p.id !== product.id);
      if (prev.length >= 4) return prev;
      return [...prev, product];
    });
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--shell-bg)] lg:h-screen lg:overflow-hidden">
      <div className="flex min-h-0 flex-1 flex-col w-full">
        <Navbar
          currency={currency}
          onCurrencyChange={setCurrency}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onCompareUrl={handleCompareUrl}
          urlLoading={urlLoading}
          compareCount={compareList.length}
          onOpenCompare={() => setCompareOpen(true)}
        />

        {/* Horizontal Category Pill Strip */}
        <nav
          aria-label="Product categories"
          className="flex flex-wrap items-center justify-center gap-2 border-b border-[var(--border-subtle)] px-5 py-3.5 sm:px-7"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                aria-pressed={active}
                className={`btn-press rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--accent)] text-white"
                    : "bg-[var(--studio-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </nav>

        {urlError && (
          <div
            role="alert"
            className="mx-5 mt-4 flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400 sm:mx-7"
          >
            <span>{urlError}</span>
            <button
              type="button"
              onClick={() => setUrlError(null)}
              className="font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main Workspace: Independent Scroll Left Filter Rail + Right Product Grid */}
        <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="sidebar-scroll shrink-0 border-b border-[var(--border-subtle)] p-5 lg:w-72 lg:overflow-y-auto lg:border-b-0 lg:border-r">
            <FilterSidebar
              currency={currency}
              minPriceUsd={minPriceUsd}
              maxPriceUsd={maxPriceUsd}
              onMinPriceChange={setMinPriceUsd}
              onMaxPriceChange={setMaxPriceUsd}
              minRating={minRating}
              onMinRatingChange={setMinRating}
              selectedStores={selectedStores}
              onToggleStore={handleToggleStore}
              onResetStores={() => setSelectedStores([])}
              deliveryMode={deliveryMode}
              onDeliveryModeChange={setDeliveryMode}
            />
          </div>

          <section
            ref={catalogRef}
            className={`catalog-scroll min-h-0 flex-1 p-5 sm:p-6 lg:overflow-y-auto ${
              compareList.length > 0 ? "pb-24" : ""
            }`}
          >
            {/* Amazon/Flipkart-inspired Deal Bento + Trust Strip */}
            <div className="mb-6 grid gap-4 xl:grid-cols-3">
              <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#0F4C42] via-[#135D51] to-[#0A2E28] p-5 text-white xl:col-span-2">
                <div className="max-w-xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Cross-Store Price Intelligence
                  </span>
                  <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Compare every store&apos;s real price before you buy.
                  </h1>
                  <p className="mt-1.5 text-xs text-white/80 sm:text-sm">
                    Live price spreads, shipping speeds, and full technical specs
                    across Amazon, Flipkart, Walmart, Best Buy, and eBay.
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab("Best Deals")}
                    className="btn-press inline-flex items-center gap-1.5 rounded-full bg-[var(--amber-accent)] px-4 py-2 text-xs font-bold text-[#111827] hover:bg-[var(--amber-accent-hover)]"
                  >
                    Shop Biggest Savings
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCompareUrl("Sony WH-1000XM5")}
                    className="btn-press rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    Try Live Lookup: Sony XM5
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 xl:grid-cols-1">
                <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--panel-bg)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[var(--deal-yellow)] px-2.5 py-0.5 text-[11px] font-bold text-[#111827]">
                      Save up to 23%
                    </span>
                    <ShieldCheck
                      className="h-4 w-4 text-[var(--accent-text)]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-3">
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      Price Beat Guarantee
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      Instant lowest-offer ranking with stock &amp; seller ratings.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--panel-bg)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--deal-text)]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      5 Retailers Indexed
                    </span>
                    <Truck
                      className="h-4 w-4 text-[var(--text-secondary)]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-3">
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      Side-by-Side Specs
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      Select up to 4 products to compare hardware &amp; delivery.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            {loading ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-72 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--panel-bg)]"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--panel-bg)] px-6 py-16 text-center">
                <AlertCircle
                  className="h-9 w-9 text-rose-500"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => fetchProducts(1, false)}
                  className="btn-press mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry
                </button>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--panel-bg)] px-6 py-16 text-center">
                <PackageSearch
                  className="h-9 w-9 text-[var(--text-secondary)]"
                  aria-hidden="true"
                />
                <h2 className="mt-3 text-base font-bold text-[var(--text-primary)]">
                  No matching products
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Try widening your price range, clearing store filters, or using
                  Lookup above for any product URL.
                </p>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="btn-press mt-4 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredProducts.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      currency={currency}
                      featured={index === 4}
                      isCompared={compareList.some((p) => p.id === product.id)}
                      compareDisabled={compareList.length >= 4}
                      onViewPrices={(p) => {
                        setCompareUrlResult(null);
                        setActiveProduct(p);
                      }}
                      onToggleCompare={handleToggleCompare}
                    />
                  ))}
                </div>

                {/* Infinite Scroll Sentinel & Status */}
                <div
                  ref={loadMoreRef}
                  className="mt-8 flex flex-col items-center justify-center gap-2 py-4 text-xs text-[var(--text-secondary)]"
                >
                  {loadingMore ? (
                    <span className="inline-flex items-center gap-2 font-medium text-[var(--accent-text)]">
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Loading more products...
                    </span>
                  ) : hasMore ? (
                    <button
                      type="button"
                      onClick={() => fetchProducts(page + 1, true)}
                      className="btn-press rounded-full border border-[var(--border-subtle)] bg-[var(--panel-bg)] px-4 py-1.5 font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                    >
                      Load more ({products.length} of {totalCount} loaded)
                    </button>
                  ) : (
                    <span className="tabular-nums">
                      All {products.length} matching products loaded
                    </span>
                  )}
                </div>
              </>
            )}
          </section>
        </main>
      </div>

      <StoreDetailPanel
        isOpen={Boolean(activeProduct)}
        product={activeProduct}
        currency={currency}
        compareResult={compareUrlResult}
        onClose={() => {
          setActiveProduct(null);
          setCompareUrlResult(null);
        }}
      />

      {(compareList.length > 0 || compareOpen) && (
        <SideBySideCompare
          products={compareList}
          currency={currency}
          onRemove={(id) =>
            setCompareList((prev) => prev.filter((p) => p.id !== id))
          }
          onClear={() => {
            setCompareList([]);
            setCompareOpen(false);
          }}
          onViewPrices={(p) => {
            setCompareUrlResult(null);
            setActiveProduct(p);
          }}
        />
      )}
    </div>
  );
}
