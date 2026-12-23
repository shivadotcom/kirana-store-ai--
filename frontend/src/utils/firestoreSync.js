// Per-Shopkeeper (Multi-Tenant) Cloud Firestore Sync
// Each authenticated user gets an isolated path: stores/{uid}/...
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  onSnapshot,
  query,
  orderBy,
  runTransaction,
} from "firebase/firestore";
import { db } from "../firebase";
import {
  getDateStampYYMMDD,
  formatSequentialId,
  getNextLocalSequence,
} from "./deliveryHelper";
import { getSellableStock } from "./fefoHelper";

function getDefaultNewStoreProfile(user) {
  const displayName = user?.displayName || "";
  const emailPrefix = user?.email ? user.email.split("@")[0] : "My Kirana Store";
  return {
    storeName: displayName ? `${displayName}'s Kirana Store` : `${emailPrefix}'s Kirana Store`,
    ownerName: displayName || emailPrefix,
    phone: "",
    address: "",
    targetStockDays: 14,
    currency: "₹",
  };
}

function getFreshGamificationState() {
  return {
    xp: 50,
    streak: 1,
    maxStreak: 1,
    lastLoginDate: "",
    todayDate: "",
    todaySalesCount: 0,
    claimedStreakMilestones: [],
    claimedDailySalesMilestones: [],
    beatYesterdayClaimed: false,
    claimedRevenueMilestones: [],
    unlockedAchievements: {},
    history: [
      {
        id: `init-${Date.now()}`,
        title: "Store Account Created",
        xp: 50,
        timestamp: new Date().toISOString(),
        icon: "Sparkles",
      },
    ],
  };
}

// Load all store data for a specific shopkeeper (uid)
export async function loadStoreDataFromCloud(user) {
  const uid = user.uid;
  const profileRef = doc(db, "stores", uid, "config", "profile");
  const gameRef = doc(db, "stores", uid, "config", "gamification");

  const [profileSnap, gameSnap, productsSnap, salesSnap, ordersSnap, suppliersSnap, customersSnap] =
    await Promise.all([
      getDoc(profileRef),
      getDoc(gameRef),
      getDocs(collection(db, "stores", uid, "products")),
      getDocs(collection(db, "stores", uid, "sales")),
      getDocs(collection(db, "stores", uid, "orders")),
      getDocs(collection(db, "stores", uid, "suppliers")),
      getDocs(collection(db, "stores", uid, "customers")),
    ]);

  let profile;
  if (profileSnap.exists()) {
    profile = profileSnap.data();
  } else {
    profile = getDefaultNewStoreProfile(user);
    await setDoc(profileRef, profile);
  }

  let gamification;
  if (gameSnap.exists()) {
    gamification = gameSnap.data();
  } else {
    gamification = getFreshGamificationState();
    await setDoc(gameRef, gamification);
  }

  const products = productsSnap.docs.map((d) => ({ ...d.data(), id: d.id }));
  const sales = salesSnap.docs
    .map((d) => ({ ...d.data(), id: d.id }))
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const orders = ordersSnap.docs.map((d) => ({ ...d.data(), id: d.id }));
  const suppliers = suppliersSnap.docs.map((d) => ({ ...d.data(), id: d.id }));
  const customers = customersSnap.docs.map((d) => ({ ...d.data(), id: d.id }));

  return { profile, products, sales, orders, suppliers, customers, gamification };
}

// Recursively strip undefined fields so Firestore setDoc never rejects a document silently
function stripUndefined(value) {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)).filter((item) => item !== undefined);
  }
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const out = {};
    Object.keys(value).forEach((k) => {
      if (value[k] !== undefined) {
        out[k] = stripUndefined(value[k]);
      }
    });
    return out;
  }
  return value;
}

export async function syncStoreProfile(uid, profile) {
  if (!uid) return;
  await setDoc(doc(db, "stores", uid, "config", "profile"), stripUndefined(profile));
}

export async function syncGamificationCloud(uid, state) {
  if (!uid) return;
  await setDoc(doc(db, "stores", uid, "config", "gamification"), stripUndefined(state));
}

export async function syncProduct(uid, product) {
  if (!uid || !product?.id) return;
  await setDoc(doc(db, "stores", uid, "products", product.id), stripUndefined(product));
}

export async function deleteProductCloud(uid, productId) {
  if (!uid || !productId) return;
  await deleteDoc(doc(db, "stores", uid, "products", productId));
}

export async function syncSale(uid, sale) {
  if (!uid || !sale?.id) return;
  await setDoc(doc(db, "stores", uid, "sales", sale.id), stripUndefined(sale));
}

