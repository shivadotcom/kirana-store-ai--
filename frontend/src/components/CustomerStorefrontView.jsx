import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Store,
  Search,
  Mic,
  MicOff,
  ShoppingCart,
  Plus,
  Minus,
  MapPin,
  Truck,
  MessageSquare,
  Copy,
  Check,
  X,
  AlertCircle,
  Clock,
  User,
  LogOut,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Bell,
  PauseCircle,
} from "lucide-react";
import { signOut } from "firebase/auth";
import { customerAuth } from "../firebase";
import {
  loadPublicStorefront,
  submitIncomingOrder,
  fetchOrderStatus,
  allocateSequentialOrderId,
} from "../utils/firestoreSync";
import { formatINR } from "../utils/calculator";
import {
  generateOrderId,
  haversineDistanceMeters,
  formatDistance,
  buildGoogleMapsPinUrl,
  saveLocalDelivery,
  readLocalDeliveries,
} from "../utils/deliveryHelper";
import {
  VOICE_LANGUAGES,
  matchesKiranaQuery,
  pickBestVoiceTranscript,
} from "../utils/kiranaSearch";
import ProductPhotoSlider from "./ProductPhotoSlider";
import CustomerAuthModal from "./CustomerAuthModal";
import CustomerProfileModal from "./CustomerProfileModal";

const CUSTOMER_STORAGE_KEY = "kiranastock_customer_profile_v1";
const CUSTOMER_ORDERS_KEY = "kiranastock_customer_orders_v1";
const RESTOCK_ALERTS_KEY = "kiranastock_restock_alerts_v1";
const SMALL_ORDER_DELIVERY_FEE = 30;
const SMALL_ORDER_HANDLING_FEE = 5;

