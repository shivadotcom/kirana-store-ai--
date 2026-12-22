// Real product photo resolver + shared SaaS Master Photo Catalog
//
// Strict-match architecture (used by real retail POS / quick-commerce SaaS):
// 1. Store's own uploaded images (item.images / item.imageUrl)
// 2. Curated studio real photos bundled in /public/products/ (e.g. Amul Gold Front & Back)
// 3. Shared Firestore Master Photo Catalog (masterProductPhotos/{exactBarcodeOrSlug})
// 4. Open Food / Beauty / Products Facts — STRICT EXACT BARCODE (GTIN/EAN) MATCH ONLY
//    (Loose name search is intentionally disabled so "Parle-G" never shows "Parle 20-20"
//     and "Red Label" never shows "Taaza".)

import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase";

const PHOTO_CACHE_KEY = "kiranastock_real_photos_v3";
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
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Saves uploaded Front & Back photos to the shared SaaS Master Photo Catalog
 * so every future shop onboarding this exact barcode/product gets them automatically.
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
    console.warn("Could not sync photo to shared master catalog:", err);
    return false;
  }
}

/**
 * Returns immediately available verified real photos for a product (sync).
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
  const front = product.image_front_url || product.image_url;
  const back =
    product.image_nutrition_url ||
    product.image_ingredients_url ||
    product.image_packaging_url;

  const list = [];
  if (front) list.push({ src: front, label: "Front Pack" });
  if (back && back !== front) list.push({ src: back, label: "Back Details" });
  return list.slice(0, 2);
}

/**
 * Strict exact-match async photo lookup:
 * 1. Immediate (store upload / curated bundle / local cache)
 * 2. Shared SaaS Master Photo Catalog (Firestore masterProductPhotos/{exactKey})
 * 3. Open Food / Beauty / Products Facts — EXACT BARCODE (EAN/GTIN) ONLY
 */
export async function fetchRealProductPhotos(item = {}) {
  const immediate = getImmediateRealPhotos(item);
  if (immediate.length > 0) return immediate;

  const cache = readCache();
  const key = getCacheKey(item);
  if (
    Object.prototype.hasOwnProperty.call(cache, key) &&
    Array.isArray(cache[key]) &&
    cache[key].length > 0
  ) {
    return cache[key];
  }

  let photos = [];

  // 2. Shared SaaS Master Photo Catalog (exact barcode or exact normalized product slug)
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
      // Offline or rule unavailable — continue cleanly
    }
  }

  if (Object.prototype.hasOwnProperty.call(cache, key)) {
    return cache[key] || [];
  }

  // 3. Exact barcode lookup ONLY (prevents wrong-variant mismatches from loose name search)
  const barcode = String(item.barcode || "").replace(/[^0-9]/g, "");
  if (barcode.length >= 8) {
    try {
      const fields =
        "image_front_url,image_url,image_nutrition_url,image_ingredients_url,image_packaging_url";
      const endpoints = [
        `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=${fields}`,
        `https://world.openbeautyfacts.org/api/v2/product/${barcode}.json?fields=${fields}`,
        `https://world.openproductsfacts.org/api/v2/product/${barcode}.json?fields=${fields}`,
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
    } catch {
      // Ignore network errors silently
    }
  }

  cache[key] = photos;
  writeCache(cache);
  return photos;
}
