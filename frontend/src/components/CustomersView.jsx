import React, { useState, useMemo } from "react";
import {
  Users,
  Star,
  Plus,
  Search,
  Phone,
  MapPin,
  MessageSquare,
  Trash2,
  Award,
  CheckCircle2,
  X,
  IndianRupee,
  Lock,
} from "lucide-react";
import { formatINR } from "../utils/calculator";

export default function CustomersView({
  customers = [],
  profile = {},
  onSaveCustomer,
  onDeleteCustomer,
  onSettleKhata,
  onLoadSampleCustomers,
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // 'all' | 'hero' | 'khata'
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletePin, setDeletePin] = useState("");
  const [deletePinError, setDeletePinError] = useState("");

  const expectedPin = String(profile?.ownerPin || "1234");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    landmark: "",
    rating: 5,
    notes: "",
  });

  const openAddModal = () => {
    setEditingCustomer(null);
    setForm({ name: "", phone: "", address: "", landmark: "", rating: 5, notes: "" });
    setModalOpen(true);
  };

  const openEditModal = (cust) => {
    setEditingCustomer(cust);
    setForm({
      name: cust.name || "",
      phone: cust.phone || "",
      address: cust.address || "",
      landmark: cust.landmark || "",
      rating: cust.rating || 5,
      notes: cust.notes || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSaveCustomer({
      ...(editingCustomer || {}),
      id: editingCustomer?.id || `cust-${Date.now()}`,
      name: form.name.trim(),
      phone: form.phone.replace(/[^0-9+\-\s]/g, "").trim(),
      address: form.address.trim(),
      landmark: form.landmark.trim(),
      rating: Number(form.rating) || 5,
      notes: form.notes.trim(),
      totalSpend: editingCustomer?.totalSpend || 0,
      totalOrders: editingCustomer?.totalOrders || 0,
      khataBalance: editingCustomer?.khataBalance || 0,
      lastVisit: editingCustomer?.lastVisit || new Date().toISOString().split("T")[0],
    });
    setModalOpen(false);
  };

  const handleRate = (cust, stars) => {
    onSaveCustomer({
      ...cust,
      rating: stars,
    });
  };

  const isHeroCustomer = (c) => (Number(c.rating) || 0) >= 5 || (Number(c.totalSpend) || 0) >= 2000;

  const stats = useMemo(() => {
    const heroCount = customers.filter(isHeroCustomer).length;
    const totalSpend = customers.reduce((sum, c) => sum + (Number(c.totalSpend) || 0), 0);
    const totalKhata = customers.reduce((sum, c) => sum + (Number(c.khataBalance) || 0), 0);
    return { total: customers.length, heroCount, totalSpend, totalKhata };
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...customers]
      .filter((c) => {
        if (filter === "hero" && !isHeroCustomer(c)) return false;
        if (filter === "khata" && (Number(c.khataBalance) || 0) <= 0) return false;
        if (
          q &&
          !c.name.toLowerCase().includes(q) &&
          !(c.phone || "").toLowerCase().includes(q) &&
          !(c.address || "").toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if ((b.rating || 0) !== (a.rating || 0)) return (b.rating || 0) - (a.rating || 0);
        return (b.totalSpend || 0) - (a.totalSpend || 0);
      });
  }, [customers, filter, search]);

  const buildCustomerWhatsAppUrl = (cust) => {
    const clean = String(cust.phone || "").replace(/[^0-9]/g, "");
    if (!clean) return null;
    const intl = clean.startsWith("91") ? clean : `91${clean}`;
    const hasKhata = (Number(cust.khataBalance) || 0) > 0;
    const msg = hasKhata
      ? `Namaste ${cust.name} Ji,\nThank you for shopping at *${profile?.storeName || "our Kirana Store"}*! Your current Khata balance is *${formatINR(cust.khataBalance)}*. Free 500m delivery is always available on ₹200+ orders!`
      : `Namaste ${cust.name} Ji! 🌟\nThank you for being a valued Hero Customer at *${profile?.storeName || "our Kirana Store"}*. Message us anytime for FREE 15-min delivery within 500m on ₹200+ orders!`;
    return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Customer CRM &amp; Hero Ratings
          </h2>
          <p className="text-xs text-slate-500">
            Track regular families, rate your Hero VIP customers, and manage Khata (Udhar)
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-bold">Total Customers</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.total}</div>
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-orange-50 p-4 rounded-2xl border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between text-amber-800 mb-1.5">
            <span className="text-xs font-bold">Hero Customers</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-900">{stats.heroCount}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-bold">Tracked Spend</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700">{formatINR(stats.totalSpend)}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-bold">Pending Khata</span>
            <IndianRupee className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-rose-600">{formatINR(stats.totalKhata)}</div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, phone, or flat/gali..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: "all", label: `All (${stats.total})` },
            { id: "hero", label: `⭐ Hero VIPs (${stats.heroCount})` },
            { id: "khata", label: "📒 Khata Due" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                filter === tab.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Cards */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-800">No customers yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Add your regular neighborhood customers or link them while logging a POS sale to track
            their spend, Khata balance, and Hero VIP rating.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {onLoadSampleCustomers && (
              <button
                onClick={onLoadSampleCustomers}
                className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold cursor-pointer"
              >
                ⚡ Load 5 Sample Customers
              </button>
            )}
            <button
              onClick={openAddModal}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              + Add First Customer
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCustomers.map((cust) => {
            const isHero = isHeroCustomer(cust);
            const waUrl = buildCustomerWhatsAppUrl(cust);
            const khata = Number(cust.khataBalance) || 0;

            return (
              <div
                key={cust.id}
                className={`bg-white rounded-2xl border p-4 shadow-2xs space-y-3 transition-all ${
                  isHero ? "border-amber-300 ring-1 ring-amber-200/70" : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 truncate">{cust.name}</h3>
                      {isHero && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                          <Award className="w-3 h-3 text-amber-600" />
                          <span>HERO CUSTOMER</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-1">
                      {cust.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-blue-500" />
                          <span>{cust.phone}</span>
                        </span>
                      )}
                      {cust.address && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span>
                            {cust.address}
                            {cust.landmark ? ` • Landmark: ${cust.landmark}` : ""}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Interactive 1-5 Star Rating */}
                  <div className="flex items-center gap-0.5 shrink-0" title="Rate Customer (1-5 Stars)">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleRate(cust, star)}
                        className="p-0.5 cursor-pointer hover:scale-110 transition-transform"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= (cust.rating || 0)
                              ? "fill-amber-400 text-amber-500"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Metrics Row */}
                <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-center">
                  <div>
                    <div className="text-[10px] text-slate-500 font-semibold">Orders</div>
                    <div className="text-xs font-black text-slate-900">{cust.totalOrders || 0}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 font-semibold">Total Spend</div>
                    <div className="text-xs font-black text-emerald-700">
                      {formatINR(cust.totalSpend || 0)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 font-semibold">Khata Due</div>
                    <div className={`text-xs font-black ${khata > 0 ? "text-rose-600" : "text-slate-700"}`}>
                      {formatINR(khata)}
                    </div>
                  </div>
                </div>

                {cust.notes && (
                  <p className="text-[11px] text-slate-600 italic">Note: {cust.notes}</p>
                )}

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{khata > 0 ? "WhatsApp Reminder (₹0)" : "WhatsApp VIP (₹0)"}</span>
                      </a>
                    )}
                    {khata > 0 && onSettleKhata && (
                      <button
                        type="button"
                        onClick={() => onSettleKhata(cust.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Khata Paid</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(cust)}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Edit Address
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(cust);
                        setDeletePin("");
                        setDeletePinError("");
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete customer (Owner PIN required)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {editingCustomer ? "Edit Customer Address" : "Add New Customer"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              {editingCustomer && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>Name &amp; Phone are locked. Only delivery address &amp; landmark can be edited.</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingCustomer)}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Sunita Sharma"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Phone / WhatsApp (Unique Customer ID) *
                </label>
                <input
                  type="tel"
                  required
                  disabled={Boolean(editingCustomer)}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="e.g., 9876543210"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                />
                {(() => {
                  const digits = form.phone.replace(/\D/g, "").slice(-10);
                  if (digits.length < 10) return null;
                  const dup = customers.find(
                    (c) =>
                      c.phone &&
                      c.phone.replace(/\D/g, "").slice(-10) === digits &&
                      c.id !== editingCustomer?.id
                  );
                  if (!dup) return null;
                  return (
                    <p className="text-[11px] font-semibold text-amber-700 mt-1">
                      Note: Phone already belongs to <b>{dup.name}</b> — saving will update their existing record (no duplicate).
                    </p>
                  );
                })()}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  House / Flat / Gali (within 500m)
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="e.g., Flat 204, Shanti Apartments, Block B"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Landmark for Delivery Boy (Near Mandir / Park / Gate)
                </label>
                <input
                  type="text"
                  value={form.landmark}
                  onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                  placeholder="e.g., Near Shiv Mandir Gate / Opp. Mother Dairy"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Customer Rating (5 Stars = Hero Customer)
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setForm({ ...form, rating: star })}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= form.rating
                            ? "fill-amber-400 text-amber-500"
                            : "text-slate-300"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-[11px] font-bold text-amber-700 ml-1">
                    {form.rating === 5 ? "Hero VIP!" : `${form.rating} / 5`}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="e.g., Prefers morning Amul Gold delivery"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white font-bold cursor-pointer"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Owner PIN Approval Modal for Deleting CRM Customer */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Owner Approval Required to Delete Customer
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {deleteTarget.name} ({deleteTarget.phone || "No phone"})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(Number(deleteTarget.khataBalance) || 0) > 0 && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                ⚠️ Warning: This customer has {formatINR(deleteTarget.khataBalance)} pending Khata (Udhar)!
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (deletePin.trim() !== expectedPin) {
                  setDeletePinError("Incorrect Owner PIN. Staff cannot delete CRM customers without owner approval.");
                  return;
                }
                onDeleteCustomer(deleteTarget.id, deleteTarget.name);
                setDeleteTarget(null);
              }}
              className="space-y-3 text-xs"
            >
              <p className="text-slate-600">
                Enter your <strong>Owner Security PIN</strong> to remove this customer from CRM. (Default PIN: <code>1234</code> — change in Settings)
              </p>
              <input
                type="password"
                inputMode="numeric"
                required
                autoFocus
                value={deletePin}
                onChange={(e) => {
                  setDeletePin(e.target.value);
                  setDeletePinError("");
                }}
                placeholder="Enter Owner PIN"
                className="w-full px-3 py-2.5 text-center text-sm font-bold tracking-widest bg-slate-50 border border-slate-300 rounded-xl"
              />
              {deletePinError && (
                <p className="text-rose-600 font-semibold text-[11px]">{deletePinError}</p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                >
                  Approve &amp; Delete
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
