// Real product photo resolver:
// 1. Custom uploaded images on product (item.images / item.imageUrl)
// 2. Bundled real photos in /public/products/ (e.g. Amul Gold Front & Back)
// 3. Free ₹0 live lookup via Open Food Facts (front + nutrition/ingredients back panel)
//    cached in localStorage for instant repeat loads.

const PHOTO_CACHE_KEY = "kiranastock_real_photos_v2";

const BUNDLED_REAL_PHOTOS = [
  {
    match: /amul\s*gold/i,
    photos: [
      { src: "/products/amul-gold-front.jpg", label: "Front Pack" },
      { src: "/products/amul-gold-back.jpg", label: "Back Details" },
    ],
  },
];

let memoryCache = null;

function readCache() {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(PHOTO_CACHE_KEY);
    memoryCache = raw ? JSON.parse(raw) : {};
  } catch {
    memoryCache = {};
  }
  return memoryCache;
}

function writeCache(cache) {
  memoryCache = cache;
  try {
    localStorage.setItem(PHOTO_CACHE_KEY, JSON.stringify(cache));
  } catch {}
}

function getCacheKey(item = {}) {
  if (item.barcode && String(item.barcode).trim().length >= 8) {
    return `bc:${String(item.barcode).trim()}`;
  }
  return `name:${String(item.name || "").trim().toLowerCase()}`;
}

/**
 * Returns immediately available real photos for a product (sync).
 * Empty array if none are cached/bundled yet.
 */
export function getImmediateRealPhotos(item = {}) {
  const customImages = Array.isArray(item.images)
    ? item.images.filter(Boolean).slice(0, 2)
    : item.imageUrl
      ? [item.imageUrl]
      : [];

  if (customImages.length >= 2) {
    return [
      { src: customImages[0], label: "Front Pack" },
      { src: customImages[1], label: "Back Details" },
    ];
  }
  if (customImages.length === 1) {
    return [{ src: customImages[0], label: "Front Pack" }];
  }

  const name = String(item.name || "");
  for (const entry of BUNDLED_REAL_PHOTOS) {
    if (entry.match.test(name)) {
      return entry.photos;
    }
  }

  const cache = readCache();
  const key = getCacheKey(item);
  if (Array.isArray(cache[key]) && cache[key].length > 0) {
    return cache[key];
  }

  return [];
}

function extractOffPhotos(product) {
  if (!product) return [];
  const front = product.image_front_url || product.image_url || product.image_small_url;
  const back =
    product.image_nutrition_url ||
    product.image_ingredients_url ||
    product.image_packaging_url ||
    product.image_front_small_url;

  const list = [];
  if (front) list.push({ src: front, label: "Front Pack" });
  if (back && back !== front) list.push({ src: back, label: "Back Details" });
  return list.slice(0, 2);
}

/**
 * Async free lookup of REAL front & back packaging photos via Open Food Facts.
 * Caches results in localStorage (including empty misses so we don't spam the API).
 */
export async function fetchRealProductPhotos(item = {}) {
  const immediate = getImmediateRealPhotos(item);
  if (immediate.length > 0) return immediate;

  const cache = readCache();
  const key = getCacheKey(item);
  if (Object.prototype.hasOwnProperty.call(cache, key)) {
    return cache[key] || [];
  }

  const barcode = String(item.barcode || "").replace(/[^0-9]/g, "");
  let photos = [];

  try {
    if (barcode.length >= 8) {
      const endpoints = [
        `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=image_front_url,image_url,image_nutrition_url,image_ingredients_url,image_packaging_url`,
        `https://world.openbeautyfacts.org/api/v2/product/${barcode}.json?fields=image_front_url,image_url,image_nutrition_url,image_ingredients_url,image_packaging_url`,
        `https://world.openproductsfacts.org/api/v2/product/${barcode}.json?fields=image_front_url,image_url,image_nutrition_url,image_ingredients_url,image_packaging_url`,
      ];
      for (const url of endpoints) {
        const res = await fetch(url);
        if (!res.ok) continue;
        const data = await res.json();
        if (data?.status === 1 && data?.product) {
          photos = extractOffPhotos(data.product);
          if (photos.length > 0) break;
        }
      }
    }

    // Fallback: smart multi-database search by product name (Food + Beauty/Personal Care + General Products)
    if (photos.length === 0 && item.name) {
      const baseQuery = String(item.name)
        .replace(/\([^)]*\)/g, " ")
        .replace(/₹\s*\d+/g, " ")
        .replace(/\b(pure|hygienic|original|shudh|100%|nagpur|spiced|bathing|powder|whole|wheat)\b/gi, " ")
        .replace(/[&/,+-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      const words = baseQuery.split(" ").filter(Boolean);
      const queries = Array.from(
        new Set(
          [baseQuery, words.slice(0, 3).join(" "), words.slice(0, 2).join(" ")].filter(
            (q) => q.length >= 3
          )
        )
      );

      const categoryLower = String(item.category || "").toLowerCase();
      const hosts =
        categoryLower.includes("personal") || categoryLower.includes("care") || categoryLower.includes("soap")
          ? ["world.openbeautyfacts.org", "in.openfoodfacts.org", "world.openproductsfacts.org"]
          : categoryLower.includes("home") || categoryLower.includes("clean")
            ? ["world.openproductsfacts.org", "in.openfoodfacts.org", "world.openbeautyfacts.org"]
            : ["in.openfoodfacts.org", "world.openfoodfacts.org", "world.openbeautyfacts.org"];

      const searchFields =
        "product_name,image_front_url,image_url,image_nutrition_url,image_ingredients_url,image_packaging_url";

      for (const query of queries) {
        for (const host of hosts) {
          const url = `https://${host}/cgi/search.pl?search_terms=${encodeURIComponent(
            query
          )}&search_simple=1&action=process&json=1&page_size=4&fields=${searchFields}`;
          const res = await fetch(url);
          if (!res.ok) continue;
          const data = await res.json();
          const products = Array.isArray(data?.products) ? data.products : [];
          for (const p of products) {
            const candidate = extractOffPhotos(p);
            if (candidate.length > 0) {
              photos = candidate;
              break;
            }
          }
          if (photos.length > 0) break;
        }
        if (photos.length > 0) break;
      }
    }
  } catch {
    // Ignore network errors silently; leave placeholder clean
  }

  cache[key] = photos;
  writeCache(cache);
  return photos;
}
