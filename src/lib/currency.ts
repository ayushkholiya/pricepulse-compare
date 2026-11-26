import type { Currency, Product, StoreOffer } from "./types.ts";

const USD_TO_INR = 84.5;

export function formatPrice(priceUsd: number, currency: Currency): string {
  if (currency === "INR") {
    const inr = Math.round(priceUsd * USD_TO_INR);
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(inr);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: priceUsd % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(priceUsd);
}

export function getBestOffer(offers: StoreOffer[]): StoreOffer | undefined {
  const inStock = offers.filter((o) => o.inStock);
  const pool = inStock.length > 0 ? inStock : offers;
  return [...pool].sort((a, b) => a.priceUsd - b.priceUsd)[0];
}

export function getMaxSavingsPercent(product: Product): number {
  const prices = product.offers.filter((o) => o.inStock).map((o) => o.priceUsd);
  if (prices.length < 2) return 0;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (max <= min) return 0;
  return Math.round(((max - min) / max) * 100);
}
