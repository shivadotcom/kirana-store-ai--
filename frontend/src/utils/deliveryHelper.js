// Quick-Commerce Delivery Helpers (₹0 API Cost)
// - Order ID generator (e.g. KS-482910)
// - Haversine GPS distance calculator (Store <-> Customer)
// - Google Maps free pin & turn-by-turn directions links
// - SLA On-Time / Delayed calculator
// - Post-delivery complaint / support WhatsApp link

export const LOCAL_DELIVERIES_KEY = "kiranastock_incoming_orders_v1";
export const LOCAL_COUNTERS_KEY = "kiranastock_order_seq_v1";

export function getDateStampYYMMDD(date = new Date()) {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}${mm}${dd}`;
}

export function formatSequentialId(prefix = "ON", dateStamp = getDateStampYYMMDD(), seq = 1) {
  return `${prefix}-${dateStamp}-${String(seq).padStart(3, "0")}`;
}

export function getNextLocalSequence(storeId = "local", prefix = "ON") {
  const dateStamp = getDateStampYYMMDD();
  const key = `${storeId}_${prefix}_${dateStamp}`;
  try {
    const raw = localStorage.getItem(LOCAL_COUNTERS_KEY);
    const all = raw ? JSON.parse(raw) : {};
    const next = (Number(all[key]) || 0) + 1;
    all[key] = next;
    localStorage.setItem(LOCAL_COUNTERS_KEY, JSON.stringify(all));
    return formatSequentialId(prefix, dateStamp, next);
  } catch {
    return formatSequentialId(prefix, dateStamp, 1);
  }
}

export function generateOrderId(storeId = "local", prefix = "ON") {
  return getNextLocalSequence(storeId, prefix);
}

export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const aLat = Number(lat1);
  const aLng = Number(lng1);
  const bLat = Number(lat2);
  const bLng = Number(lng2);
  if (![aLat, aLng, bLat, bLng].every((v) => Number.isFinite(v))) {
    return null;
  }
  const R = 6371000; // Earth radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const a =
    sinDLat * sinDLat +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function formatDistance(meters) {
  if (meters === null || meters === undefined || !Number.isFinite(Number(meters))) {
    return "";
  }
  const m = Math.round(Number(meters));
  if (m < 1000) return `${m}m`;
  return `${(m / 1000).toFixed(2)} km`;
}

export function buildGoogleMapsPinUrl(lat, lng) {
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return "";
  return `https://www.google.com/maps?q=${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;
}

export function buildGoogleMapsDirectionsUrl(lat, lng) {
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return "";
  return `https://www.google.com/maps/dir/?api=1&destination=${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;
}

export function buildGoogleMapsEmbedUrl(lat, lng, zoom = 16) {
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return "";
  return `https://maps.google.com/maps?q=${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}&z=${zoom}&output=embed`;
}

