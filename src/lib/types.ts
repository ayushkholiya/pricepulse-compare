export type StoreId = "amazon" | "flipkart" | "walmart" | "bestbuy" | "ebay";

export type Category = "Electronics" | "Home Appliances" | "Fashion" | "Books";

export type Currency = "USD" | "INR";

export interface StoreOffer {
  storeId: StoreId;
  storeName: string;
  priceUsd: number;
  originalPriceUsd?: number;
  inStock: boolean;
  shippingLabel: string;
  deliveryDays: string;
  sellerRating: number;
  url: string;
  isLiveFetched?: boolean;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  brand: string;
  category: Category;
  imageUrl: string;
  rating: number;
  reviewCount: number;
  highlights: string[];
  specs: Record<string, string>;
  offers: StoreOffer[];
}

export interface CompareUrlResult {
  source: "live" | "fallback";
  query: string;
  detectedStore?: StoreId;
  product: Product;
  message?: string;
}