export async function deleteSaleCloud(uid, saleId) {
  if (!uid || !saleId) return;
  await deleteDoc(doc(db, "stores", uid, "sales", saleId));
}

export async function syncOrder(uid, order) {
  if (!uid || !order?.id) return;
  await setDoc(doc(db, "stores", uid, "orders", order.id), stripUndefined(order));
}

export async function syncSupplier(uid, supplier) {
  if (!uid || !supplier?.id) return;
  await setDoc(doc(db, "stores", uid, "suppliers", supplier.id), stripUndefined(supplier));
}

export async function deleteSupplierCloud(uid, supplierId) {
  if (!uid || !supplierId) return;
  await deleteDoc(doc(db, "stores", uid, "suppliers", supplierId));
}

export async function syncCustomer(uid, customer) {
  if (!uid || !customer?.id) return;
  await setDoc(doc(db, "stores", uid, "customers", customer.id), stripUndefined(customer));
}

export async function deleteCustomerCloud(uid, customerId) {
  if (!uid || !customerId) return;
  await deleteDoc(doc(db, "stores", uid, "customers", customerId));
}

// Batch write helper (chunks of 400 to stay safely under Firestore's 500-op batch limit)
async function batchWriteCollection(uid, colName, items) {
  const chunkSize = 400;
  for (let i = 0; i < items.length; i += chunkSize) {
    const batch = writeBatch(db);
    const chunk = items.slice(i, i + chunkSize);
    chunk.forEach((item) => {
      if (item?.id) {
        batch.set(doc(db, "stores", uid, colName, item.id), stripUndefined(item));
      }
    });
    await batch.commit();
  }
}

export async function syncBatchSales(uid, salesList) {
  if (!uid || !salesList?.length) return;
  await batchWriteCollection(uid, "sales", salesList);
}

