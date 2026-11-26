import { NextRequest, NextResponse } from "next/server";
import { getExtendedCatalog, searchCatalog } from "@/lib/adapters";
import type { Category, StoreId } from "@/lib/types";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const category = (searchParams.get("category") ?? "All") as Category | "All";
  const store = (searchParams.get("store") ?? "All") as StoreId | "All";
  const storesParam = searchParams.get("stores");
  const stores = storesParam
    ? (storesParam.split(",").filter(Boolean) as StoreId[])
    : [];
  const minPriceParam = Number.parseFloat(searchParams.get("minPrice") ?? "");
  const maxPriceParam = Number.parseFloat(searchParams.get("maxPrice") ?? "");
  const minRatingParam = Number.parseFloat(searchParams.get("minRating") ?? "");
  const delivery = (searchParams.get("delivery") ?? "all") as
    | "all"
    | "fast"
    | "free";
  const sort = (searchParams.get("sort") ?? "best-deal") as
    | "best-deal"
    | "price-asc"
    | "price-desc"
    | "rating";

  const fullPool = await getExtendedCatalog();
  const allProducts = searchCatalog(
    {
      query,
      category,
      store,
      stores,
      minPrice: Number.isFinite(minPriceParam) ? minPriceParam : undefined,
      maxPrice: Number.isFinite(maxPriceParam) ? maxPriceParam : undefined,
      minRating: Number.isFinite(minRatingParam) ? minRatingParam : undefined,
      delivery,
      sort,
    },
    fullPool
  );
  const pageParam = Number.parseInt(searchParams.get("page") ?? "", 10);
  const limitParam = Number.parseInt(searchParams.get("limit") ?? "", 10);

  if (Number.isFinite(pageParam) && Number.isFinite(limitParam) && limitParam > 0) {
    const page = Math.max(1, pageParam);
    const start = (page - 1) * limitParam;
    const paged = allProducts.slice(start, start + limitParam);

    return NextResponse.json({
      count: paged.length,
      total: allProducts.length,
      page,
      hasMore: start + limitParam < allProducts.length,
      products: paged,
    });
  }

  return NextResponse.json({
    count: allProducts.length,
    total: allProducts.length,
    page: 1,
    hasMore: false,
    products: allProducts,
  });
}
