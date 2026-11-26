import assert from "node:assert/strict";
import test from "node:test";
import {
  detectStoreFromUrl,
  extractQueryFromUrl,
  searchCatalog,
} from "../adapters.ts";
import { formatPrice, getBestOffer } from "../currency.ts";
import { CATALOG } from "../catalog.ts";

test("detectStoreFromUrl identifies supported e-commerce domains", () => {
  assert.equal(detectStoreFromUrl("https://www.amazon.com/dp/B09XS7JWHH"), "amazon");
  assert.equal(detectStoreFromUrl("https://www.flipkart.com/sony-wh-1000xm5/p/itm123"), "flipkart");
  assert.equal(detectStoreFromUrl("https://www.walmart.com/ip/12345"), "walmart");
  assert.equal(detectStoreFromUrl("https://www.bestbuy.com/site/macbook/123.p"), "bestbuy");
  assert.equal(detectStoreFromUrl("https://www.ebay.com/itm/123456"), "ebay");
  assert.equal(detectStoreFromUrl("not-a-url"), undefined);
});

test("extractQueryFromUrl extracts readable product slug", () => {
  const query = extractQueryFromUrl(
    "https://www.amazon.com/Sony-WH-1000XM5-Headphones/dp/B09XS7JWHH"
  );
  assert.equal(query, "Sony WH 1000XM5 Headphones");
});

test("searchCatalog filters by query, category, and store", () => {
  const results = searchCatalog({ query: "Sony", category: "Electronics", store: "ebay" });
  assert.equal(results.length, 1);
  assert.equal(results[0].id, "sony-wh1000xm5");
});

test("getBestOffer picks lowest in-stock price and formatPrice formats USD/INR", () => {
  const best = getBestOffer(CATALOG[0].offers);
  assert.equal(best?.storeId, "ebay");
  assert.equal(formatPrice(309, "USD"), "$309");
  assert.ok(formatPrice(309, "INR").startsWith("₹"));
});