export async function clearAllCloudCollections(uid) {
  if (!uid) return;
  const cols = ["products", "sales", "orders", "suppliers", "customers"];
  for (const colName of cols) {
    const snap = await getDocs(collection(db, "stores", uid, colName));
    const docs = snap.docs;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
}

export async function seedSampleStoreCloud(uid, { products, sales, orders, profile, suppliers }) {
  if (!uid) return;
  await clearAllCloudCollections(uid);
  await Promise.all([
    syncStoreProfile(uid, profile),
    batchWriteCollection(uid, "products", products || []),
    batchWriteCollection(uid, "sales", sales || []),
    batchWriteCollection(uid, "orders", orders || []),
    batchWriteCollection(uid, "suppliers", suppliers || []),
    syncPublicStorefront(uid, profile, products || []),
  ]);
}

// Public 500m Customer Storefront Sync (ONLY public customer-facing fields — no purchasePrice or supplier contacts)
export async function syncPublicStorefront(uid, profile, products = []) {
  if (!uid) return;
  // Deduplicate storefront listings by exact barcode (8+ digits) or normalized product name
  // and exclude EXPIRED batches so expired items are NEVER listed as in stock online.
  const dedupedMap = new Map();
  (products || []).forEach((p) => {
    const cleanBarcode = String(p.barcode || "").replace(/[^0-9]/g, "");
    const cleanName = String(p.name || "").trim().toLowerCase().replace(/\s+/g, " ");
    const key = cleanBarcode.length >= 8 ? `bc:${cleanBarcode}` : `name:${cleanName}`;
    const sellableQty = getSellableStock(p);
    const inStock = sellableQty > 0;
    const imgs = Array.isArray(p.images) ? p.images.slice(0, 2) : p.imageUrl ? [p.imageUrl] : [];

    if (dedupedMap.has(key)) {
      const existing = dedupedMap.get(key);
      existing.sellableStock = (Number(existing.sellableStock) || 0) + sellableQty;
      existing.inStock = existing.sellableStock > 0;
      if (!existing.barcode && p.barcode) existing.barcode = p.barcode;
      if (existing.images.length === 0 && imgs.length > 0) existing.images = imgs;
      if ((!existing.sellingPrice || existing.sellingPrice <= 0) && Number(p.sellingPrice) > 0) {
        existing.sellingPrice = Number(p.sellingPrice);
      }
    } else {
      dedupedMap.set(key, {
        id: p.id,
        name: p.name || "",
        category: p.category || "General",
        unit: p.unit || "Unit",
        sellingPrice: Number(p.sellingPrice) || 0,
        sellableStock: sellableQty,
        inStock,
        barcode: p.barcode || "",
        images: imgs,
      });
    }
  });
  const publicItems = Array.from(dedupedMap.values());

  await setDoc(doc(db, "publicStores", uid), {
    storeName: profile?.storeName || "Local Kirana Store",
    phone: String(profile?.phone || "").replace(/[^0-9+\-\s]/g, "").trim(),
    address: profile?.address || "",
    freeDeliveryEnabled: profile?.freeDeliveryEnabled ?? true,
    freeDeliveryRadiusMeters: Number(profile?.freeDeliveryRadiusMeters ?? 500),
    freeDeliveryMinAmount: Number(profile?.freeDeliveryMinAmount ?? 200),
    deliveryTimeMinutes: Number(profile?.deliveryTimeMinutes ?? 15),
    smallOrderDeliveryFee: Number(profile?.smallOrderDeliveryFee ?? 30),
    smallOrderHandlingFee: Number(profile?.smallOrderHandlingFee ?? 5),
    storeLat: profile?.storeLat !== undefined && profile?.storeLat !== "" ? Number(profile.storeLat) : null,
    storeLng: profile?.storeLng !== undefined && profile?.storeLng !== "" ? Number(profile.storeLng) : null,
    hideOutOfStockOnline: Boolean(profile?.hideOutOfStockOnline),
    storeClosedEnabled: Boolean(profile?.storeClosedEnabled),
    storeClosedMessage: String(profile?.storeClosedMessage || "").trim(),
    storeReopenNote: String(profile?.storeReopenNote || "").trim(),
    items: publicItems,
    updatedAt: new Date().toISOString(),
  });
}

export async function loadPublicStorefront(storeId) {
  if (!storeId) return null;
  const snap = await getDoc(doc(db, "publicStores", storeId));
  if (!snap.exists()) return null;
  return snap.data();
}

// Allocate a strictly sequential, audit-proof daily Order ID (e.g., ON-261222-001, POS-261222-001)
// using an atomic Firestore transaction (monotonic +1 only). Falls back to local sequential counter.
export async function allocateSequentialOrderId(storeId, prefix = "ON") {
  if (!storeId) return getNextLocalSequence("local", prefix);
  const dateStamp = getDateStampYYMMDD();
  const counterId = `${prefix}_${dateStamp}`;
  const counterRef = doc(db, "publicStores", storeId, "counters", counterId);

  try {
    const seq = await runTransaction(db, async (tx) => {
      const snap = await tx.get(counterRef);
      const next = snap.exists() ? (Number(snap.data()?.seq) || 0) + 1 : 1;
      tx.set(counterRef, { seq, updatedAt: new Date().toISOString() });
      return next;
    });
    return formatSequentialId(prefix, dateStamp, seq);
  } catch {
    return getNextLocalSequence(storeId, prefix);
  }
}

// Submit an incoming storefront order into publicStores/{storeId}/incomingOrders/{orderId}
export async function submitIncomingOrder(storeId, order) {
  if (!storeId || !order?.orderId) return false;
  await setDoc(
    doc(db, "publicStores", storeId, "incomingOrders", order.orderId),
    stripUndefined(order)
  );
  return true;
}

// Live real-time subscription for shop owner's Delivery Dashboard
export function subscribeIncomingOrders(uid, onUpdate, onError) {
  if (!uid) return () => {};
  const q = query(
    collection(db, "publicStores", uid, "incomingOrders"),
    orderBy("orderedAt", "desc")
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onUpdate(orders);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

// Update delivery / payment status of an incoming storefront order (Owner only)
// Also mirrors non-PII status fields to orderStatus/{orderId} so customer phones see live updates.
export async function updateIncomingOrder(uid, orderId, patch) {
  if (!uid || !orderId) return false;
  const nowIso = new Date().toISOString();
  await updateDoc(doc(db, "publicStores", uid, "incomingOrders", orderId), {
    ...patch,
    updatedAt: nowIso,
  });

  // Mirror ONLY non-PII status fields for the customer's "My Orders" view
  const statusMirror = { updatedAt: nowIso };
  [
    "status",
    "paymentStatus",
    "deliveredAt",
    "cancelledAt",
    "cancelReason",
    "cancelledBy",
    "cancelNote",
    "isPartial",
    "unavailableItems",
    "originalGrandTotal",
    "subtotal",
    "deliveryFee",
    "handlingFee",
    "grandTotal",
  ].forEach((k) => {
    if (patch[k] !== undefined) statusMirror[k] = patch[k];
  });
  await setDoc(doc(db, "publicStores", uid, "orderStatus", orderId), statusMirror, {
    merge: true,
  });
  return true;
}

// Fetch live non-PII status for a customer's own order ID (works across phones)
export async function fetchOrderStatus(storeId, orderId) {
  if (!storeId || !orderId) return null;
  const snap = await getDoc(doc(db, "publicStores", storeId, "orderStatus", orderId));
  if (!snap.exists()) return null;
  return snap.data();
}
