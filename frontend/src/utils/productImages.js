// Real product photo resolver + shared SaaS Master Photo Catalog:
// 1. Custom uploaded images on product (item.images / item.imageUrl)
// 2. Bundled real photos in /public/products/ (e.g. Amul Gold Front & Back)
// 3. Shared Firestore Master Photo Catalog (masterProductPhotos/{key}) — upload once, reuse across all stores!
// 4. Free ₹0 live lookup via Open Food / Beauty / Products Facts (front + nutrition/ingredients back panel)
//    cached in localStorage for instant repeat loads.

import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase";

const PHOTO_CACHE_KEY = "kiranastock_real_photos_v2";
const MASTER_PHOTOS_COLLECTION = "masterProductPhotos";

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

export function getMasterPhotoKey(item = {}) {
  const digits = String(item.barcode || "").replace(/[^0-9]/g, "");
  if (digits.length >= 8) {
    return `bc_${digits}`;
  }
  const slug = String(item.name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
  return slug ? `name_${slug}` : "";
}

function getCacheKey(item = {}) {
  return getMasterPhotoKey(item) || `name_${String(item.name || "").trim().toLowerCase()}`;
}

/**
 * Compresses an uploaded image file (camera snap or gallery photo) into a lightweight
 * JPEG data URL (~25-45 KB) so it saves directly in Firestore with ₹0 Storage cost.
 */
export function compressImageToDataUrl(file, maxSize = 480, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Please select a valid image file."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image data."));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Saves uploaded Front & Back photos to the shared SaaS Master Photo Catalog
 * so every future shop onboarding this barcode/product gets them automatically.
 */
export async function saveMasterProductPhotos(item = {}, images = []) {
  const cleanImages = (images || []).filter(Boolean).slice(0, 2);
  if (cleanImages.length === 0) return false;

  const key = getMasterPhotoKey(item);
  if (!key) return false;

  const formatted = cleanImages.map((src, idx) => ({
    src,
    label: idx === 0 ? "Front Pack" : "Back Details",
  }));

  // Update local cache immediately
  const cache = readCache();
  cache[key] = formatted;
  writeCache(cache);

  try {
    await setDoc(doc(db, MASTER_PHOTOS_COLLECTION, key), {
      name: String(item.name || "").trim(),
      barcode: String(item.barcode || "").trim(),
      category: String(item.category || "General"),
      images: cleanImages,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.warn("Could not sync photo to shared master catalog (check Firestore rules):", err);
    return false;
  }
}

/**
 * Returns immediately available real photos for a product (sync).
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
 * Async lookup order:
 * 1. Immediate (custom / bundled / cached)
 * 2. Shared SaaS Master Photo Catalog (Firestore masterProductPhotos/{key})
 * 3. Free ₹0 Open Food / Beauty / Products Facts smart search
 */
export async function fetchRealProductPhotos(item = {}) {
  const immediate = getImmediateRealPhotos(item);
  if (immediate.length > 0) return immediate;

  const cache = readCache();
  const key = getCacheKey(item);
  if (Object.prototype.hasOwnProperty.call(cache, key) && Array.isArray(cache[key]) && cache[key].length > 0) {
    return cache[key];
  }

  let photos = [];

  // 2. Check Shared SaaS Master Photo Catalog in Firestore
  const masterKey = getMasterPhotoKey(item);
  if (masterKey) {
    try {
      const snap = await getDoc(doc(db, MASTER_PHOTOS_COLLECTION, masterKey));
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data?.images) && data.images.length > 0) {
          photos = data.images.slice(0, 2).map((src, idx) => ({
            src,
            label: idx === 0 ? "Front Pack" : "Back Details",
          }));
          cache[key] = photos;
          writeCache(cache);
          return photos;
        }
      }
    } catch {
      // Rule not published yet or offline — fall through cleanly to Open Facts
    }
  }

  if (Object.prototype.hasOwnProperty.call(cache, key)) {
    return cache[key] || [];
  }

  // 3. Open Food / Beauty / Products Facts lookup
  const barcode = String(item.barcode || "").replace(/[^0-9]/g, "");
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
    // Ignore network errors silently
  }

  cache[key] = photos;
  writeCache(cache);
  return photos;
}
