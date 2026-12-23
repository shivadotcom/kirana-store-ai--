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

export function getTransactionRating(cust) {
  const spend = Number(cust?.totalSpend) || 0;
  const orders = Number(cust?.totalOrders) || 0;
  if (spend >= 2000 || orders >= 10) return 5;
  if (spend >= 1000 || orders >= 5) return 4;
  if (spend >= 400 || orders >= 3) return 3;
  if (spend >= 100 || orders >= 1) return 2;
  return 1;
}

export default function CustomersView({
  customers = [],
  sales = [],
  profile = {},
  onSaveCustomer,
  onDeleteCustomer,
  onSettleKhata,
  onLoadSampleCustomers,
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // 'all' | 'hero' | 'khata'
  const [sortBy, setSortBy] = useState("spend"); // 'spend' | 'orders' | 'khata' | 'name'
  const [visibleLimit, setVisibleLimit] = useState(20);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletePin, setDeletePin] = useState("");
  const [deletePinError, setDeletePinError] = useState("");

  // Partial / Full Khata Payment Modal State
  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState("");
  const [payDate, setPayDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [payNote, setPayNote] = useState("");
  const [payError, setPayError] = useState("");

  // Individual Customer Khata / Order Ledger Modal
  const [ledgerCustomerId, setLedgerCustomerId] = useState(null);
  const [ledgerFilter, setLedgerFilter] = useState("all"); // 'all' | 'purchases' | 'khata' | 'payments'
  const ledgerCustomer = useMemo(
    () => (ledgerCustomerId ? customers.find((c) => c.id === ledgerCustomerId) || null : null),
    [ledgerCustomerId, customers]
  );

  const ledgerEntries = useMemo(() => {
    if (!ledgerCustomer) return [];
    const targetName = String(ledgerCustomer.name || "").trim().toLowerCase();
    // Group non-voided sales for this customer by orderId or billGroupId
    const billMap = new Map();
    (sales || []).forEach((s) => {
      if (!s || s.voided) return;
      const matchById = s.customerId && s.customerId === ledgerCustomer.id;
      const matchByName =
        !s.customerId &&
        targetName &&
        String(s.customerName || "").trim().toLowerCase() === targetName;
      if (!matchById && !matchByName) return;
      const groupKey = s.orderId || s.billGroupId || s.id;
      if (!billMap.has(groupKey)) {
        billMap.set(groupKey, {
          type: "sale",
          id: groupKey,
          refId: s.orderId || (s.billGroupId ? `BILL-${String(s.billGroupId).slice(-6)}` : s.id),
          date: s.date || "",
          sortTime: new Date(s.date || 0).getTime(),
          paymentMode: s.paymentMode || "Cash",
          totalAmount: 0,
          items: [],
        });
      }
      const bill = billMap.get(groupKey);
      const qty = Number(s.quantity) || 1;
      const unitPrice = Number(s.sellingPrice) || 0;
      const lineTotal = Number(s.totalAmount ?? unitPrice * qty);
      bill.totalAmount += lineTotal;
      bill.items.push({
        name: s.productName || "Item",
        qty,
        unitPrice,
        lineTotal,
      });
    });

    const saleEntries = Array.from(billMap.values());
    const paymentEntries = (Array.isArray(ledgerCustomer.khataPayments) ? ledgerCustomer.khataPayments : []).map(
      (p) => ({
        type: "payment",
        id: p.id || `kp-${p.date}-${p.amount}`,
        refId: p.id ? String(p.id).toUpperCase().slice(0, 10) : "PAY",
        date: p.date || "",
        sortTime: new Date(p.recordedAt || p.date || 0).getTime(),
        mode: p.mode || "Cash",
        note: p.note || "",
        amount: Number(p.amount) || 0,
        balanceAfter: Number(p.balanceAfter) || 0,
      })
    );

    return [...saleEntries, ...paymentEntries].sort((a, b) => {
      if (b.date !== a.date) return String(b.date).localeCompare(String(a.date));
      return (b.sortTime || 0) - (a.sortTime || 0);
    });
  }, [ledgerCustomer, sales]);

  const filteredLedgerEntries = useMemo(() => {
    return ledgerEntries.filter((e) => {
      if (ledgerFilter === "purchases") return e.type === "sale";
      if (ledgerFilter === "khata") return e.type === "sale" && String(e.paymentMode).toLowerCase() === "khata";
      if (ledgerFilter === "payments") return e.type === "payment";
      return true;
    });
  }, [ledgerEntries, ledgerFilter]);

  const buildLedgerWhatsAppUrl = (cust) => {
    if (!cust) return "#";
    const digits = String(cust.phone || "").replace(/\D/g, "");
    const intl = digits.length === 10 ? `91${digits}` : digits;
    const recent = ledgerEntries.slice(0, 8).map((e) => {
      if (e.type === "payment") {
        return `• ${e.date} | PAID ${formatINR(e.amount)} (${e.mode}) | Bal ${formatINR(e.balanceAfter)}`;
      }
      const itemSummary = e.items.map((i) => `${i.name} ×${i.qty}`).join(", ");
      return `• ${e.date} | ${e.refId} | ${itemSummary} | ${formatINR(e.totalAmount)} (${e.paymentMode})`;
    });
    const msg = [
      `Namaste ${cust.name},`,
      `Account Statement from *${profile?.storeName || "Our Store"}*`,
      `Current Khata Due: *${formatINR(cust.khataBalance || 0)}*`,
      "",
      ...(recent.length ? ["Recent Entries:", ...recent] : ["No recent entries recorded."]),
      "",
      "Thank you for shopping with us!",
    ].join("\n");
    return intl
      ? `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const openPayModal = (cust) => {
    setPayTarget(cust);
    setPayAmount("");
    setPayMode("");
    setPayDate(new Date().toISOString().split("T")[0]);
    setPayNote("");
    setPayError("");
  };

  const handleRecordKhataPayment = (e) => {
    e.preventDefault();
    if (!payTarget) return;
    const due = Number(payTarget.khataBalance) || 0;
    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      setPayError("Enter a valid payment amount greater than ₹0.");
      return;
    }
    if (amt > due) {
      setPayError(`Amount cannot exceed pending Khata due (${formatINR(due)}).`);
      return;
    }
    if (!payMode) {
      setPayError("Please select payment mode (Cash or UPI / QR).");
      return;
    }
    if (!payDate) {
      setPayError("Please select the payment date.");
      return;
    }
    const remaining = Math.max(0, due - amt);
    const entry = {
      id: `kp-${Date.now()}`,
      amount: amt,
      mode: payMode,
      note: payNote.trim(),
      balanceAfter: remaining,
      date: payDate,
      recordedAt: new Date().toISOString(),
    };
    const prevLedger = Array.isArray(payTarget.khataPayments) ? payTarget.khataPayments : [];
    onSaveCustomer({
      ...payTarget,
      khataBalance: remaining,
      khataPayments: [entry, ...prevLedger].slice(0, 50),
    });
    setPayTarget(null);
  };

  const expectedPin = String(profile?.ownerPin || "1234");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    landmark: "",
    notes: "",
  });

  const openAddModal = () => {
    setEditingCustomer(null);
    setForm({ name: "", phone: "", address: "", landmark: "", notes: "" });
    setModalOpen(true);
  };

  const openEditModal = (cust) => {
    setEditingCustomer(cust);
    setForm({
      name: cust.name || "",
      phone: cust.phone || "",
      address: cust.address || "",
      landmark: cust.landmark || "",
      notes: cust.notes || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const baseCust = editingCustomer || { totalSpend: 0, totalOrders: 0 };
    onSaveCustomer({
      ...(editingCustomer || {}),
      id: editingCustomer?.id || `cust-${Date.now()}`,
      name: form.name.trim(),
      phone: form.phone.replace(/[^0-9+\-\s]/g, "").trim(),
      address: form.address.trim(),
      landmark: form.landmark.trim(),
      rating: getTransactionRating(baseCust),
      notes: form.notes.trim(),
      totalSpend: editingCustomer?.totalSpend || 0,
      totalOrders: editingCustomer?.totalOrders || 0,
      khataBalance: editingCustomer?.khataBalance || 0,
      lastVisit: editingCustomer?.lastVisit || new Date().toISOString().split("T")[0],
    });
    setModalOpen(false);
  };

  const isHeroCustomer = (c) => getTransactionRating(c) >= 5;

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
        const rDiff = getTransactionRating(b) - getTransactionRating(a);
        if (rDiff !== 0) return rDiff;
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
            Track regular families, auto-rate Hero VIPs by orders &amp; spend, and manage Khata (Udhar)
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
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          {/* Table Top Bar: Count + Sort */}
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-600">
              Showing{" "}
              <b className="text-slate-900">
                {Math.min(visibleLimit, filteredCustomers.length)}
              </b>{" "}
              of <b className="text-slate-900">{filteredCustomers.length}</b> customer
              {filteredCustomers.length === 1 ? "" : "s"}
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort customers"
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="spend">Sort: Highest Spend</option>
              <option value="orders">Sort: Most Orders</option>
              <option value="khata">Sort: Khata Due</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>
          </div>

          {/* Responsive Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-white">
                  <th className="py-2.5 px-4">Customer &amp; Contact</th>
                  <th className="py-2.5 px-3">Rating</th>
                  <th className="py-2.5 px-3 text-right">Orders</th>
                  <th className="py-2.5 px-3 text-right">Total Spend</th>
                  <th className="py-2.5 px-3 text-right">Khata Due</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {[...filteredCustomers]
                  .sort((a, b) => {
                    if (sortBy === "orders") return (Number(b.totalOrders) || 0) - (Number(a.totalOrders) || 0);
                    if (sortBy === "khata") return (Number(b.khataBalance) || 0) - (Number(a.khataBalance) || 0);
                    if (sortBy === "name") return String(a.name || "").localeCompare(String(b.name || ""));
                    return (Number(b.totalSpend) || 0) - (Number(a.totalSpend) || 0);
                  })
                  .slice(0, visibleLimit)
                  .map((cust) => {
                    const isHero = isHeroCustomer(cust);
                    const waUrl = buildCustomerWhatsAppUrl(cust);
                    const khata = Number(cust.khataBalance) || 0;
                    const rating = getTransactionRating(cust);
                    const lastPay =
                      Array.isArray(cust.khataPayments) && cust.khataPayments.length > 0
                        ? cust.khataPayments[0]
                        : null;

                    return (
                      <tr
                        key={cust.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-2.5 px-4 max-w-[260px]">
                          <button
                            type="button"
                            onClick={() => {
                              setLedgerCustomerId(cust.id);
                              setLedgerFilter("all");
                            }}
                            className="text-left group w-full cursor-pointer"
                            title="View individual Khata & order ledger"
                          >
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-900 group-hover:text-emerald-700 group-hover:underline truncate">
                                {cust.name}
                              </span>
                              {isHero && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
                                  <Award className="w-2.5 h-2.5 text-amber-600" />
                                  <span>HERO</span>
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5 truncate">
                              {cust.phone && (
                                <span className="inline-flex items-center gap-0.5 font-medium text-slate-600 shrink-0">
                                  <Phone className="w-3 h-3 text-blue-500" />
                                  {cust.phone}
                                </span>
                              )}
                              {cust.address && (
                                <span className="truncate text-slate-400" title={cust.address}>
                                  • {cust.address}
                                </span>
                              )}
                            </div>
                          </button>
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div
                            className="inline-flex items-center gap-0.5"
                            title={`${rating}/5 auto-rated from orders & spend`}
                          >
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-3.5 h-3.5 ${
                                  star <= rating
                                    ? "fill-amber-400 text-amber-500"
                                    : "text-slate-200"
                                }`}
                              />
                            ))}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-right font-bold text-slate-800 whitespace-nowrap">
                          {cust.totalOrders || 0}
                        </td>

                        <td className="py-2.5 px-3 text-right font-black text-emerald-700 whitespace-nowrap">
                          {formatINR(cust.totalSpend || 0)}
                        </td>

                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <div
                            className={`font-black ${
                              khata > 0 ? "text-rose-600" : "text-slate-500"
                            }`}
                          >
                            {formatINR(khata)}
                          </div>
                          {lastPay && (
                            <div className="text-[9px] text-blue-600 font-medium">
                              Last: {formatINR(lastPay.amount)}
                            </div>
                          )}
                        </td>

                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {khata > 0 && (
                              <button
                                type="button"
                                onClick={() => openPayModal(cust)}
                                className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[10px] font-bold cursor-pointer"
                                title="Receive Khata payment"
                              >
                                Pay ₹
                              </button>
                            )}
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200"
                                title={khata > 0 ? "WhatsApp Reminder" : "WhatsApp VIP"}
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(cust)}
                              className="px-2 py-1 rounded-lg text-[10px] font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
                            >
                              Edit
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
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {filteredCustomers.length > visibleLimit && (
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + 20)}
                className="px-4 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 font-bold text-slate-800 cursor-pointer"
              >
                Show 20 More ({filteredCustomers.length - visibleLimit} left)
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filteredCustomers.length)}
                className="px-3 py-1.5 rounded-xl text-emerald-700 hover:bg-emerald-50 font-semibold cursor-pointer"
              >
                Show All
              </button>
            </div>
          )}
        </div>
      )}

      {/* Individual Customer Khata & Order Ledger Modal */}
      {ledgerCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-black text-slate-900 truncate">
                    {ledgerCustomer.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                    Ledger &amp; Orders
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  {ledgerCustomer.phone && <span>📞 {ledgerCustomer.phone}</span>}
                  {ledgerCustomer.address && (
                    <span className="truncate">• 📍 {ledgerCustomer.address}</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLedgerCustomerId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-3 gap-2 px-5 py-3 bg-slate-50 border-b border-slate-100 shrink-0">
              <div className="bg-white rounded-xl border border-slate-200/80 p-2.5">
                <div className="text-[10px] font-semibold text-slate-500">Total Spend</div>
                <div className="text-sm sm:text-base font-black text-slate-900">
                  {formatINR(ledgerCustomer.totalSpend || 0)}
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200/80 p-2.5">
                <div className="text-[10px] font-semibold text-slate-500">Orders</div>
                <div className="text-sm sm:text-base font-black text-slate-900">
                  {ledgerCustomer.totalOrders || 0}
                </div>
              </div>
              <div
                className={`rounded-xl border p-2.5 ${
                  Number(ledgerCustomer.khataBalance) > 0
                    ? "bg-rose-50 border-rose-200"
                    : "bg-emerald-50 border-emerald-200"
                }`}
              >
                <div
                  className={`text-[10px] font-semibold ${
                    Number(ledgerCustomer.khataBalance) > 0 ? "text-rose-700" : "text-emerald-700"
                  }`}
                >
                  Khata Due
                </div>
                <div
                  className={`text-sm sm:text-base font-black ${
                    Number(ledgerCustomer.khataBalance) > 0 ? "text-rose-700" : "text-emerald-800"
                  }`}
                >
                  {formatINR(ledgerCustomer.khataBalance || 0)}
                </div>
              </div>
            </div>

            {/* Filter Chips + Actions */}
            <div className="px-5 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: `All (${ledgerEntries.length})` },
                  { id: "purchases", label: "Purchases" },
                  { id: "khata", label: "Khata Bills" },
                  { id: "payments", label: "Payments" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLedgerFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                      ledgerFilter === tab.id
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  href={buildLedgerWhatsAppUrl(ledgerCustomer)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold"
                >
                  <MessageSquare className="w-3 h-3" />
                  <span>Statement</span>
                </a>
                {Number(ledgerCustomer.khataBalance) > 0 && (
                  <button
                    type="button"
                    onClick={() => openPayModal(ledgerCustomer)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <IndianRupee className="w-3 h-3" />
                    <span>Receive Payment</span>
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Ledger Entries */}
            <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2.5 bg-slate-50/50">
              {filteredLedgerEntries.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No ledger entries found for this filter yet.
                </div>
              ) : (
                filteredLedgerEntries.map((entry) =>
                  entry.type === "payment" ? (
                    <div
                      key={entry.id}
                      className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                            PAYMENT RECEIVED
                          </span>
                          <span className="font-bold text-slate-800">{entry.date}</span>
                          <span className="text-[11px] text-slate-600">• {entry.mode}</span>
                        </div>
                        {entry.note && (
                          <div className="text-[11px] text-emerald-900">Note: {entry.note}</div>
                        )}
                        <div className="text-[10px] text-emerald-800">
                          Remaining Khata after payment: <b>{formatINR(entry.balanceAfter)}</b>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-black text-emerald-700">
                          −{formatINR(entry.amount)}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      key={entry.id}
                      className="bg-white border border-slate-200 rounded-xl p-3 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                        <div className="flex items-center flex-wrap gap-1.5 min-w-0">
                          <span className="font-black text-slate-900">#{entry.refId}</span>
                          <span className="text-[11px] text-slate-500">{entry.date}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              String(entry.paymentMode).toLowerCase() === "khata"
                                ? "bg-amber-100 text-amber-900 border-amber-300"
                                : "bg-slate-100 text-slate-700 border-slate-200"
                            }`}
                          >
                            {entry.paymentMode}
                          </span>
                        </div>
                        <span className="text-sm font-black text-slate-900 shrink-0">
                          {formatINR(entry.totalAmount)}
                        </span>
                      </div>
                      <div className="space-y-1 text-[11px]">
                        {entry.items.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between gap-2 text-slate-700">
                            <span className="truncate">
                              {item.name} × {item.qty}{" "}
                              {item.unitPrice > 0 && (
                                <span className="text-slate-400">(@ {formatINR(item.unitPrice)})</span>
                              )}
                            </span>
                            <span className="font-semibold text-slate-900 shrink-0">
                              {formatINR(item.lineTotal)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Receive Partial / Full Khata Payment Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Receive Khata Payment</h3>
                <p className="text-xs text-slate-500">
                  {payTarget.name} • Pending:{" "}
                  <b className="text-rose-600">{formatINR(payTarget.khataBalance || 0)}</b>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRecordKhataPayment} className="space-y-3 text-xs">
              {/* Quick Deposit Options: Full or Partial/Custom */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPayAmount(String(Number(payTarget.khataBalance) || 0));
                    setPayError("");
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    Number(payAmount) === (Number(payTarget.khataBalance) || 0)
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-300"
                  }`}
                >
                  Full ({formatINR(payTarget.khataBalance || 0)})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPayAmount("");
                    setPayError("");
                    document.getElementById("khata-pay-amount-input")?.focus();
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    payAmount !== "" &&
                    Number(payAmount) > 0 &&
                    Number(payAmount) < (Number(payTarget.khataBalance) || 0)
                      ? "bg-amber-500 text-white border-amber-500"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50 hover:border-amber-300"
                  }`}
                >
                  Partial / Custom
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Amount Received (₹) *
                  </label>
                  <input
                    id="khata-pay-amount-input"
                    type="number"
                    min="1"
                    max={Number(payTarget.khataBalance) || 0}
                    step="1"
                    required
                    value={payAmount}
                    onChange={(e) => {
                      setPayAmount(e.target.value);
                      setPayError("");
                    }}
                    placeholder="Enter exact ₹ received"
                    className="w-full px-3 py-2 text-sm font-bold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Payment Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={payDate}
                    onChange={(e) => {
                      setPayDate(e.target.value);
                      setPayError("");
                    }}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Payment Mode (Explicit Pick) */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Received Via *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {["Cash", "UPI / QR"].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setPayMode(mode);
                        setPayError("");
                      }}
                      className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        payMode === mode
                          ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {mode === "Cash" ? "💵 Cash" : "📱 UPI / QR"}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="Note (optional, e.g. Monthly partial deposit)"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />

              {/* Remaining Balance Preview */}
              {Number(payAmount) > 0 && Number(payAmount) <= (Number(payTarget.khataBalance) || 0) && (() => {
                const rem = (Number(payTarget.khataBalance) || 0) - Number(payAmount);
                return (
                  <div
                    className={`p-2.5 rounded-xl border flex items-center justify-between ${
                      rem === 0
                        ? "bg-emerald-50 border-emerald-200"
                        : "bg-amber-50 border-amber-200"
                    }`}
                  >
                    <span className={`font-semibold ${rem === 0 ? "text-emerald-900" : "text-amber-900"}`}>
                      {rem === 0 ? "Remaining Khata Due:" : "Partial Payment • Pending:"}
                    </span>
                    <span className={`text-sm font-black ${rem === 0 ? "text-emerald-800" : "text-amber-800"}`}>
                      {rem === 0 ? "₹0 (Settled ✓)" : `${formatINR(rem)} Pending`}
                    </span>
                  </div>
                );
              })()}

              {payError && <p className="text-[11px] font-semibold text-rose-600">{payError}</p>}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayTarget(null)}
                  className="px-3.5 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  Record Payment
                </button>
              </div>
            </form>
          </div>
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