function loadSavedCustomer() {
  try {
    const raw = localStorage.getItem(CUSTOMER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveCustomerProfile(profile) {
  try {
    if (profile) {
      localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(profile));
    } else {
      localStorage.removeItem(CUSTOMER_STORAGE_KEY);
    }
  } catch {}
}

function loadSavedOrders(storeId) {
  try {
    const raw = localStorage.getItem(CUSTOMER_ORDERS_KEY);
    const all = raw ? JSON.parse(raw) : {};
    return Array.isArray(all[storeId]) ? all[storeId] : [];
  } catch {
    return [];
  }
}

function saveCustomerOrder(storeId, order) {
  try {
    const raw = localStorage.getItem(CUSTOMER_ORDERS_KEY);
    const all = raw ? JSON.parse(raw) : {};
    const existing = Array.isArray(all[storeId]) ? all[storeId] : [];
    all[storeId] = [order, ...existing].slice(0, 30);
    localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(all));
    return all[storeId];
  } catch {
    return [order];
  }
}

export default function CustomerStorefrontView({ storeId, onGoHome }) {
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState(
    () => new URLSearchParams(window.location.search).get("q") || ""
  );
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cart, setCart] = useState({}); // { itemId: qty }

  // Voice search state
  const [isListening, setIsListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");
  const [voiceLang, setVoiceLang] = useState(() => {
    try {
      return localStorage.getItem("kiranastock_voice_lang") || "en-IN";
    } catch {
      return "en-IN";
    }
  });
  const recognitionRef = useRef(null);

  // Product photo lightbox state: { item, photos, index }
  const [photoPreview, setPhotoPreview] = useState(null);

  // Customer auth & profile state
  const [customerProfile, setCustomerProfile] = useState(() => loadSavedCustomer());
  const [authOpen, setAuthOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [customerOrders, setCustomerOrders] = useState(() => loadSavedOrders(storeId));

  // Customer GPS location pin for distance verification
  const [customerLat, setCustomerLat] = useState(() => loadSavedCustomer()?.lat ?? null);
  const [customerLng, setCustomerLng] = useState(() => loadSavedCustomer()?.lng ?? null);
  const [locatingCustomer, setLocatingCustomer] = useState(false);
  const [locationNote, setLocationNote] = useState("");
  const [lastPlacedOrderId, setLastPlacedOrderId] = useState("");
  const [pickupMode, setPickupMode] = useState(false);
  const [notifyAlerts, setNotifyAlerts] = useState(() => {
    try {
      const raw = localStorage.getItem(RESTOCK_ALERTS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Checkout sheet state
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState(() => loadSavedCustomer()?.name || "");
  const [customerPhone, setCustomerPhone] = useState(() => loadSavedCustomer()?.phone || "");
  const [customerAddress, setCustomerAddress] = useState(
    () => loadSavedCustomer()?.address || ""
  );
  const [paymentPref, setPaymentPref] = useState("UPI on Delivery");
  const [copiedOrder, setCopiedOrder] = useState(false);

  const itemsGridRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function fetchStore() {
      setLoading(true);
      setError("");
      try {
        const data = await loadPublicStorefront(storeId);
        if (!active) return;
        if (!data) {
          setError("This kirana storefront was not found or has not published its catalog yet.");
        } else {
          setStore(data);
        }
      } catch (err) {
        if (!active) return;
        console.error("Failed to load public storefront:", err);
        setError(
          "Could not load storefront. If you are the shop owner, ensure publicStores read rule is published in Firebase."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchStore();
    return () => {
      active = false;
    };
  }, [storeId]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  // Sync live order statuses (Delivered / Cancelled + Reason / Payment Collected)
  // into customer's "My Orders" history from both local store cache and Firestore orderStatus mirror.
  useEffect(() => {
    if (!storeId || customerOrders.length === 0) return;
    let active = true;

    async function syncStatuses() {
      const localShopOrders = readLocalDeliveries(storeId);
      const localById = new Map();
      localShopOrders.forEach((o) => {
        if (o?.orderId || o?.id) localById.set(o.orderId || o.id, o);
      });

      const merged = await Promise.all(
        customerOrders.map(async (custOrder) => {
          const oid = custOrder.orderId || custOrder.id;
          let latest = { ...custOrder };

          const localMatch = localById.get(oid);
          if (localMatch) {
            latest = {
              ...latest,
              status: localMatch.status || latest.status,
              paymentStatus: localMatch.paymentStatus || latest.paymentStatus,
              deliveredAt: localMatch.deliveredAt ?? latest.deliveredAt,
              cancelledAt: localMatch.cancelledAt ?? latest.cancelledAt,
              cancelReason: localMatch.cancelReason ?? latest.cancelReason,
              cancelledBy: localMatch.cancelledBy ?? latest.cancelledBy,
              cancelNote: localMatch.cancelNote ?? latest.cancelNote,
              isPartial: localMatch.isPartial ?? latest.isPartial,
              unavailableItems: localMatch.unavailableItems ?? latest.unavailableItems,
              originalGrandTotal: localMatch.originalGrandTotal ?? latest.originalGrandTotal,
              subtotal: localMatch.subtotal ?? latest.subtotal,
              deliveryFee: localMatch.deliveryFee ?? latest.deliveryFee,
              handlingFee: localMatch.handlingFee ?? latest.handlingFee,
              grandTotal: localMatch.grandTotal ?? latest.grandTotal,
            };
          }

          // Cross-device check via non-PII public orderStatus/{orderId} mirror
          if (oid && (String(oid).startsWith("KS-") || String(oid).startsWith("ON-"))) {
            try {
              const cloudStatus = await fetchOrderStatus(storeId, oid);
              if (cloudStatus) {
                latest = {
                  ...latest,
                  status: cloudStatus.status || latest.status,
                  paymentStatus: cloudStatus.paymentStatus || latest.paymentStatus,
                  deliveredAt: cloudStatus.deliveredAt ?? latest.deliveredAt,
                  cancelledAt: cloudStatus.cancelledAt ?? latest.cancelledAt,
                  cancelReason: cloudStatus.cancelReason ?? latest.cancelReason,
                  cancelledBy: cloudStatus.cancelledBy ?? latest.cancelledBy,
                  cancelNote: cloudStatus.cancelNote ?? latest.cancelNote,
                  isPartial: cloudStatus.isPartial ?? latest.isPartial,
                  unavailableItems: cloudStatus.unavailableItems ?? latest.unavailableItems,
                  originalGrandTotal: cloudStatus.originalGrandTotal ?? latest.originalGrandTotal,
                  subtotal: cloudStatus.subtotal ?? latest.subtotal,
                  deliveryFee: cloudStatus.deliveryFee ?? latest.deliveryFee,
                  handlingFee: cloudStatus.handlingFee ?? latest.handlingFee,
                  grandTotal: cloudStatus.grandTotal ?? latest.grandTotal,
                };
              }
            } catch {
              // Offline or rule not yet published
            }
          }
          return latest;
        })
      );

      if (!active) return;
      const changed = JSON.stringify(merged) !== JSON.stringify(customerOrders);
      if (changed) {
        setCustomerOrders(merged);
        try {
          const raw = localStorage.getItem(CUSTOMER_ORDERS_KEY);
          const all = raw ? JSON.parse(raw) : {};
          all[storeId] = merged;
          localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(all));
        } catch {}
      }
    }

    syncStatuses();
    return () => {
      active = false;
    };
  }, [profileOpen, storeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCustomerAuthenticated = (profile) => {
    setCustomerProfile(profile);
    saveCustomerProfile(profile);
    if (profile.name) setCustomerName(profile.name);
    if (profile.phone) setCustomerPhone(profile.phone);
    if (profile.address) setCustomerAddress(profile.address);
    if (profile.lat !== undefined && profile.lat !== null) setCustomerLat(profile.lat);
    if (profile.lng !== undefined && profile.lng !== null) setCustomerLng(profile.lng);
  };

  const handleCustomerLogout = async () => {
    try {
      await signOut(customerAuth);
    } catch {}
    setCustomerProfile(null);
    saveCustomerProfile(null);
  };

  // Persist address/phone tweaks for returning customers
  useEffect(() => {
    if (!customerProfile) return;
    const next = {
      ...customerProfile,
      name: customerName || customerProfile.name,
      phone: customerPhone || customerProfile.phone,
      address: customerAddress || customerProfile.address,
    };
    saveCustomerProfile(next);
  }, [customerName, customerPhone, customerAddress]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCycleVoiceLang = (nextCode) => {
    setVoiceLang(nextCode);
    try {
      localStorage.setItem("kiranastock_voice_lang", nextCode);
    } catch {}
    const langObj = VOICE_LANGUAGES.find((l) => l.code === nextCode);
    setVoiceMessage(`Voice language: ${langObj?.label || nextCode}`);
  };

  const handleVoiceSearch = () => {
    setVoiceMessage("");
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceMessage("Voice search is not supported in this browser. Try Chrome on Android.");
      return;
    }

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = voiceLang || "en-IN";
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;
      recognitionRef.current = recognition;

      recognition.onstart = () => {
        setIsListening(true);
        const langObj = VOICE_LANGUAGES.find((l) => l.code === voiceLang);
        setVoiceMessage(
          `Listening (${langObj?.short || "EN"})… say item (e.g. "sarso tel", "amul doodh", "cheeni")`
        );
      };
      recognition.onresult = (event) => {
        const result = event.results?.[event.results.length - 1];
        if (!result) return;

        // Live preview while user is still speaking
        if (!result.isFinal) {
          const interim = result[0]?.transcript || "";
          if (interim) setVoiceMessage(`Hearing: "${interim}"`);
          return;
        }

        // Collect Google Speech's top 3 alternatives and pick the one matching real shop items
        const alternatives = [];
        for (let i = 0; i < result.length; i += 1) {
          if (result[i]?.transcript) alternatives.push(result[i].transcript);
        }
        const best = pickBestVoiceTranscript(alternatives, items);
        if (best) {
          setSearch(best);
          setSelectedCategory("All");
          const matchCount = items.filter((it) => matchesKiranaQuery(it, best)).length;
          setVoiceMessage(
            matchCount > 0
              ? `Found ${matchCount} item${matchCount === 1 ? "" : "s"} for "${best}"`
              : `No match for "${best}" — try switching voice language (EN / हिं / ગુ)`
          );
        }
      };
      recognition.onerror = (event) => {
        if (event.error === "not-allowed") {
          setVoiceMessage("Microphone permission denied. Allow mic access to use voice search.");
        } else {
          setVoiceMessage("Could not hear clearly. Tap mic and try again.");
        }
        setIsListening(false);
      };
      recognition.onend = () => {
        setIsListening(false);
      };
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceMessage("Could not start voice search. Please type instead.");
    }
  };

  const items = store?.items || [];
  const categories = useMemo(() => {
    const set = new Set(items.map((i) => i.category || "General"));
    return ["All", ...Array.from(set)];
  }, [items]);

  const hideOutOfStockOnline = Boolean(store?.hideOutOfStockOnline);
  const storeClosedEnabled = Boolean(store?.storeClosedEnabled);
  const storeClosedMessage = store?.storeClosedMessage || "Shop is temporarily closed for deliveries.";
  const storeReopenNote = store?.storeReopenNote || "";

  const handleToggleNotify = (item) => {
    setNotifyAlerts((prev) => {
      const next = { ...prev, [item.id]: true };
      try {
        localStorage.setItem(RESTOCK_ALERTS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const buildRestockAlertWhatsAppUrl = (item) => {
    const cleanPhone = String(store?.phone || "").replace(/[^0-9]/g, "");
    const intl = cleanPhone ? (cleanPhone.startsWith("91") ? cleanPhone : `91${cleanPhone}`) : "";
    const msg = `Hi *${store?.storeName || "Kirana Store"}*, please notify me when *${item.name}* is back in stock. Thanks!`;
    return intl
      ? `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (hideOutOfStockOnline && !item.inStock) {
        return false;
      }
      if (selectedCategory !== "All" && (item.category || "General") !== selectedCategory) {
        return false;
      }
      if (search.trim() && !matchesKiranaQuery(item, search)) {
        return false;
      }
      return true;
    });
  }, [items, selectedCategory, search, hideOutOfStockOnline]);

  const cartItems = useMemo(() => {
    return items
      .filter((i) => (cart[i.id] || 0) > 0)
      .map((i) => ({ ...i, qty: cart[i.id] }));
  }, [items, cart]);

  const cartSubtotal = cartItems.reduce((sum, i) => sum + i.sellingPrice * i.qty, 0);
  const cartCount = cartItems.reduce((sum, i) => sum + i.qty, 0);

  const freeDeliveryEnabled = store?.freeDeliveryEnabled ?? true;
  const freeRadius = Number(store?.freeDeliveryRadiusMeters ?? 500);
  const freeMin = Number(store?.freeDeliveryMinAmount ?? 200);
  const deliveryTimeMinutes = Number(store?.deliveryTimeMinutes ?? 15);
  const smallOrderDeliveryFee = Number(store?.smallOrderDeliveryFee ?? SMALL_ORDER_DELIVERY_FEE);
  const smallOrderHandlingFee = Number(store?.smallOrderHandlingFee ?? SMALL_ORDER_HANDLING_FEE);
  const unlockedFreeDelivery = freeDeliveryEnabled && cartSubtotal >= freeMin;

  const distanceMeters = useMemo(() => {
    if (
      customerLat === null ||
      customerLng === null ||
      store?.storeLat === null ||
      store?.storeLat === undefined ||
      store?.storeLng === null ||
      store?.storeLng === undefined
    ) {
      return null;
    }
    return haversineDistanceMeters(store.storeLat, store.storeLng, customerLat, customerLng);
  }, [customerLat, customerLng, store?.storeLat, store?.storeLng]);

  const outsideDeliveryZone = distanceMeters !== null && distanceMeters > freeRadius;

  const needsSmallOrderFee = !pickupMode && cartCount > 0 && cartSubtotal < freeMin;
  const deliveryFee = needsSmallOrderFee ? smallOrderDeliveryFee : 0;
  const handlingFee = needsSmallOrderFee ? smallOrderHandlingFee : 0;
  const totalExtraFee = deliveryFee + handlingFee;
  const grandTotal = cartSubtotal + totalExtraFee;
  const amountToUnlockFree = Math.max(0, freeMin - cartSubtotal);
  const progressPct = freeMin > 0 ? Math.min(100, Math.round((cartSubtotal / freeMin) * 100)) : 100;

  const updateCart = (itemId, delta) => {
    if (store?.storeClosedEnabled) return;
    const itemRef = items.find((i) => i.id === itemId);
    const maxAllowed =
      itemRef && typeof itemRef.sellableStock === "number"
        ? itemRef.sellableStock
        : Infinity;
    setCart((prev) => {
      const nextQty = Math.max(0, Math.min(maxAllowed, (prev[itemId] || 0) + delta));
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: nextQty };
    });
  };

  const handleShopMore = () => {
    setCheckoutOpen(false);
    if (itemsGridRef.current) {
      itemsGridRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleShareCustomerLocation = () => {
    if (!navigator.geolocation) {
      setLocationNote("Location check not supported on this browser.");
      return;
    }
    setLocatingCustomer(true);
    setLocationNote("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setCustomerLat(lat);
        setCustomerLng(lng);
        setLocatingCustomer(false);
        setLocationNote("Location pin attached for faster delivery.");
      },
      () => {
        setLocatingCustomer(false);
        setLocationNote("Location permission denied. Delivery boy will use your typed address.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const buildOrderMessage = (orderIdForMsg = "") => {
    const verificationLine = customerProfile
      ? customerProfile.verified
        ? `✅ *Verified Customer* (${customerProfile.provider})`
        : `📱 *Returning Customer* (${customerProfile.provider})`
      : `👤 *Guest Order*`;

    const mapsPin =
      customerLat !== null && customerLng !== null
        ? buildGoogleMapsPinUrl(customerLat, customerLng)
        : "";

    const lines = [
      `🛒 *New Kirana Order${orderIdForMsg ? ` #${orderIdForMsg}` : ""}*`,
      `To: *${store?.storeName || "Kirana Store"}*`,
      `⏱ Committed Delivery: *${deliveryTimeMinutes} min*`,
      verificationLine,
      ``,
      `*Items:*`,
      ...cartItems.map(
        (item, idx) =>
          `${idx + 1}. ${item.name} × ${item.qty} ${item.unit} = ${formatINR(
            item.sellingPrice * item.qty
          )}`
      ),
      ``,
      `Items Subtotal: ${formatINR(cartSubtotal)}`,
      deliveryFee > 0
        ? `Delivery Charge (< ₹${freeMin}): ${formatINR(deliveryFee)}`
        : `Delivery Charge: FREE (₹0)`,
      handlingFee > 0
        ? `Handling Fee (< ₹${freeMin}): ${formatINR(handlingFee)}`
        : `Handling Fee: ₹0`,
      `*Grand Total: ${formatINR(grandTotal)}*`,
      ``,
      unlockedFreeDelivery
        ? `🚚 *Delivery:* FREE ${freeRadius}m Delivery (₹0 extra charge)`
        : pickupMode
          ? `🏪 *Order Type:* Store Pickup (₹0 delivery fee)`
          : `🚚 *Delivery:* Local Delivery (below ₹${freeMin} fee applied)`,
      distanceMeters !== null
        ? `📏 *Distance from Store:* ${formatDistance(distanceMeters)}${outsideDeliveryZone ? " (Outside Zone)" : ""}`
        : "",
      `💳 *Payment:* ${paymentPref}`,
      customerName ? `👤 *Customer:* ${customerName}` : "",
      customerPhone ? `📞 *Phone:* ${customerPhone}` : "",
      customerAddress ? `📍 *Address (within ${freeRadius}m):* ${customerAddress}` : "",
      mapsPin ? `🗺️ *Location Pin:* ${mapsPin}` : "",
    ].filter(Boolean);

    return lines.join("\n");
  };

  const handleCopyOrder = async () => {
    const order = await recordOrderSnapshot();
    try {
      await navigator.clipboard.writeText(buildOrderMessage(order?.orderId || ""));
      setCopiedOrder(true);
      setTimeout(() => setCopiedOrder(false), 2000);
    } catch (_) {}
  };

  const recordOrderSnapshot = async () => {
    if (store?.storeClosedEnabled || cartItems.length === 0) return null;
    const orderId = await allocateSequentialOrderId(storeId, "ON");
    const orderedAt = new Date().toISOString();
    const dueAt = new Date(Date.now() + deliveryTimeMinutes * 60000).toISOString();

    const order = {
      id: orderId,
      orderId,
      createdAt: orderedAt,
      orderedAt,
      dueAt,
      committedMinutes: deliveryTimeMinutes,
      deliveredAt: null,
      status: "new",
      paymentStatus: "pending",
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim(),
      customerEmail: customerProfile?.email || "",
      customerProvider: customerProfile?.provider || "Guest",
      customerVerified: Boolean(customerProfile?.verified),
      customerLat,
      customerLng,
      distanceMeters,
      items: cartItems.map((i) => ({
        id: i.id,
        name: i.name,
        qty: i.qty,
        sellingPrice: i.sellingPrice,
        unit: i.unit,
      })),
      subtotal: cartSubtotal,
      deliveryFee,
      handlingFee,
      grandTotal,
      paymentPref,
    };

    const updated = saveCustomerOrder(storeId, order);
    setCustomerOrders(updated);
    saveLocalDelivery(storeId, order);
    setLastPlacedOrderId(orderId);

    // Sync live to shop owner's Delivery Dashboard in Firestore
    submitIncomingOrder(storeId, order).catch(() => {});
    return order;
  };

  const handleReorder = (order) => {
    const nextCart = {};
    (order.items || []).forEach((item) => {
      if (item.id && item.qty > 0) {
        nextCart[item.id] = item.qty;
      }
    });
    setCart(nextCart);
    setCheckoutOpen(true);
  };

  const cleanStorePhone = String(store?.phone || "").replace(/[^0-9]/g, "");
  const intlStorePhone = cleanStorePhone
    ? cleanStorePhone.startsWith("91")
      ? cleanStorePhone
      : `91${cleanStorePhone}`
    : "";
  const whatsappUrl = intlStorePhone
    ? `https://wa.me/${intlStorePhone}?text=${encodeURIComponent(buildOrderMessage())}`
    : `https://wa.me/?text=${encodeURIComponent(buildOrderMessage())}`;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans">
        <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md mb-3 animate-pulse">
          <Store className="w-6 h-6" />
        </div>
        <div className="text-sm font-bold text-slate-900">Loading neighborhood kirana store...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-6 text-center space-y-3 shadow-lg">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">Storefront Unavailable</h2>
          <p className="text-xs text-slate-600 leading-relaxed">{error}</p>
          {onGoHome && (
            <button
              onClick={onGoHome}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              Go to KiranaStock AI
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-36 overflow-x-hidden">
      {/* Sticky Mobile Storefront Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-2xs">
        <div className="max-w-3xl mx-auto px-3.5 sm:px-4 py-3 space-y-2.5">
          {/* Top Row: Store info + Login button + 15 Min badge */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-black text-slate-900 truncate">
                  {store.storeName}
                </h1>
                {store.address && (
                  <div className="flex items-center gap-1 text-[11px] text-slate-500 truncate">
                    <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span className="truncate">{store.address}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {customerProfile ? (
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold max-w-[116px] cursor-pointer"
                  title="View Profile & Orders"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">
                    {customerProfile.name?.split(" ")[0] || "Account"}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span>Login</span>
                </button>
              )}
              {storeClosedEnabled ? (
                <span className="inline-flex px-2 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 items-center gap-1">
                  <PauseCircle className="w-3 h-3 shrink-0" />
                  <span>Closed</span>
                </span>
              ) : (
                <span className="hidden xs:inline-flex px-2 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 items-center gap-1">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>{deliveryTimeMinutes} Min</span>
                </span>
              )}
            </div>
          </div>

          {/* Shop Closed / Vacation Mode Banner */}
          {storeClosedEnabled && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 text-amber-950 px-3 py-2.5 flex items-start gap-2 text-[11px] sm:text-xs">
              <PauseCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="min-w-0 leading-snug">
                <div className="font-bold">{storeClosedMessage}</div>
                {storeReopenNote && (
                  <div className="text-amber-800 font-medium mt-0.5">{storeReopenNote}</div>
                )}
              </div>
            </div>
          )}

          {/* Free 500m Delivery Banner */}
          {freeDeliveryEnabled && !storeClosedEnabled && (
            <div className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-3 py-2 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
              <div className="flex items-center gap-2 font-bold min-w-0 leading-snug">
                <Truck className="w-4 h-4 shrink-0" />
                <span>
                  FREE {freeRadius}m Delivery on ₹{freeMin}+{" "}
                  <span className="font-medium text-emerald-100">
                    (below ₹{freeMin}: ₹{smallOrderDeliveryFee} delivery + ₹{smallOrderHandlingFee} handling)
                  </span>
                </span>
              </div>
            </div>
          )}

          {/* Search Bar with Voice Language Selector + Smart Mic */}
          <div className="space-y-1.5">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search milk, doodh, sarso tel, cheeni..."
                className="w-full min-w-0 pl-9 pr-32 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 flex items-center justify-center cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <select
                  value={voiceLang}
                  onChange={(e) => handleCycleVoiceLang(e.target.value)}
                  aria-label="Voice search language"
                  className="h-8 px-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[10px] font-bold text-slate-700 cursor-pointer focus:outline-none"
                >
                  {VOICE_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.short}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  aria-label="Voice search"
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                    isListening
                      ? "bg-rose-600 text-white ring-2 ring-rose-300 animate-pulse"
                      : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {voiceMessage && (
              <div
                className={`text-[11px] font-medium px-1 flex items-center gap-1 ${
                  isListening ? "text-rose-600" : "text-emerald-700"
                }`}
              >
                <Mic className="w-3 h-3 shrink-0" />
                <span>{voiceMessage}</span>
              </div>
            )}
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  selectedCategory === cat
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Product Grid */}
      <main ref={itemsGridRef} className="max-w-3xl mx-auto px-3.5 sm:px-4 pt-4 scroll-mt-48">
        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
            <div className="text-xs text-slate-500">No matching items found.</div>
            {(search || selectedCategory !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedCategory("All");
                  setVoiceMessage("");
                }}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold cursor-pointer"
              >
                Show All Items
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredItems.map((item) => {
              const qty = cart[item.id] || 0;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-2.5 sm:p-3 shadow-2xs flex items-center gap-3 min-w-0"
                >
                  {/* Single Compact Real Photo Slider (Front + Swipe/Arrow to Back Panel) */}
                  <ProductPhotoSlider
                    item={item}
                    onOpenLightbox={(payload) => setPhotoPreview(payload)}
                  />

                  {/* Product Info + Add/Stepper */}
                  <div className="min-w-0 flex-1 flex flex-col justify-between gap-2 self-stretch py-0.5">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                        {item.category}
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug mt-0.5 line-clamp-2 break-words">
                        {item.name}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="min-w-0">
                        <div className="flex items-baseline flex-wrap gap-x-1">
                          <span className="text-sm sm:text-base font-black text-slate-900">
                            {formatINR(item.sellingPrice)}
                          </span>
                          <span className="text-[10px] text-slate-400">/ {item.unit}</span>
                        </div>
                        {!item.inStock ? (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[10px] font-bold">
                            Out of Stock
                          </span>
                        ) : (
                          typeof item.sellableStock === "number" &&
                          item.sellableStock > 0 &&
                          item.sellableStock <= 5 && (
                            <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-bold">
                              Only {item.sellableStock} left
                            </span>
                          )
                        )}
                      </div>

                      {storeClosedEnabled ? (
                        <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-[10px] font-bold">
                          Orders Paused
                        </span>
                      ) : item.inStock ? (
                        <div className="shrink-0">
                          {qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => updateCart(item.id, 1)}
                              className="min-h-[38px] px-3.5 rounded-xl border border-emerald-600 text-emerald-700 hover:bg-emerald-50 active:scale-[0.97] text-xs font-black cursor-pointer transition-all"
                            >
                              + ADD
                            </button>
                          ) : (
                            <div className="flex items-center rounded-xl bg-emerald-600 text-white overflow-hidden shadow-xs">
                              <button
                                type="button"
                                onClick={() => updateCart(item.id, -1)}
                                className="w-8 h-9 flex items-center justify-center hover:bg-emerald-700 cursor-pointer"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-6 text-center text-xs font-black">{qty}</span>
                              <button
                                type="button"
                                onClick={() => updateCart(item.id, 1)}
                                className="w-8 h-9 flex items-center justify-center hover:bg-emerald-700 cursor-pointer"
                                aria-label="Increase quantity"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="shrink-0 flex flex-col items-end gap-1">
                          {notifyAlerts[item.id] ? (
                            <a
                              href={buildRestockAlertWhatsAppUrl(item)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[34px] px-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold inline-flex items-center gap-1"
                            >
                              <Check className="w-3 h-3 shrink-0" />
                              <span>Alert Set • Ask</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleNotify(item)}
                              className="min-h-[34px] px-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Bell className="w-3 h-3 shrink-0" />
                              <span>Notify Me</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Sticky Bottom Cart Bar (or Paused Strip when Shop is Closed) */}
      {storeClosedEnabled ? (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-amber-50 border-t border-amber-300 shadow-[0_-6px_24px_rgba(15,23,42,0.08)] px-3.5 sm:px-4 py-3">
          <div className="max-w-3xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-amber-950 font-bold min-w-0">
              <PauseCircle className="w-4 h-4 text-amber-700 shrink-0" />
              <span className="truncate">
                Online orders are paused
                {storeReopenNote ? ` • ${storeReopenNote}` : ""}
              </span>
            </div>
            {intlStorePhone && (
              <a
                href={`https://wa.me/${intlStorePhone}?text=${encodeURIComponent(
                  `Hi ${store?.storeName || ""}, when will orders reopen?`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Message Shop</span>
              </a>
            )}
          </div>
        </div>
      ) : (
        cartCount > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-6px_24px_rgba(15,23,42,0.12)] px-3.5 sm:px-4 py-3">
          <div className="max-w-3xl mx-auto space-y-2">
            {freeDeliveryEnabled && (
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  {unlockedFreeDelivery ? (
                    <span className="text-emerald-700">
                      ✅ FREE Delivery &amp; ₹0 Handling Unlocked!
                    </span>
                  ) : (
                    <span className="text-amber-700 truncate">
                      Add {formatINR(amountToUnlockFree)} more to save ₹{smallOrderDeliveryFee + smallOrderHandlingFee} (₹{smallOrderDeliveryFee} delivery + ₹{smallOrderHandlingFee} handling)
                    </span>
                  )}
                  <span className="text-[10px] text-slate-500 shrink-0">
                    {progressPct}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      unlockedFreeDelivery ? "bg-emerald-600" : "bg-amber-500"
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              {!unlockedFreeDelivery && (
                <button
                  type="button"
                  onClick={handleShopMore}
                  className="min-h-[46px] px-3 rounded-2xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs shrink-0 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Shop More</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="flex-1 min-h-[46px] px-4 rounded-2xl bg-[#047857] hover:bg-[#065f46] active:scale-[0.99] text-white font-bold text-xs sm:text-sm flex items-center justify-between shadow-md cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <ShoppingCart className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {cartCount} item{cartCount > 1 ? "s" : ""} • {formatINR(grandTotal)}
                    {needsSmallOrderFee && (
                      <span className="hidden sm:inline font-medium text-emerald-100">
                        {" "}
                        (incl. fees)
                      </span>
                    )}
                  </span>
                </div>
                <span className="shrink-0 ml-2">View Cart →</span>
              </button>
            </div>
          </div>
        </div>
        )
      )}

      {/* Checkout / Cart Sheet */}
      {checkoutOpen && !storeClosedEnabled && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
            <div className="p-4 sm:p-5 bg-emerald-700 text-white flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-bold truncate">Your Cart • {store.storeName}</h2>
                <p className="text-[11px] text-emerald-100">
                  {unlockedFreeDelivery
                    ? `FREE ${freeRadius}m Delivery • ₹0 Extra Charge`
                    : `Add ${formatINR(amountToUnlockFree)} more to waive ₹35 fees`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Close cart"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto text-xs">
              {/* Itemized Cart with inline steppers + Shop More */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">
                    Items in Cart ({cartCount})
                  </span>
                  <button
                    type="button"
                    onClick={handleShopMore}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[11px] cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>+ Shop More</span>
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-40 overflow-y-auto">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 flex items-center justify-between gap-2 bg-white"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-900 truncate">{item.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {formatINR(item.sellingPrice)} × {item.qty} ={" "}
                          <span className="font-bold text-slate-800">
                            {formatINR(item.sellingPrice * item.qty)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center rounded-lg bg-emerald-600 text-white shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCart(item.id, -1)}
                          className="w-7 h-7 flex items-center justify-center cursor-pointer"
                          aria-label="Remove one"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center font-bold text-[11px]">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCart(item.id, 1)}
                          className="w-7 h-7 flex items-center justify-center cursor-pointer"
                          aria-label="Add one"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Customer Login Status / Prompt */}
              {customerProfile ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-emerald-900 truncate">
                        Signed in as {customerProfile.name}
                      </div>
                      <div className="text-[10px] text-emerald-700 truncate">
                        {customerProfile.provider}
                        {customerProfile.verified ? " • Verified" : " • Saved on device"}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCustomerLogout}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-emerald-200 text-slate-600 text-[10px] font-bold shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Switch</span>
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-amber-950">Faster Repeat Orders</div>
                    <div className="text-[11px] text-amber-800">
                      Sign in with Google or Email to save address.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAuthOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    Login
                  </button>
                </div>
              )}

              {/* Delivery Details */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Your Name *</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g., Rahul Sharma"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Phone / WhatsApp *</label>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    House / Flat / Landmark (within {freeRadius}m)
                  </label>
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="e.g., House 14, Block B, Near Park"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                {/* Free GPS Distance Check & Map Pin */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Verify Distance &amp; Pin</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleShareCustomerLocation}
                      disabled={locatingCustomer}
                      className="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-700 text-[10px] font-bold hover:bg-emerald-50 cursor-pointer disabled:opacity-60"
                    >
                      {locatingCustomer ? "Checking..." : customerLat !== null ? "Update Pin" : "Use My Location"}
                    </button>
                  </div>
                  {distanceMeters !== null && (
                    <div
                      className={`p-2 rounded-lg text-[11px] font-bold space-y-1.5 ${
                        outsideDeliveryZone
                          ? "bg-rose-50 border border-rose-200 text-rose-800"
                          : "bg-emerald-50 border border-emerald-200 text-emerald-800"
                      }`}
                    >
                      <div>
                        {outsideDeliveryZone
                          ? `⚠️ Non-Serviceable Area: ${formatDistance(distanceMeters)} away (we deliver within ${freeRadius}m).`
                          : `✅ ${formatDistance(distanceMeters)} from store — inside ${freeRadius}m delivery zone`}
                      </div>
                      {outsideDeliveryZone && (
                        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pickupMode}
                            onChange={(e) => setPickupMode(e.target.checked)}
                            className="rounded border-rose-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span>Switch to Store Pickup instead (₹0 delivery fee)</span>
                        </label>
                      )}
                    </div>
                  )}
                  {locationNote && (
                    <div className="text-[10px] text-slate-500">{locationNote}</div>
                  )}
                </div>

                {lastPlacedOrderId && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-semibold">
                    Order <strong>#{lastPlacedOrderId}</strong> sent to dashboard! Track it under your Profile → Orders.
                  </div>
                )}
              </div>

              {/* Payment Preference */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Preference</label>
                <div className="grid grid-cols-2 gap-2">
                  {["UPI on Delivery", "Cash on Delivery"].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentPref(mode)}
                      className={`py-2 px-3 rounded-xl border font-bold cursor-pointer ${
                        paymentPref === mode
                          ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transparent Bill Breakdown */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Items Total ({cartCount} items)</span>
                  <span className="font-semibold text-slate-900">{formatINR(cartSubtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Delivery Charge</span>
                  {deliveryFee > 0 ? (
                    <span className="font-semibold text-amber-700">{formatINR(deliveryFee)}</span>
                  ) : (
                    <span className="font-bold text-emerald-700">FREE</span>
                  )}
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Handling Fee</span>
                  {handlingFee > 0 ? (
                    <span className="font-semibold text-amber-700">{formatINR(handlingFee)}</span>
                  ) : (
                    <span className="font-bold text-emerald-700">₹0</span>
                  )}
                </div>
                <div className="pt-1.5 mt-1 border-t border-slate-200 flex items-center justify-between font-black">
                  <span className="text-slate-900">To Pay</span>
                  <span className="text-base text-emerald-700">{formatINR(grandTotal)}</span>
                </div>
                {needsSmallOrderFee && (
                  <button
                    type="button"
                    onClick={handleShopMore}
                    className="w-full mt-1.5 py-2 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-bold cursor-pointer"
                  >
                    + Add {formatINR(amountToUnlockFree)} more to save ₹{smallOrderDeliveryFee + smallOrderHandlingFee} in fees
                  </button>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyOrder}
                  className="flex-1 min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-slate-800 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedOrder ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Copied Order!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Order</span>
                    </>
                  )}
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={recordOrderSnapshot}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Send on WhatsApp (₹0)</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2-Photo Lightbox Preview */}
      {photoPreview && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPhotoPreview(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">
                  {photoPreview.item.name}
                </div>
                <div className="text-[11px] text-slate-500">
                  Photo {photoPreview.index + 1} of {photoPreview.photos.length} •{" "}
                  {photoPreview.photos[photoPreview.index].label}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPhotoPreview(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                aria-label="Close photo preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative bg-slate-50 aspect-square flex items-center justify-center">
              <img
                src={photoPreview.photos[photoPreview.index].src}
                alt={photoPreview.item.name}
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                onClick={() =>
                  setPhotoPreview((prev) => ({
                    ...prev,
                    index: (prev.index + prev.photos.length - 1) % prev.photos.length,
                  }))
                }
                className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 shadow-md flex items-center justify-center cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setPhotoPreview((prev) => ({
                    ...prev,
                    index: (prev.index + 1) % prev.photos.length,
                  }))
                }
                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 shadow-md flex items-center justify-center cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 flex items-center justify-between gap-2 bg-white">
              <div className="font-black text-base text-slate-900">
                {formatINR(photoPreview.item.sellingPrice)}
                <span className="text-[11px] font-medium text-slate-400">
                  {" "}
                  / {photoPreview.item.unit}
                </span>
              </div>
              {photoPreview.item.inStock && !storeClosedEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    updateCart(photoPreview.item.id, 1);
                    setPhotoPreview(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  + Add to Cart
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Customer Login Modal (Google / Email) */}
      <CustomerAuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        initialProfile={customerProfile}
        onAuthenticated={handleCustomerAuthenticated}
        storeName={store.storeName}
      />

      {/* Customer Profile & Order History Modal */}
      <CustomerProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        profile={customerProfile}
        onSaveProfile={handleCustomerAuthenticated}
        onLogout={handleCustomerLogout}
        orders={customerOrders}
        onReorder={handleReorder}
        storeName={store.storeName}
        storePhone={store.phone}
      />
    </div>
  );
}