// Parse lat,lng from a pasted Google Maps link (e.g. ?q=21.17,72.83 or @21.17,72.83)
export function parseCoordsFromMapLink(input = "") {
  const s = String(input || "").trim();
  const match =
    s.match(/[?&](?:q|ll|query)=(-?\d{1,3}\.\d+),\s*(-?\d{1,3}\.\d+)/i) ||
    s.match(/@(-?\d{1,3}\.\d+),\s*(-?\d{1,3}\.\d+)/) ||
    s.match(/^(-?\d{1,3}\.\d+),\s*(-?\d{1,3}\.\d+)$/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}

export function formatFullAddress({
  addressTag = "",
  flatNo = "",
  area = "",
  landmark = "",
  pincode = "",
  deliveryNote = "",
  fallback = "",
} = {}) {
  const main = [flatNo, area].map((x) => String(x || "").trim()).filter(Boolean).join(", ");
  if (!main && !landmark && !pincode) return String(fallback || "").trim();
  const parts = [];
  if (main) parts.push(addressTag ? `[${addressTag}] ${main}` : main);
  if (landmark && String(landmark).trim()) parts.push(`Near ${String(landmark).trim()}`);
  if (pincode && String(pincode).trim()) parts.push(String(pincode).trim());
  if (deliveryNote && String(deliveryNote).trim()) parts.push(`Note: ${String(deliveryNote).trim()}`);
  return parts.join(" • ");
}

export function getOrderSlaInfo(order, nowMs = Date.now()) {
  const orderedMs = order?.orderedAt ? new Date(order.orderedAt).getTime() : nowMs;
  const committedMinutes = Number(order?.committedMinutes) || 15;
  const dueMs = order?.dueAt
    ? new Date(order.dueAt).getTime()
    : orderedMs + committedMinutes * 60000;

  if (order?.status === "cancelled") {
    return {
      state: "cancelled",
      label: "Cancelled",
      elapsedMinutes: Math.max(0, Math.round((nowMs - orderedMs) / 60000)),
      committedMinutes,
      delayedByMinutes: 0,
    };
  }

  if (order?.status === "delivered") {
    const deliveredMs = order?.deliveredAt ? new Date(order.deliveredAt).getTime() : nowMs;
    const elapsedMinutes = Math.max(1, Math.round((deliveredMs - orderedMs) / 60000));
    const delayedByMinutes = Math.max(0, Math.round((deliveredMs - dueMs) / 60000));
    const isDelayed = deliveredMs > dueMs;
    return {
      state: isDelayed ? "delivered_delayed" : "delivered_on_time",
      label: isDelayed
        ? `Delayed (+${delayedByMinutes}m)`
        : `On Time (${elapsedMinutes}m)`,
      elapsedMinutes,
      committedMinutes,
      delayedByMinutes,
      isDelayed,
    };
  }

  const remainingMinutes = Math.ceil((dueMs - nowMs) / 60000);
  const elapsedMinutes = Math.max(0, Math.round((nowMs - orderedMs) / 60000));
  if (remainingMinutes < 0) {
    return {
      state: "delayed",
      label: `DELAYED by ${Math.abs(remainingMinutes)}m`,
      elapsedMinutes,
      committedMinutes,
      delayedByMinutes: Math.abs(remainingMinutes),
      isDelayed: true,
    };
  }
  if (remainingMinutes <= Math.max(3, Math.floor(committedMinutes * 0.25))) {
    return {
      state: "warning",
      label: `${remainingMinutes}m left`,
      elapsedMinutes,
      committedMinutes,
      delayedByMinutes: 0,
      isDelayed: false,
    };
  }
  return {
    state: "on_track",
    label: `${remainingMinutes}m left`,
    elapsedMinutes,
    committedMinutes,
    delayedByMinutes: 0,
    isDelayed: false,
  };
}

export function buildSupportWhatsAppUrl(storePhone, storeName, order) {
  const cleanPhone = String(storePhone || "").replace(/[^0-9]/g, "");
  const intlPhone = cleanPhone
    ? cleanPhone.startsWith("91")
      ? cleanPhone
      : `91${cleanPhone}`
    : "";
  const orderId = order?.orderId || order?.id || "Order";
  const itemsList = (order?.items || [])
    .map((i) => `${i.name} × ${i.qty}`)
    .join(", ");
  const msg = [
    `🛠️ *Order Support / Issue*`,
    `To: *${storeName || "Kirana Store"}*`,
    `Order ID: *#${orderId}*`,
    itemsList ? `Items: ${itemsList}` : "",
    `Hi, I need help with my delivered order: `,
  ]
    .filter(Boolean)
    .join("\n");

  return intlPhone
    ? `https://wa.me/${intlPhone}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

export function readLocalDeliveries(storeId) {
  try {
    const raw = localStorage.getItem(LOCAL_DELIVERIES_KEY);
    const all = raw ? JSON.parse(raw) : {};
    return Array.isArray(all[storeId]) ? all[storeId] : [];
  } catch {
    return [];
  }
}

export function saveLocalDelivery(storeId, order) {
  try {
    const raw = localStorage.getItem(LOCAL_DELIVERIES_KEY);
    const all = raw ? JSON.parse(raw) : {};
    const existing = Array.isArray(all[storeId]) ? all[storeId] : [];
    const idx = existing.findIndex((o) => o.id === order.id);
    if (idx >= 0) {
      existing[idx] = { ...existing[idx], ...order };
      all[storeId] = existing;
    } else {
      all[storeId] = [order, ...existing].slice(0, 100);
    }
    localStorage.setItem(LOCAL_DELIVERIES_KEY, JSON.stringify(all));
    return all[storeId];
  } catch {
    return [order];
  }
}
