import { CATALOG, STORE_META } from "./catalog.ts";
import { getBestOffer } from "./currency.ts";
import type {
  Category,
  CompareUrlResult,
  Product,
  StoreId,
  StoreOffer,
} from "./types.ts";

interface DummyJsonProduct {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage?: number;
  rating: number;
  stock: number;
  brand?: string;
  sku?: string;
  warrantyInformation?: string;
  shippingInformation?: string;
  availabilityStatus?: string;
  reviews?: Array<unknown>;
  thumbnail: string;
  images?: string[];
}

function mapExternalCategory(raw: string): Category | null {
  if (["smartphones", "laptops", "tablets", "mobile-accessories"].includes(raw)) {
    return "Electronics";
  }
  if (["kitchen-accessories", "home-decoration", "furniture"].includes(raw)) {
    return "Home Appliances";
  }
  if (
    [
      "mens-shirts",
      "mens-shoes",
      "mens-watches",
      "womens-bags",
      "womens-dresses",
      "womens-shoes",
      "womens-watches",
      "womens-jewellery",
      "sunglasses",
      "tops",
    ].includes(raw)
  ) {
    return "Fashion";
  }
  return null;
}

let cachedExternalProducts: Product[] | null = null;

/**
 * Fetches and caches real, unique products from DummyJSON with deterministic
 * multi-store prices so scrolling never repeats products or changes prices.
 */
