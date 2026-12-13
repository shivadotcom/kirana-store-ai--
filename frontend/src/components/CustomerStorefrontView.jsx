import React, { useState, useEffect, useMemo } from "react";
import {
  Store,
  Search,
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
} from "lucide-react";
import { loadPublicStorefront } from "../utils/firestoreSync";
import { formatINR } from "../utils/calculator";

export default function CustomerStorefrontView({ storeId, onGoHome }) {
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cart, setCart] = useState({}); // { itemId: qty }

  // Checkout sheet state
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [paymentPref, setPaymentPref] = useState("UPI on Delivery");
  const [copiedOrder, setCopiedOrder] = useState(false);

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

  const items = store?.items || [];
  const categories = useMemo(() => {
    const set = new Set(items.map((i) => i.category || "General"));
    return ["All", ...Array.from(set)];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== "All" && (item.category || "General") !== selectedCategory) {
        return false;
      }
      if (q && !item.name.toLowerCase().includes(q) && !(item.category || "").toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, selectedCategory, search]);

  const cartItems = useMemo(() => {
    return items
      .filter((i) => (cart[i.id] || 0) > 0)
      .map((i) => ({ ...i, qty: cart[i.id] }));
  }, [items, cart]);

  const cartTotal = cartItems.reduce((sum, i) => sum + i.sellingPrice * i.qty, 0);
  const cartCount = cartItems.reduce((sum, i) => sum + i.qty, 0);

  const freeDeliveryEnabled = store?.freeDeliveryEnabled ?? true;
  const freeRadius = Number(store?.freeDeliveryRadiusMeters ?? 500);
  const freeMin = Number(store?.freeDeliveryMinAmount ?? 200);
  const unlockedFreeDelivery = freeDeliveryEnabled && cartTotal >= freeMin;

  const updateCart = (itemId, delta) => {
    setCart((prev) => {
      const nextQty = Math.max(0, (prev[itemId] || 0) + delta);
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: nextQty };
    });
  };

  const buildOrderMessage = () => {
    const lines = [
      `🛒 *New ${freeRadius}m Kirana Order*`,
      `To: *${store?.storeName || "Kirana Store"}*`,
      ``,
      `*Items:*`,
      ...cartItems.map(
        (item, idx) =>
          `${idx + 1}. ${item.name} × ${item.qty} ${item.unit} = ${formatINR(item.sellingPrice * item.qty)}`
      ),
      ``,
      `*Total Bill: ${formatINR(cartTotal)}*`,
      unlockedFreeDelivery
        ? `🚲 *Delivery:* FREE ${freeRadius}m Delivery (₹0 fee)`
        : `🏪 *Order Type:* Store Pickup / Local Delivery`,
      `💳 *Payment:* ${paymentPref}`,
      customerName ? `👤 *Customer:* ${customerName}` : "",
      customerAddress ? `📍 *Address (within ${freeRadius}m):* ${customerAddress}` : "",
    ].filter(Boolean);

    return lines.join("\n");
  };

  const handleCopyOrder = async () => {
    try {
      await navigator.clipboard.writeText(buildOrderMessage());
      setCopiedOrder(true);
      setTimeout(() => setCopiedOrder(false), 2000);
    } catch (_) {}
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
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-28 overflow-x-hidden">
      {/* Sticky Mobile Storefront Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-2xs">
        <div className="max-w-3xl mx-auto px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shrink-0">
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

            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>15 Min</span>
            </span>
          </div>

          {/* Free 500m Delivery Banner */}
          {freeDeliveryEnabled && (
            <div className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold">
                <Truck className="w-4 h-4 shrink-0" />
                <span>
                  FREE {freeRadius}m Delivery on ₹{freeMin}+ orders (₹0 extra charge!)
                </span>
              </div>
            </div>
          )}

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search milk, atta, biscuits, oil..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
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
      <main className="max-w-3xl mx-auto px-4 pt-4">
        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            No matching items available right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredItems.map((item) => {
              const qty = cart[item.id] || 0;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {item.category}
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug mt-0.5">
                      {item.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-sm font-black text-slate-900">
                        {formatINR(item.sellingPrice)}
                      </span>
                      <span className="text-[11px] text-slate-400">/ {item.unit}</span>
                      {!item.inStock && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[10px] font-bold">
                          Out of Stock
                        </span>
                      )}
                    </div>
                  </div>

                  {item.inStock && (
                    <div className="shrink-0">
                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => updateCart(item.id, 1)}
                          className="min-h-[40px] px-4 rounded-xl border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-xs font-black cursor-pointer transition-colors"
                        >
                          + ADD
                        </button>
                      ) : (
                        <div className="flex items-center rounded-xl bg-emerald-600 text-white overflow-hidden shadow-xs">
                          <button
                            type="button"
                            onClick={() => updateCart(item.id, -1)}
                            className="w-9 h-10 flex items-center justify-center hover:bg-emerald-700 cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-black">{qty}</span>
                          <button
                            type="button"
                            onClick={() => updateCart(item.id, 1)}
                            className="w-9 h-10 flex items-center justify-center hover:bg-emerald-700 cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Sticky Bottom Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-6px_24px_rgba(15,23,42,0.1)] p-3 sm:p-4">
          <div className="max-w-3xl mx-auto space-y-2">
            {freeDeliveryEnabled && (
              <div className="text-[11px] font-bold text-center">
                {unlockedFreeDelivery ? (
                  <span className="text-emerald-700">
                    ✅ Free {freeRadius}m Delivery Unlocked (₹0 delivery charge!)
                  </span>
                ) : (
                  <span className="text-amber-700">
                    Add {formatINR(freeMin - cartTotal)} more for Free {freeRadius}m Delivery
                  </span>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="w-full min-h-[48px] px-4 rounded-2xl bg-[#047857] hover:bg-[#065f46] text-white font-bold text-sm flex items-center justify-between shadow-md cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4" />
                <span>
                  {cartCount} item{cartCount > 1 ? "s" : ""} • {formatINR(cartTotal)}
                </span>
              </div>
              <span>Send Order →</span>
            </button>
          </div>
        </div>
      )}

      {/* Checkout Sheet */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-4 sm:p-5 bg-emerald-700 text-white flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">Send Order to {store.storeName}</h2>
                <p className="text-[11px] text-emerald-100">
                  {unlockedFreeDelivery
                    ? `Free ${freeRadius}m Delivery (₹0 extra charge)`
                    : "Pay directly on delivery or pickup"}
                </p>
              </div>
              <button
                onClick={() => setCheckoutOpen(false)}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Your Name *</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g., Rahul Sharma"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  House / Flat / Gali (within {freeRadius}m)
                </label>
                <input
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="e.g., House 14, Block B, Near Park"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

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

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between font-bold">
                <span>Order Total ({cartCount} items)</span>
                <span className="text-base text-emerald-700">{formatINR(cartTotal)}</span>
              </div>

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
    </div>
  );
}
