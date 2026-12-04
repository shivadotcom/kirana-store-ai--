import React, { useState, useMemo } from "react";
import {
  Truck,
  Phone,
  MessageSquare,
  MapPin,
  ExternalLink,
  Search,
  Plus,
  ShieldCheck,
  Star,
  Clock,
  IndianRupee,
  Package,
  Layers,
  X,
  Store,
  Navigation,
  Globe,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import {
  SUPPLIER_TYPES,
  SUPPLIER_AREAS,
  buildWhatsAppSupplierUrl,
  buildGoogleMapsUrl,
  buildExternalDirectoryUrl,
} from "../data/supplierData";
import { formatINR } from "../utils/calculator";

export default function SuppliersView({
  suppliers,
  onAddSupplier,
  onDeleteSupplier,
  profile,
  predictions,
  onOpenWhatsAppModal,
  hinglishMode,
}) {
  const [selectedArea, setSelectedArea] = useState("All Areas");
  const [selectedType, setSelectedType] = useState("All Types");
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New supplier form state
  const [newSup, setNewSup] = useState({
    name: "",
    type: SUPPLIER_TYPES[1] || "Dairy & Cold (दूध/दही/छाछ)",
    area: "Local / Nearby Mandi (स्थानीय मंडी)",
    city: profile?.city || "Local",
    address: "",
    contactPerson: "",
    phone: "",
    whatsapp: "",
    brandsSupplied: "",
    minOrderValue: 1000,
    deliveryLeadTime: "24 Hours",
    deliveryDays: 1,
    paymentTerms: "Daily Cash / UPI",
  });

  // Filtered suppliers
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((sup) => {
      // Area match
      if (selectedArea !== "All Areas" && sup.area !== selectedArea) {
        return false;
      }
      // Type match
      if (selectedType !== "All Types" && sup.type !== selectedType) {
        return false;
      }
      // Query match
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = sup.name?.toLowerCase().includes(q);
        const matchPerson = sup.contactPerson?.toLowerCase().includes(q);
        const matchPhone = sup.phone?.includes(q);
        const matchArea = sup.area?.toLowerCase().includes(q) || sup.address?.toLowerCase().includes(q);
        const matchBrands = Array.isArray(sup.brandsSupplied)
          ? sup.brandsSupplied.some((b) => b.toLowerCase().includes(q))
          : sup.brandsSupplied?.toLowerCase().includes(q);
        return matchName || matchPerson || matchPhone || matchArea || matchBrands;
      }
      return true;
    });
  }, [suppliers, selectedArea, selectedType, searchQuery]);

  // Handle adding custom supplier
  const handleCreateSupplier = (e) => {
    e.preventDefault();
    if (!newSup.name.trim() || !newSup.phone.trim()) {
      alert("Please provide at least Supplier Name and Phone Number.");
      return;
    }

    const brandArray = typeof newSup.brandsSupplied === "string"
      ? newSup.brandsSupplied.split(",").map((s) => s.trim()).filter(Boolean)
      : [];

    const created = {
      id: `custom-sup-${Date.now()}`,
      name: newSup.name.trim(),
      type: newSup.type,
      area: newSup.area,
      city: newSup.city || "Local",
      address: newSup.address || "Local Mandi Depot",
      contactPerson: newSup.contactPerson || "Proprietor",
      phone: newSup.phone.replace(/[^0-9]/g, ""),
      whatsapp: (newSup.whatsapp || newSup.phone).replace(/[^0-9]/g, ""),
      brandsSupplied: brandArray.length > 0 ? brandArray : ["General Kirana"],
      minOrderValue: Number(newSup.minOrderValue) || 1000,
      deliveryLeadTime: newSup.deliveryLeadTime || "Same-Day",
      deliveryDays: Number(newSup.deliveryDays) || 1,
      paymentTerms: newSup.paymentTerms || "Cash / UPI",
      returnPolicy: "Replacement on delivery check",
      rating: 5.0,
      isVerified: true,
      badge: "Shopkeeper Verified Local Distributor",
      isCustom: true,
      googleMapsQuery: `${newSup.name} ${newSup.city || ""}`,
    };

    onAddSupplier(created);
    setIsAddModalOpen(false);
    setNewSup({
      name: "",
      type: SUPPLIER_TYPES[1],
      area: "Local / Nearby Mandi (स्थानीय मंडी)",
      city: profile?.city || "Local",
      address: "",
      contactPerson: "",
      phone: "",
      whatsapp: "",
      brandsSupplied: "",
      minOrderValue: 1000,
      deliveryLeadTime: "24 Hours",
      deliveryDays: 1,
      paymentTerms: "Daily Cash / UPI",
    });
  };

  // Find products that match this supplier for one-click WhatsApp restock PO
  const getSupplierRestockItems = (supplier) => {
    if (!predictions || predictions.length === 0) return [];
    return predictions.filter((p) => {
      // Direct supplier name match
      if (p.supplierName && p.supplierName.toLowerCase() === supplier.name.toLowerCase()) {
        return p.urgency !== "LOW";
      }
      // Brand match
      if (Array.isArray(supplier.brandsSupplied)) {
        const matchesBrand = supplier.brandsSupplied.some((b) =>
          p.productName.toLowerCase().includes(b.toLowerCase()) ||
          b.toLowerCase().includes(p.productName.toLowerCase())
        );
        if (matchesBrand) return p.urgency !== "LOW";
      }
      return false;
    });
  };

  // Active area display label for search links
  const activeAreaQuery = selectedArea === "All Areas" ? (profile?.city || "India") : selectedArea.split("(")[0].trim();

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Suppliers & Mandi Directory
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Real Verified Contacts</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Connect directly with verified FMCG distributors, dairy depots, and mandi stockists for every category in your area
          </p>
          {hinglishMode && (
            <p className="text-xs text-amber-700 font-medium mt-0.5">
              अपने इलाके के सप्लायर, दूध डिपो, तेल और गल्ला मंडी के होलसेलर्स से सीधे फोन या व्हाट्सएप पर आर्डर करें।
            </p>
          )}
        </div>

        {/* Add Your Supplier Button */}
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Your Supplier</span>
        </button>
      </div>

      {/* Area & Category Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by supplier name, brand (e.g. Amul, Parle, Fortune), contact person, or market..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:outline-emerald-600 transition-all text-slate-900"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Area Selector Dropdown */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium shrink-0">
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              <span>Area:</span>
            </div>
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 border border-slate-200 font-semibold text-slate-800 focus:bg-white focus:outline-emerald-600"
            >
              {SUPPLIER_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 no-scrollbar">
          {SUPPLIER_TYPES.map((type) => {
            const isSelected = selectedType === type;
            const shortLabel = type.split(" (")[0];
            return (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                }`}
              >
                {shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* External Live Mandi Discovery Banners */}
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-200/80 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-700" />
            <span className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
              Looking for Wholesalers in Your Exact Colony / Market?
            </span>
          </div>
          <p className="text-xs text-slate-600">
            One-click real-time search for mandi traders, cash & carry, and stockists in <b>{activeAreaQuery}</b>:
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={buildExternalDirectoryUrl("indiamart", "kirana wholesale", activeAreaQuery)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold shadow-xs transition-colors"
          >
            <Store className="w-3.5 h-3.5 text-teal-600" />
            <span>IndiaMART Wholesalers</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>

          <a
            href={buildExternalDirectoryUrl("justdial", "fmcg distributors", activeAreaQuery)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold shadow-xs transition-colors"
          >
            <Phone className="w-3.5 h-3.5 text-amber-600" />
            <span>Justdial Distributors</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
        </div>
      </div>

      {/* Supplier Grid Count */}
      {suppliers.length > 0 && (
        <div className="flex items-center justify-between text-xs text-slate-500 px-1">
          <div>
            Showing <b className="text-slate-800">{filteredSuppliers.length}</b> of{" "}
            <b className="text-slate-800">{suppliers.length}</b> saved supplier{suppliers.length > 1 ? "s" : ""} in{" "}
            <span className="font-semibold text-emerald-800">{selectedArea}</span>
          </div>
        </div>
      )}

      {/* Supplier Cards Grid or Empty State */}
      {suppliers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-10 sm:p-14 text-center max-w-xl mx-auto space-y-4 my-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <Truck className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xl font-bold text-slate-900">
              No Suppliers Added Yet
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              Add your store's distributors, milk depots, bread agencies, and mandi wholesalers to easily place WhatsApp orders, call directly, and track delivery lead times.
            </p>
            {hinglishMode && (
              <p className="text-xs text-amber-700 font-medium pt-1">
                यहाँ अपनी दुकान के सप्लायर जोड़ें ताकि सीधे 1-क्लिक में फोन या व्हाट्सएप पर आर्डर भेज सकें।
              </p>
            )}
          </div>
          <div className="pt-2">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md shadow-emerald-200 hover:shadow-lg transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Your Supplier</span>
            </button>
          </div>
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <Truck className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No suppliers match this filter</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Try switching the Area to "All Areas" or clear your search query to see all your saved suppliers.
          </p>
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => {
                setSelectedArea("All Areas");
                setSelectedType("All Types");
                setSearchQuery("");
              }}
              className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-xl cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Supplier</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSuppliers.map((supplier) => {
            const restockItems = getSupplierRestockItems(supplier);
            const mapsUrl = buildGoogleMapsUrl(supplier.googleMapsQuery || supplier.address);
            const waOrderUrl = buildWhatsAppSupplierUrl(
              supplier.whatsapp || supplier.phone,
              profile?.storeName,
              restockItems.slice(0, 5)
            );

            return (
              <div
                key={supplier.id}
                className={`bg-white rounded-2xl border transition-all hover:shadow-md flex flex-col justify-between ${
                  supplier.isCustom
                    ? "border-emerald-300 shadow-xs ring-1 ring-emerald-100"
                    : "border-slate-200/90 shadow-xs"
                }`}
              >
                {/* Card Header */}
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                          {supplier.type.split(" (")[0]}
                        </span>
                        {supplier.badge && (
                          <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                            {supplier.badge}
                          </span>
                        )}
                        {supplier.isCustom && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                            Your Custom Distributor
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-base text-slate-900 mt-1.5 line-clamp-1">
                        {supplier.name}
                      </h3>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Store className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>Contact: <b>{supplier.contactPerson}</b></span>
                      </div>
                    </div>

                    {/* Rating & Delete if custom */}
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <div className="flex items-center gap-1 bg-amber-50 text-amber-800 px-2 py-0.5 rounded-md text-xs font-bold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span>{supplier.rating || 4.8}</span>
                      </div>
                      {supplier.isCustom && (
                        <button
                          onClick={() => onDeleteSupplier && onDeleteSupplier(supplier.id)}
                          title="Delete custom distributor"
                          className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Depot Address & Map Link */}
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs text-slate-600 space-y-1">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span className="line-clamp-2 leading-relaxed">{supplier.address}</span>
                    </div>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline pt-0.5"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>View Depot on Google Maps</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>

                  {/* Commercial Terms Grid */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                    <div className="bg-slate-50/80 p-2 rounded-lg border border-slate-100">
                      <div className="text-slate-400">Min Order (MOQ)</div>
                      <div className="font-bold text-slate-800 flex items-center gap-0.5 mt-0.5">
                        <span>{formatINR(supplier.minOrderValue)}</span>
                      </div>
                    </div>
                    <div className="bg-slate-50/80 p-2 rounded-lg border border-slate-100">
                      <div className="text-slate-400">Delivery Lead Time</div>
                      <div className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="truncate">{supplier.deliveryLeadTime}</span>
                      </div>
                    </div>
                  </div>

                  {/* Payment & Returns info */}
                  <div className="text-[11px] text-slate-500 space-y-0.5 border-t border-slate-100 pt-2">
                    <div><b>Payment Terms:</b> {supplier.paymentTerms}</div>
                    {supplier.returnPolicy && (
                      <div className="text-slate-500 truncate" title={supplier.returnPolicy}>
                        <b>Returns:</b> {supplier.returnPolicy}
                      </div>
                    )}
                  </div>

                  {/* Brands Supplied Tags */}
                  <div className="space-y-1 pt-1">
                    <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Brands & Products:
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(Array.isArray(supplier.brandsSupplied)
                        ? supplier.brandsSupplied
                        : [supplier.brandsSupplied]
                      ).map((brand, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700 font-medium"
                        >
                          {brand}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons (Direct Call & WhatsApp) */}
                <div className="p-4 bg-slate-50/70 border-t border-slate-100 rounded-b-2xl space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    {/* Call Button */}
                    <a
                      href={`tel:${supplier.phone}`}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold shadow-xs transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-blue-600" />
                      <span>Call {supplier.phone}</span>
                    </a>

                    {/* WhatsApp Button */}
                    <a
                      href={waOrderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>

                  {/* Restock items hint if any */}
                  {restockItems.length > 0 && (
                    <div className="flex items-center justify-between text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200/60">
                      <span>{restockItems.length} items in your store need restock from this distributor</span>
                      <button
                        onClick={() => onOpenWhatsAppModal(restockItems)}
                        className="font-bold underline hover:text-amber-900 cursor-pointer"
                      >
                        Send PO
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Custom Local Supplier Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-8">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">Add Your Supplier (सप्लायर जोड़ें)</h3>
                <p className="text-xs text-slate-300">
                  Save your local distributor, milk agency, bread vendor, or mandi trader contact details
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSupplier} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Distributor Agency Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Bhai Milk & Curd Agency"
                  value={newSup.name}
                  onChange={(e) => setNewSup({ ...newSup, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:outline-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Category Type *
                  </label>
                  <select
                    value={newSup.type}
                    onChange={(e) => setNewSup({ ...newSup, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:outline-emerald-600"
                  >
                    {SUPPLIER_TYPES.filter((t) => t !== "All Types").map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Area / Region *
                  </label>
                  <select
                    value={newSup.area}
                    onChange={(e) => setNewSup({ ...newSup, area: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:outline-emerald-600"
                  >
                    {SUPPLIER_AREAS.filter((a) => a !== "All Areas").map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Patel"
                    value={newSup.contactPerson}
                    onChange={(e) => setNewSup({ ...newSup, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:outline-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Phone Number (10 digits) *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9876543210"
                    value={newSup.phone}
                    onChange={(e) => setNewSup({ ...newSup, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:outline-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Depot / Shop Address & Market
                </label>
                <input
                  type="text"
                  placeholder="e.g. Shop No. 12, Main Mandi Gate, Delhi - 110027"
                  value={newSup.address}
                  onChange={(e) => setNewSup({ ...newSup, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:outline-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Brands / Products Supplied (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Amul Milk, Curd, Chaas, Paneer"
                  value={newSup.brandsSupplied}
                  onChange={(e) => setNewSup({ ...newSup, brandsSupplied: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:outline-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Min Order Value (₹ MOQ)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="1000"
                    value={newSup.minOrderValue}
                    onChange={(e) => setNewSup({ ...newSup, minOrderValue: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:outline-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Delivery Lead Time
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Same-Day Morning 6 AM"
                    value={newSup.deliveryLeadTime}
                    onChange={(e) => setNewSup({ ...newSup, deliveryLeadTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:outline-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment / Khata Terms
                </label>
                <input
                  type="text"
                  placeholder="e.g. Weekly Khata / UPI on Delivery"
                  value={newSup.paymentTerms}
                  onChange={(e) => setNewSup({ ...newSup, paymentTerms: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:outline-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
