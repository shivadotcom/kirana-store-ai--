import React, { useState, useEffect } from "react";
import {
  X,
  User,
  ShoppingBag,
  ShieldCheck,
  MapPin,
  Phone,
  Mail,
  LogOut,
  CheckCircle2,
  RotateCcw,
  Clock,
  MessageSquare,
  ExternalLink,
  Home,
  Briefcase,
  Navigation,
} from "lucide-react";
import { formatINR } from "../utils/calculator";
import {
  buildSupportWhatsAppUrl,
  formatDistance,
  buildGoogleMapsPinUrl,
  buildGoogleMapsEmbedUrl,
  parseCoordsFromMapLink,
  formatFullAddress,
} from "../utils/deliveryHelper";

export default function CustomerProfileModal({
  open,
  onClose,
  profile,
  onSaveProfile,
  onLogout,
  orders = [],
  onReorder,
  storeName = "Kirana Store",
  storePhone = "",
}) {
  const [tab, setTab] = useState("profile"); // 'profile' | 'orders'
  const [name, setName] = useState(profile?.name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [addressTag, setAddressTag] = useState(profile?.addressTag || "Home");
  const [flatNo, setFlatNo] = useState(profile?.flatNo || "");
  const [area, setArea] = useState(profile?.area || profile?.address || "");
  const [landmark, setLandmark] = useState(profile?.landmark || "");
  const [pincode, setPincode] = useState(profile?.pincode || "");
  const [deliveryNote, setDeliveryNote] = useState(profile?.deliveryNote || "");
  const [lat, setLat] = useState(profile?.lat ?? null);
  const [lng, setLng] = useState(profile?.lng ?? null);
  const [mapLinkInput, setMapLinkInput] = useState("");
  const [locating, setLocating] = useState(false);
  const [locMsg, setLocMsg] = useState("");
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (open) {
      setName(profile?.name || "");
      setPhone(profile?.phone || "");
      setAddressTag(profile?.addressTag || "Home");
      setFlatNo(profile?.flatNo || "");
      setArea(profile?.area || profile?.address || "");
      setLandmark(profile?.landmark || "");
      setPincode(profile?.pincode || "");
      setDeliveryNote(profile?.deliveryNote || "");
      setLat(profile?.lat ?? null);
      setLng(profile?.lng ?? null);
      setMapLinkInput("");
      setLocMsg("");
      setSavedToast(false);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open || !profile) return null;

  const initials = (profile.name || profile.email || "C")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  const totalSpent = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + (Number(o.grandTotal) || 0), 0);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocMsg("Geolocation is not supported on this device.");
      return;
    }
    setLocating(true);
    setLocMsg("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        setLat(nextLat);
        setLng(nextLng);
        setLocMsg(`Exact pin dropped (${nextLat}, ${nextLng}). Tap Save Details.`);
        setLocating(false);
      },
      () => {
        setLocMsg("Location permission denied. You can also paste a Google Maps link below.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleApplyMapLink = () => {
    const parsed = parseCoordsFromMapLink(mapLinkInput);
    if (!parsed) {
      setLocMsg("Paste a valid Google Maps link or 'lat, lng' coordinates.");
      return;
    }
    setLat(parsed.lat);
    setLng(parsed.lng);
    setLocMsg(`Map pin updated (${parsed.lat}, ${parsed.lng}). Tap Save Details.`);
    setMapLinkInput("");
  };

  const handleSave = (e) => {
    e.preventDefault();
    const formattedAddress = formatFullAddress({
      addressTag,
      flatNo,
      area,
      landmark,
      pincode,
      deliveryNote,
      fallback: profile?.address || "",
    });
    onSaveProfile({
      ...profile,
      name: name.trim() || profile.name,
      phone: phone.trim(),
      addressTag,
      flatNo: flatNo.trim(),
      area: area.trim(),
      landmark: landmark.trim(),
      pincode: pincode.trim(),
      deliveryNote: deliveryNote.trim(),
      lat,
      lng,
      address: formattedAddress,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-emerald-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/20 text-white font-black text-base flex items-center justify-center shrink-0">
              {initials || "C"}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold truncate leading-tight">
                {profile.name || "Customer"}
              </h2>
              <div className="text-[11px] text-emerald-100 flex items-center gap-1 mt-0.5 truncate">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {profile.provider}
                  {profile.verified ? " • Verified" : ""}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close profile"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Stats Strip */}
        <div className="grid grid-cols-2 divide-x divide-slate-100 bg-slate-50 border-b border-slate-200 text-center py-2.5">
          <div>
            <div className="text-sm font-black text-slate-900">{orders.length}</div>
            <div className="text-[10px] font-semibold text-slate-500">Orders Placed</div>
          </div>
          <div>
            <div className="text-sm font-black text-emerald-700">{formatINR(totalSpent)}</div>
            <div className="text-[10px] font-semibold text-slate-500">Total Ordered</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="p-2 border-b border-slate-100 bg-white">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setTab("profile")}
              className={`min-h-[38px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                tab === "profile"
                  ? "bg-white text-emerald-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span>My Details</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("orders")}
              className={`min-h-[38px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                tab === "orders"
                  ? "bg-white text-emerald-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>Orders ({orders.length})</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto text-xs flex-1">
          {tab === "profile" ? (
            <form onSubmit={handleSave} className="space-y-3.5">
              {profile.email && (
                <div>
                  <label className="block font-semibold text-slate-500 mb-1 flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email (Verified)</span>
                  </label>
                  <div className="w-full px-3 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-600 truncate">
                    {profile.email}
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Phone / WhatsApp Number</span>
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className="w-full px-3 py-2.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Structured Quick-Commerce Address Fields */}
              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Delivery Address</span>
                  </span>
                  <div className="flex items-center gap-1">
                    {[
                      { id: "Home", icon: Home },
                      { id: "Work", icon: Briefcase },
                      { id: "Other", icon: MapPin },
                    ].map(({ id, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setAddressTag(id)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 border cursor-pointer ${
                          addressTag === id
                            ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                            : "bg-slate-50 border-slate-200 text-slate-600"
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        <span>{id}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      House / Flat / Floor No.
                    </label>
                    <input
                      type="text"
                      value={flatNo}
                      onChange={(e) => setFlatNo(e.target.value)}
                      placeholder="e.g., Flat 204, 2nd Floor"
                      className="w-full px-3 py-2 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Pincode
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="e.g., 395007"
                      className="w-full px-3 py-2 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Society / Building / Street / Area
                  </label>
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g., Shanti Apartments, Bhatar Road"
                    className="w-full px-3 py-2 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nearby Landmark (Helps Delivery Boy)
                  </label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="e.g., Opposite Mother Dairy / Near Temple"
                    className="w-full px-3 py-2 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Delivery Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    value={deliveryNote}
                    onChange={(e) => setDeliveryNote(e.target.value)}
                    placeholder="e.g., Ring bell twice / Call on arrival"
                    className="w-full px-3 py-2 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Precise Google Map Pin (₹0 Cost) */}
                <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 text-[11px] flex items-center gap-1">
                        <Navigation className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>Precise Google Map Pin</span>
                      </div>
                      <p className="text-[10px] text-slate-500">
                        Exact doorstep pin for 15-min delivery.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleUseCurrentLocation}
                      disabled={locating}
                      className="w-full sm:w-auto px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60 shrink-0"
                    >
                      {locating ? "Locating..." : lat !== null ? "Update GPS Pin" : "Use Current GPS"}
                    </button>
                  </div>

                  {/* Optional Google Maps Link paste */}
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={mapLinkInput}
                      onChange={(e) => setMapLinkInput(e.target.value)}
                      placeholder="Or paste Google Maps link / lat, lng"
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={handleApplyMapLink}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                    >
                      Pin
                    </button>
                  </div>

                  {lat !== null && lng !== null && (
                    <div className="space-y-1.5">
                      <div className="rounded-xl overflow-hidden border border-slate-200 bg-white h-36">
                        <iframe
                          title="Pinned delivery location"
                          src={buildGoogleMapsEmbedUrl(lat, lng, 16)}
                          className="w-full h-full border-0"
                          loading="lazy"
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-mono text-slate-600">
                          {lat}, {lng}
                        </span>
                        <a
                          href={buildGoogleMapsPinUrl(lat, lng)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline font-semibold inline-flex items-center gap-0.5"
                        >
                          <span>Open in Google Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  )}

                  {locMsg && (
                    <div className="text-[10px] font-semibold text-emerald-700">{locMsg}</div>
                  )}
                </div>
              </div>

              {savedToast && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Details saved for fast checkout!</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="submit"
                  className={`flex-1 min-h-[42px] px-4 rounded-xl text-white font-bold shadow-xs cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors ${
                    savedToast
                      ? "bg-emerald-700"
                      : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {savedToast ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Saved ✓</span>
                    </>
                  ) : (
                    <span>Save Details</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="min-h-[42px] px-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>Sign Out</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              {orders.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <ShoppingBag className="w-9 h-9 text-slate-300 mx-auto" />
                  <div className="font-bold text-slate-700">No orders yet</div>
                  <p className="text-[11px] text-slate-500">
                    Orders you place on {storeName} will appear here for easy 1-tap reordering.
                  </p>
                </div>
              ) : (
                orders.map((order) => {
                  const dateLabel = order.createdAt
                    ? new Date(order.createdAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "";
                  return (
                    <div
                      key={order.id}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 flex items-center flex-wrap gap-1.5">
                            <span>Order #{order.orderId || order.id.slice(-5).toUpperCase()}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                order.status === "delivered"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : order.status === "cancelled"
                                    ? "bg-rose-100 text-rose-800"
                                    : order.status === "out_for_delivery"
                                      ? "bg-purple-100 text-purple-800"
                                      : order.status === "packing"
                                        ? "bg-amber-100 text-amber-800"
                                        : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {order.status === "delivered"
                                ? "Delivered ✓"
                                : order.status === "cancelled"
                                  ? "Cancelled"
                                  : order.status === "out_for_delivery"
                                    ? "Out for Delivery"
                                    : order.status === "packing"
                                      ? "Packing"
                                      : "Sent on WhatsApp"}
                            </span>
                            {order.paymentStatus === "collected" && order.status !== "cancelled" && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-bold">
                                Paid ✓
                              </span>
                            )}
                            {order.isPartial && (order.unavailableItems || []).length > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-bold">
                                Partial ({order.unavailableItems.length} OOS)
                              </span>
                            )}
                          </div>
                          {dateLabel && (
                            <div className="text-[10px] text-slate-500 flex items-center flex-wrap gap-1 mt-0.5">
                              <Clock className="w-3 h-3" />
                              <span>{dateLabel}</span>
                              {order.committedMinutes && (
                                <span>• Target {order.committedMinutes}m</span>
                              )}
                              {order.distanceMeters !== null &&
                                order.distanceMeters !== undefined && (
                                  <span>• {formatDistance(order.distanceMeters)}</span>
                                )}
                            </div>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-black text-emerald-700">
                            {order.isPartial && order.originalGrandTotal > order.grandTotal && (
                              <span className="text-[10px] font-semibold text-slate-400 line-through mr-1">
                                {formatINR(order.originalGrandTotal)}
                              </span>
                            )}
                            {formatINR(order.grandTotal)}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {order.deliveryFee > 0
                              ? `Incl. ₹${order.deliveryFee + order.handlingFee} fee`
                              : "FREE delivery"}
                          </div>
                        </div>
                      </div>

                      {order.status === "cancelled" && (order.cancelReason || order.cancelNote) && (
                        <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                          <span className="font-bold">
                            Cancelled ({order.cancelledBy === "customer" ? "Customer" : "Store"}):
                          </span>{" "}
                          <span>{order.cancelReason}</span>
                          {order.cancelNote && (
                            <div className="text-rose-700 mt-0.5">{order.cancelNote}</div>
                          )}
                        </div>
                      )}

                      <div className="text-[11px] text-slate-700 space-y-0.5 border-t border-slate-200/70 pt-2">
                        {(order.items || []).map((item, idx) => {
                          const isOos = (order.unavailableItems || []).some(
                            (u) => (u.id || u.name) === (item.id || item.name)
                          );
                          return (
                            <div
                              key={idx}
                              className={`flex items-center justify-between gap-2 ${
                                isOos ? "line-through text-rose-500" : ""
                              }`}
                            >
                              <span className="truncate">
                                {item.name} × {item.qty}
                                {isOos ? " (OOS)" : ""}
                              </span>
                              <span className="font-semibold shrink-0">
                                {formatINR(item.sellingPrice * item.qty)}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-[10px] font-semibold text-slate-500">
                          {order.paymentPref}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <a
                            href={buildSupportWhatsAppUrl(storePhone, storeName, order)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>Need Help?</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              onReorder(order);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reorder</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