export async function getExtendedCatalog(): Promise<Product[]> {
  if (cachedExternalProducts) {
    return [...CATALOG, ...cachedExternalProducts];
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch("https://dummyjson.com/products?limit=200", {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return CATALOG;
    const data = (await res.json()) as { products?: DummyJsonProduct[] };
    const mapped: Product[] = [];

    for (const item of data.products ?? []) {
      const category = mapExternalCategory(item.category);
      if (!category) continue;

      const base = Math.max(10, item.price);
      const original = item.discountPercentage
        ? Math.round((base / (1 - item.discountPercentage / 100)) * 100) / 100
        : Math.round(base * 1.18 * 100) / 100;

      // Deterministic per-store multipliers seeded by item.id (prices stay fixed)
      const shift = (item.id % 5) * 0.015;
      const storeMultipliers: Record<StoreId, number> = {
        amazon: 1.0,
        flipkart: 0.96 + shift,
        walmart: 1.02 - shift,
        bestbuy: 1.05,
        ebay: 0.94 + shift,
      };
      const stores: StoreId[] = ["amazon", "flipkart", "walmart", "bestbuy", "ebay"];

      const offers: StoreOffer[] = stores.map((storeId) => {
        const meta = STORE_META[storeId];
        const priceUsd = Math.max(5, Math.round(base * storeMultipliers[storeId] * 100) / 100);
        return {
          storeId,
          storeName: meta.name,
          priceUsd,
          originalPriceUsd: original,
          inStock: item.stock > 0,
          shippingLabel:
            storeId === "ebay"
              ? "$4.99 Standard Shipping"
              : item.shippingInformation || "Free Delivery",
          deliveryDays: storeId === "bestbuy" ? "1-2 days" : "2-4 days",
          sellerRating: Math.min(4.9, Math.round((4.5 + ((item.id % 4) * 0.1)) * 10) / 10),
          url: `https://www.${meta.domain}/s?k=${encodeURIComponent(item.title)}`,
        };
      });

      mapped.push({
        id: `ext-${item.id}`,
        slug: `ext-${item.id}-${item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        title: item.title,
        brand: item.brand ?? "Verified Brand",
        category,
        imageUrl: item.images?.[0] || item.thumbnail,
        rating: Math.round(item.rating * 10) / 10,
        reviewCount: (item.reviews?.length ?? 0) * 140 + (item.id * 29) % 1200 + 85,
        highlights: [
          item.description.slice(0, 110),
          item.warrantyInformation || "Standard Manufacturer Warranty",
        ],
        specs: {
          Category: item.category.replace(/-/g, " "),
          SKU: item.sku ?? `PP-${1000 + item.id}`,
          Availability: item.availabilityStatus ?? "In Stock",
          Warranty: item.warrantyInformation ?? "1 Year",
        },
        offers,
      });
    }

    cachedExternalProducts = mapped;
    return [...CATALOG, ...mapped];
  } catch {
    return CATALOG;
  }
}

export function detectStoreFromUrl(rawUrl: string): StoreId | undefined {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (host.includes("amazon.")) return "amazon";
    if (host.includes("flipkart.")) return "flipkart";
    if (host.includes("walmart.")) return "walmart";
    if (host.includes("bestbuy.")) return "bestbuy";
    if (host.includes("ebay.")) return "ebay";
  } catch {
    return undefined;
  }
  return undefined;
}

export function extractQueryFromUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const segments = parsed.pathname
      .split("/")
      .map((s) => s.trim())
      .filter(
        (s) =>
          s.length > 2 &&
          !/^(dp|gp|product|p|ip|site|itm|s|search)$/i.test(s) &&
          !/^[A-Z0-9]{8,}$/.test(s)
      );
    const candidate = segments[0] ?? parsed.searchParams.get("k") ?? parsed.searchParams.get("q") ?? "";
    const cleaned = decodeURIComponent(candidate)
      .replace(/[-_+]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return cleaned || parsed.hostname.replace(/^www\./, "");
  } catch {
    return rawUrl.trim();
  }
}

export function searchCatalog(
  params: {
    query?: string;
    category?: Category | "All";
    store?: StoreId | "All";
    stores?: StoreId[];
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    delivery?: "all" | "fast" | "free";
    sort?: "best-deal" | "price-asc" | "price-desc" | "rating";
  },
  pool: Product[] = CATALOG
): Product[] {
  const q = (params.query ?? "").trim().toLowerCase();
  const category = params.category ?? "All";
  const store = params.store ?? "All";
  const stores = params.stores ?? [];
  const sort = params.sort ?? "best-deal";

  const filtered = pool.filter((item) => {
    if (category !== "All" && item.category !== category) return false;
    if (store !== "All" && !item.offers.some((o) => o.storeId === store && o.inStock)) {
      return false;
    }
    if (
      stores.length > 0 &&
      !item.offers.some((o) => o.inStock && stores.includes(o.storeId))
    ) {
      return false;
    }
    const best = getBestOffer(item.offers);
    if (params.minPrice !== undefined && (!best || best.priceUsd < params.minPrice)) {
      return false;
    }
    if (params.maxPrice !== undefined && (!best || best.priceUsd > params.maxPrice)) {
      return false;
    }
    if (params.minRating && item.rating < params.minRating) {
      return false;
    }
    if (
      params.delivery === "fast" &&
      !item.offers.some((o) => o.inStock && /1|same/i.test(o.deliveryDays))
    ) {
      return false;
    }
    if (
      params.delivery === "free" &&
      !item.offers.some((o) => o.inStock && /free/i.test(o.shippingLabel))
    ) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      item.title,
      item.brand,
      item.category,
      ...item.highlights,
      ...Object.values(item.specs),
    ]
      .join(" ")
      .toLowerCase();
    return q.split(/\s+/).every((token) => haystack.includes(token));
  });

  return [...filtered].sort((a, b) => {
    const bestA = getBestOffer(a.offers)?.priceUsd ?? 0;
    const bestB = getBestOffer(b.offers)?.priceUsd ?? 0;
    if (sort === "price-asc") return bestA - bestB;
    if (sort === "price-desc") return bestB - bestA;
    if (sort === "rating") return b.rating - a.rating;
    // best-deal: sort by highest percentage savings across stores (keeps flagship & everyday deals mixed)
    const maxA = Math.max(...a.offers.map((o) => o.priceUsd));
    const maxB = Math.max(...b.offers.map((o) => o.priceUsd));
    const pctA = maxA > 0 ? (maxA - bestA) / maxA : 0;
    const pctB = maxB > 0 ? (maxB - bestB) / maxB : 0;
    return pctB - pctA;
  });
}

function parseMetaTag(html: string, key: string): string | undefined {
  const regex = new RegExp(
    `<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`,
    "i"
  );
  const match = html.match(regex);
  return match?.[1]?.trim();
}

function parsePriceFromHtml(html: string): number | undefined {
  const metaPrice =
    parseMetaTag(html, "product:price:amount") ??
    parseMetaTag(html, "og:price:amount");
  if (metaPrice) {
    const num = Number.parseFloat(metaPrice.replace(/[^0-9.]/g, ""));
    if (Number.isFinite(num) && num > 0) return num;
  }
  const jsonPrice = html.match(/"price"\s*:\s*"?([0-9]+(?:\.[0-9]{1,2})?)"?/i);
  if (jsonPrice?.[1]) {
    const num = Number.parseFloat(jsonPrice[1]);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return undefined;
}

function buildSyntheticOffers(query: string, basePrice: number, detectedStore?: StoreId): StoreOffer[] {
  const stores: StoreId[] = ["amazon", "flipkart", "walmart", "bestbuy", "ebay"];
  const multipliers: Record<StoreId, number> = {
    amazon: 1,
    flipkart: 0.96,
    walmart: 1.03,
    bestbuy: 1.05,
    ebay: 0.94,
  };
  return stores.map((storeId) => {
    const meta = STORE_META[storeId];
    const priceUsd = Math.max(5, Math.round(basePrice * multipliers[storeId] * 100) / 100);
    return {
      storeId,
      storeName: meta.name,
      priceUsd,
      originalPriceUsd: Math.round(basePrice * 1.15 * 100) / 100,
      inStock: true,
      shippingLabel: storeId === "ebay" ? "$5.99 Shipping" : "Free Delivery",
      deliveryDays: storeId === "bestbuy" ? "1-2 days" : "2-4 days",
      sellerRating: storeId === "amazon" ? 4.8 : 4.6,
      url: `https://www.${meta.domain}/s?k=${encodeURIComponent(query)}`,
      isLiveFetched: storeId === detectedStore,
    };
  });
}

export async function compareFromUrlOrQuery(input: string): Promise<CompareUrlResult> {
  const trimmed = input.trim();
  const isHttpUrl = /^https?:\/\//i.test(trimmed);
  const detectedStore = isHttpUrl ? detectStoreFromUrl(trimmed) : undefined;
  const derivedQuery = isHttpUrl ? extractQueryFromUrl(trimmed) : trimmed;

  // Check if it matches an existing rich catalog product first
  const catalogMatch = searchCatalog({ query: derivedQuery })[0];

  if (isHttpUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(trimmed, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
      });
      clearTimeout(timer);

      if (res.ok) {
        const html = await res.text();
        const ogTitle =
          parseMetaTag(html, "og:title") ??
          html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim();
        const ogImage = parseMetaTag(html, "og:image");
        const livePrice = parsePriceFromHtml(html);

        if (ogTitle && !/robot|captcha|access denied/i.test(ogTitle)) {
          const cleanTitle = ogTitle.slice(0, 110);
          const basePrice = livePrice ?? (catalogMatch ? getBestOffer(catalogMatch.offers)?.priceUsd ?? 199 : 199);
          const offers = catalogMatch
            ? catalogMatch.offers.map((o) =>
                o.storeId === detectedStore && livePrice
                  ? { ...o, priceUsd: livePrice, url: trimmed, isLiveFetched: true }
                  : o
              )
            : buildSyntheticOffers(cleanTitle, basePrice, detectedStore);

          return {
            source: "live",
            query: cleanTitle,
            detectedStore,
            product: {
              id: `live-${Date.now()}`,
              slug: "live-compared-product",
              title: cleanTitle,
              brand: detectedStore ? STORE_META[detectedStore].name + " Listing" : "External Store",
              category: catalogMatch?.category ?? "Electronics",
              imageUrl:
                ogImage && /^https?:\/\//i.test(ogImage)
                  ? ogImage
                  : catalogMatch?.imageUrl ??
                    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
              rating: catalogMatch?.rating ?? 4.7,
              reviewCount: catalogMatch?.reviewCount ?? 320,
              highlights: catalogMatch?.highlights ?? [
                "Live metadata extracted from product URL",
                "Cross-store price comparison generated",
              ],
              specs: catalogMatch?.specs ?? {
                Source: detectedStore ? STORE_META[detectedStore].name : "External URL",
                "Fetch Mode": "Live Metadata Adapter",
              },
              offers,
            },
          };
        }
      }
    } catch {
      // Fall through cleanly to fallback adapter
    }
  }

  if (catalogMatch) {
    return {
      source: "fallback",
      query: derivedQuery,
      detectedStore,
      product: catalogMatch,
      message: isHttpUrl
        ? "Live store blocked automated fetch; matched closest catalog product across 5 stores."
        : "Matched from verified multi-store catalog.",
    };
  }

  return {
    source: "fallback",
    query: derivedQuery,
    detectedStore,
    message: isHttpUrl
      ? "Live store blocked automated fetch; generated estimated cross-store comparison."
      : "Generated cross-store comparison for your search.",
    product: {
      id: `query-${Date.now()}`,
      slug: "custom-comparison",
      title: derivedQuery || "Custom Product Comparison",
      brand: "Multi-Store Lookup",
      category: "Electronics",
      imageUrl:
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
      rating: 4.6,
      reviewCount: 185,
      highlights: [
        "Cross-store adapter estimate across 5 retailers",
        "Direct store search links included",
      ],
      specs: {
        Query: derivedQuery,
        Adapters: "Amazon, Flipkart, Walmart, Best Buy, eBay",
      },
      offers: buildSyntheticOffers(derivedQuery || "Product", 149, detectedStore),
    },
  };
}
