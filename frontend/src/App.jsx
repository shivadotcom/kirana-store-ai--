import React, { useState, useMemo, useEffect } from "react";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import DashboardView from "./components/DashboardView";
import InventoryView from "./components/InventoryView";
import SalesView from "./components/SalesView";
import PredictorView from "./components/PredictorView";
import RestockView from "./components/RestockView";
import SuppliersView from "./components/SuppliersView";
import InsightsView from "./components/InsightsView";
import SettingsView from "./components/SettingsView";

// Modals
import ProductModal from "./components/ProductModal";
import LogSaleModal from "./components/LogSaleModal";
import CsvImportModal from "./components/CsvImportModal";
import WhatsAppSlipModal from "./components/WhatsAppSlipModal";
import FormulaModal from "./components/FormulaModal";
import ClearanceRadarModal from "./components/ClearanceRadarModal";
import FefoBatchModal from "./components/FefoBatchModal";
import RewardsModal from "./components/RewardsModal";
import ScanGrnDrawer from "./components/ScanGrnDrawer";
import DayCloseModal from "./components/DayCloseModal";
import { deductStockFefo, addBatchFefo } from "./utils/fefoHelper";
import { commitGrnBatch } from "./utils/inboundEngine";
import {
  loadGamification,
  saveGamification,
  processDailyLogin,
  processSaleRecorded,
  awardAchievement,
} from "./utils/gamification";

// Utilities & Data
import {
  loadStoreProfile,
  saveStoreProfile,
  loadProducts,
  saveProducts,
  loadSales,
  saveSales,
  loadOrders,
  saveOrders,
  loadSuppliers,
  saveSuppliers,
  saveCustomers,
  resetToSampleData,
  clearAllData,
} from "./utils/storage";

import {
  predictAllProducts,
  calculateDashboardSummary,
} from "./utils/calculator";

import { generateSmartInsights } from "./utils/insights";
import { getStoredLanguage, saveStoredLanguage, getTranslation } from "./utils/i18n";

import { CheckCircle2, AlertCircle, Info, Sparkles, Store } from "lucide-react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./firebase";
import { INITIAL_PRODUCTS, INITIAL_CUSTOMERS } from "./data/initialData";
import AuthView from "./components/AuthView";
import LandingView from "./components/LandingView";
import MobileBottomNav from "./components/MobileBottomNav";
import CustomerStorefrontView from "./components/CustomerStorefrontView";
import CustomersView, { getTransactionRating } from "./components/CustomersView";
import DeliveriesView from "./components/DeliveriesView";
import ShopOnboardingModal from "./components/ShopOnboardingModal";
import RoleSwitchModal from "./components/RoleSwitchModal";
import { canAccessTab, getDefaultTabForRole, canViewCost, canDelete } from "./utils/roles";
import {
  readLocalDeliveries,
  saveLocalDelivery,
  generateOrderId,
} from "./utils/deliveryHelper";
import {
  readInboundLog,
  saveInboundLog,
} from "./utils/storeAnalytics";
import {
  loadStoreDataFromCloud,
  syncStoreProfile,
  syncPublicStorefront,
  syncGamificationCloud,
  syncProduct,
  deleteProductCloud,
  syncSale,
  deleteSaleCloud,
  syncOrder,
  syncSupplier,
  deleteSupplierCloud,
  syncCustomer,
  deleteCustomerCloud,
  syncBatchSales,
  clearAllCloudCollections,
  seedSampleStoreCloud,
  subscribeIncomingOrders,
  submitIncomingOrder,
  updateIncomingOrder,
} from "./utils/firestoreSync";

export default function App() {
  // Check if opened via public customer QR storefront link (?shop=<uid>)
  const [publicShopId, setPublicShopId] = useState(() =>
    new URLSearchParams(window.location.search).get("shop") || ""
  );

  // Firebase Auth & Cloud Store State
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [incomingOrders, setIncomingOrders] = useState([]);
  const [deliveriesSyncError, setDeliveriesSyncError] = useState("");
  const [inboundLog, setInboundLog] = useState([]);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [activeRole, setActiveRole] = useState(() => {
    try {
      const saved = localStorage.getItem("kiranastock_active_role_v1");
      return saved === "staff" || saved === "rider" ? saved : "owner";
    } catch {
      return "owner";
    }
  });
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState("login");
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  const handleInstallPwa = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    setDeferredInstallPrompt(null);
  };

  // Navigation & Preferences (persist active tab in URL hash + localStorage so refresh stays on the same page)
  const VALID_TABS = [
    "dashboard",
    "inventory",
    "sales",
    "predictor",
    "restock",
    "suppliers",
    "deliveries",
    "customers",
    "insights",
    "settings",
  ];
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const hashTab = (window.location.hash || "").replace(/^#/, "").trim();
      if (VALID_TABS.includes(hashTab)) return hashTab;
      const saved = localStorage.getItem("kiranastock_active_tab_v1");
      if (saved && VALID_TABS.includes(saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return "dashboard";
  });

  useEffect(() => {
    if (publicShopId) return;
    try {
      localStorage.setItem("kiranastock_active_tab_v1", activeTab);
      const targetHash = `#${activeTab}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, "", targetHash);
      }
    } catch {
      // ignore storage/history errors
    }
  }, [activeTab, publicShopId]);
  const [currentLanguage, setCurrentLanguage] = useState(() => getStoredLanguage());
  const hinglishMode = currentLanguage === "hi" || currentLanguage === "hinglish";

  // Translation helper function
  const t = (key) => getTranslation(key, currentLanguage);

  const handleSelectLanguage = (langCode) => {
    setCurrentLanguage(langCode);
    saveStoredLanguage(langCode);
    showToast(`App language switched to ${langCode.toUpperCase()}`);
  };

  // Core Data State (Isolated per authenticated shopkeeper; empty until cloud session loads)
  const [profile, setProfile] = useState({ storeName: "", ownerName: "", targetStockDays: 14, currency: "₹" });
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [targetDays, setTargetDays] = useState(14);

  // Toast Notifications
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [isLogSaleModalOpen, setIsLogSaleModalOpen] = useState(false);
  const [preselectedSaleProductId, setPreselectedSaleProductId] = useState(null);

  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);

  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [whatsAppItems, setWhatsAppItems] = useState([]);
  const [whatsAppCustomQuantities, setWhatsAppCustomQuantities] = useState({});

  const [isFormulaModalOpen, setIsFormulaModalOpen] = useState(false);
  const [inspectingPrediction, setInspectingPrediction] = useState(null);

  const [isClearanceModalOpen, setIsClearanceModalOpen] = useState(false);
  const [isFefoModalOpen, setIsFefoModalOpen] = useState(false);
  const [isGrnDrawerOpen, setIsGrnDrawerOpen] = useState(false);
  const [isDayCloseOpen, setIsDayCloseOpen] = useState(false);
  const [processedGrnCommitIds, setProcessedGrnCommitIds] = useState([]);
  const [fefoProduct, setFefoProduct] = useState(null);

  // Gamification & Rewards State
  const [gamification, setGamification] = useState({ xp: 0, streak: 1, maxStreak: 1, unlockedAchievements: {}, history: [] });
  const [isRewardsModalOpen, setIsRewardsModalOpen] = useState(false);

  const resetClientStoreState = () => {
    setProfile({ storeName: "", ownerName: "", targetStockDays: 14, currency: "₹" });
    setProducts([]);
    setSales([]);
    setOrders([]);
    setSuppliers([]);
    setCustomers([]);
    setTargetDays(14);
    setGamification({ xp: 0, streak: 1, maxStreak: 1, unlockedAchievements: {}, history: [] });
    clearAllData();
    try {
      [
        "kiranastock_products_v1",
        "kiranastock_sales_v1",
        "kiranastock_orders_v1",
        "kiranastock_profile_v1",
        "kiranastock_suppliers_v1",
        "kiranastock_customers_v1",
        "kiranastock_gamification_v1",
      ].forEach((k) => localStorage.removeItem(k));
    } catch (_) {}
  };

  // Listen to Firebase Auth state and load per-shopkeeper isolated Firestore data
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);

      if (firebaseUser) {
        setCloudLoading(true);
        try {
          const cloudData = await loadStoreDataFromCloud(firebaseUser);
          setProfile(cloudData.profile);
          setProducts(cloudData.products);
          setSales(cloudData.sales);
          setOrders(cloudData.orders);
          setSuppliers(cloudData.suppliers);
          setCustomers(cloudData.customers || []);
          setTargetDays(cloudData.profile?.targetStockDays || 14);
          syncPublicStorefront(firebaseUser.uid, cloudData.profile, cloudData.products).catch(console.error);

          const { updatedState, events } = processDailyLogin(cloudData.gamification);
          setGamification(updatedState);
          if (events && events.length > 0) {
            syncGamificationCloud(firebaseUser.uid, updatedState).catch(console.error);
            events.forEach((ev) => {
              showToast(`🎉 ${ev.title} (+${ev.xp} XP)`, "success");
            });
          }
        } catch (err) {
          console.error("Failed to load store data from Firestore:", err);
          showToast("Could not sync with cloud. Check Firestore rules.", "error");
        } finally {
          setCloudLoading(false);
        }
      } else {
        resetClientStoreState();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setActiveRole("owner");
      try {
        localStorage.removeItem("kiranastock_active_role_v1");
        localStorage.removeItem("kiranastock_active_tab_v1");
      } catch {
        // ignore storage errors
      }
      setShowAuth(false);
      setActiveTab("dashboard");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  // 1. AI Predictions (Deterministic mathematical calculations)
  const predictions = useMemo(() => {
    return predictAllProducts(products, sales, targetDays, orders);
  }, [products, sales, targetDays, orders]);

  // 2. Dashboard Aggregate Metrics
  const summary = useMemo(() => {
    return calculateDashboardSummary(predictions, sales);
  }, [predictions, sales]);

  // 3. Smart Natural Language Insights
  const insights = useMemo(() => {
    return generateSmartInsights(predictions, sales, profile);
  }, [predictions, sales, profile]);

  // --- Handlers ---

  // Add / Edit Product (keeping FEFO batches in sync with stock, expiry & GS1 batchNo)
  const handleSaveProduct = (productData) => {
    const today = new Date().toISOString().split("T")[0];
    let updated;
    let savedProd;
    if (editingProduct) {
      savedProd = { ...editingProduct, ...productData };
      // If product has only 1 default batch or stock/expiry changed without multi-batch edits, sync batch
      const existingBatches = Array.isArray(editingProduct.batches) ? editingProduct.batches : [];
      if (existingBatches.length <= 1) {
        savedProd.batches = [
          {
            id: existingBatches[0]?.id || `batch-${editingProduct.id}-default`,
            batchNo: productData.batchNo || existingBatches[0]?.batchNo || (productData.barcode ? `LOT-${productData.barcode.slice(-4)}` : "LOT-01"),
            quantity: Math.max(0, Number(productData.currentStock) || 0),
            expiryDate: productData.expiryDate || "",
            receivedDate: existingBatches[0]?.receivedDate || today,
            purchasePrice: Number(productData.purchasePrice) || 0,
          },
        ];
      }
      updated = products.map((p) =>
        p.id === editingProduct.id ? savedProd : p
      );
      showToast(`Updated "${productData.name}" successfully!`);
    } else {
      // Prevent duplicate SKU listings: match existing item by exact barcode (8+ digits) or normalized name
      const cleanBarcode = String(productData.barcode || "").replace(/[^0-9]/g, "");
      const cleanName = String(productData.name || "").trim().toLowerCase().replace(/\s+/g, " ");
      const existingDup = products.find((p) => {
        const pBc = String(p.barcode || "").replace(/[^0-9]/g, "");
        const pName = String(p.name || "").trim().toLowerCase().replace(/\s+/g, " ");
        if (cleanBarcode.length >= 8 && pBc && pBc === cleanBarcode) return true;
        return Boolean(cleanName && pName === cleanName);
      });

      const addQty = Math.max(0, Number(productData.currentStock) || 0);
      const addCost = Number(productData.purchasePrice) || 0;

      if (existingDup) {
        const receivedDate = productData.receivedDate || today;
        const batchNo =
          String(productData.batchNo || "").trim() ||
          `LOT-${today.replace(/-/g, "").slice(2)}-${(existingDup.batches?.length || 0) + 1}`;
        const withMeta = {
          ...existingDup,
          purchasePrice: addCost > 0 ? addCost : existingDup.purchasePrice,
          sellingPrice:
            Number(productData.sellingPrice) > 0
              ? Number(productData.sellingPrice)
              : existingDup.sellingPrice,
          barcode: existingDup.barcode || productData.barcode || "",
          images:
            Array.isArray(productData.images) && productData.images.length > 0
              ? productData.images
              : existingDup.images || [],
        };
        const prevBatchCount = Array.isArray(existingDup.batches) ? existingDup.batches.length : 0;
        savedProd = addBatchFefo(withMeta, {
          batchNo,
          quantity: addQty,
          expiryDate: productData.expiryDate || "",
          receivedDate,
          purchasePrice: addCost,
        });
        const mergedSameBatch = savedProd.batches.length === prevBatchCount;
        updated = products.map((p) => (p.id === existingDup.id ? savedProd : p));
        showToast(
          mergedSameBatch
            ? `Merged +${addQty} into existing lot ${batchNo} of "${existingDup.name}" (no duplicate)!`
            : `Added lot ${batchNo} (+${addQty}) to "${existingDup.name}" (FEFO+FIFO sorted)!`
        );
        if (addQty > 0) {
          appendInboundEntries([
            {
              id: `inb-${Date.now()}-${existingDup.id}`,
              date: receivedDate,
              productId: existingDup.id,
              productName: existingDup.name,
              qty: addQty,
              batchNo,
              unitCost: addCost,
              totalCost: addQty * addCost,
              source: "manual_restock",
            },
          ]);
        }
      } else {
        const newId = `prod-${Date.now()}`;
        const initBatch = {
          id: `batch-${newId}-init`,
          batchNo: productData.batchNo || (productData.barcode ? `LOT-${productData.barcode.slice(-4)}` : "LOT-01"),
          quantity: addQty,
          expiryDate: productData.expiryDate || "",
          receivedDate: today,
          purchasePrice: addCost,
        };
        savedProd = {
          ...productData,
          id: newId,
          lastRestockedDate: today,
          status: "active",
          batches: [initBatch],
        };
        updated = [savedProd, ...products];
        showToast(`Added "${productData.name}" to inventory!`);
        if (addQty > 0) {
          appendInboundEntries([
            {
              id: `inb-${Date.now()}-${newId}`,
              date: today,
              productId: newId,
              productName: productData.name,
              qty: addQty,
              unitCost: addCost,
              totalCost: addQty * addCost,
              source: "manual_add",
            },
          ]);
        }
      }
    }
    if (editingProduct) {
      const deltaQty =
        (Number(productData.currentStock) || 0) -
        (Number(editingProduct.currentStock) || 0);
      if (deltaQty > 0) {
        const cost = Number(productData.purchasePrice) || 0;
        appendInboundEntries([
          {
            id: `inb-${Date.now()}-${savedProd.id}`,
            date: today,
            productId: savedProd.id,
            productName: savedProd.name,
            qty: deltaQty,
            unitCost: cost,
            totalCost: deltaQty * cost,
            source: "manual_restock",
          },
        ]);
      }
    }
    setProducts(updated);
    saveProducts(updated);
    if (user) {
      syncProduct(user.uid, savedProd).catch(console.error);
      syncPublicStorefront(user.uid, profile, updated).catch(console.error);
    }
    setEditingProduct(null);
  };

  // Merge existing duplicate product rows (by exact barcode or normalized name), summing stock & combining FEFO batches
  const handleMergeDuplicateProducts = () => {
    const map = new Map();
    const removedIds = [];
    const updatedProducts = [];

    products.forEach((p) => {
      const cleanBarcode = String(p.barcode || "").replace(/[^0-9]/g, "");
      const cleanName = String(p.name || "").trim().toLowerCase().replace(/\s+/g, " ");
      const key = cleanBarcode.length >= 8 ? `bc:${cleanBarcode}` : `name:${cleanName}`;

      if (map.has(key)) {
        const target = map.get(key);
        const existingBatches = Array.isArray(target.batches) ? target.batches : [];
        const dupBatches = Array.isArray(p.batches) && p.batches.length > 0
          ? p.batches
          : [
              {
                id: `batch-merged-${p.id}`,
                batchNo: p.barcode ? `LOT-${p.barcode.slice(-4)}` : "MERGED",
                quantity: Math.max(0, Number(p.currentStock) || 0),
                expiryDate: p.expiryDate || "",
                receivedDate: p.lastRestockedDate || new Date().toISOString().split("T")[0],
                purchasePrice: Number(p.purchasePrice) || 0,
              },
            ];
        target.currentStock = (Number(target.currentStock) || 0) + (Number(p.currentStock) || 0);
        target.batches = [...existingBatches, ...dupBatches];
        if (!target.barcode && p.barcode) target.barcode = p.barcode;
        if ((!target.images || target.images.length === 0) && Array.isArray(p.images) && p.images.length > 0) {
          target.images = p.images;
        }
        removedIds.push(p.id);
      } else {
        const copy = { ...p };
        map.set(key, copy);
        updatedProducts.push(copy);
      }
    });

    if (removedIds.length === 0) {
      showToast("No duplicate SKUs found!", "info");
      return;
    }

    setProducts(updatedProducts);
    saveProducts(updatedProducts);
    if (user) {
      updatedProducts.forEach((p) => syncProduct(user.uid, p).catch(console.error));
      removedIds.forEach((id) => deleteProductCloud(user.uid, id).catch(console.error));
      syncPublicStorefront(user.uid, profile, updatedProducts).catch(console.error);
    }
    showToast(`Merged ${removedIds.length} duplicate SKU${removedIds.length === 1 ? "" : "s"} & combined batches!`);
  };

  // Delete Product
  const handleDeleteProduct = (productId, productName) => {
    if (window.confirm(`Are you sure you want to remove "${productName}" from inventory?`)) {
      const updated = products.filter((p) => p.id !== productId);
      setProducts(updated);
      saveProducts(updated);
      if (user) deleteProductCloud(user.uid, productId).catch(console.error);
      showToast(`Removed "${productName}" from inventory.`, "info");
    }
  };

  // Quick Inline Stock Adjustment (+1 / -1)
  const handleQuickAdjustStock = (productId, delta) => {
    let adjustedProd = null;
    const updated = products.map((p) => {
      if (p.id === productId) {
        const newStock = Math.max(0, p.currentStock + delta);
        adjustedProd = { ...p, currentStock: newStock };
        return adjustedProd;
      }
      return p;
    });
    setProducts(updated);
    saveProducts(updated);
    if (user && adjustedProd) syncProduct(user.uid, adjustedProd).catch(console.error);
  };

  // Apply Clearance Promotional Discount Price
  const handleApplyClearanceDiscount = (productId, discountPrice) => {
    const prod = products.find((p) => p.id === productId);
    let updatedProd = null;
    const updated = products.map((p) => {
      if (p.id === productId) {
        updatedProd = {
          ...p,
          sellingPrice: discountPrice,
          clearanceDiscountPrice: discountPrice,
        };
        return updatedProd;
      }
      return p;
    });
    setProducts(updated);
    saveProducts(updated);
    if (user && updatedProd) syncProduct(user.uid, updatedProd).catch(console.error);
    showToast(`Reduced price of "${prod?.name || 'Item'}" to ₹${discountPrice} for quick clearance!`);

    // Gamification achievement: Zero Waste Hero
    const ach = awardAchievement(gamification, "clearance_saver");
    if (ach.awarded) {
      setGamification(ach.updatedState);
      if (user) syncGamificationCloud(user.uid, ach.updatedState).catch(console.error);
      setTimeout(() => {
        showToast(`🏆 Achievement Unlocked: Zero Waste Hero! (+${ach.event.xp} XP)`, "success");
      }, 500);
    }
  };

  // Normalize 10-digit Indian phone number as unique customer key
  const normalizePhone = (p) => {
    const digits = String(p || "").replace(/\D/g, "");
    return digits.length >= 10 ? digits.slice(-10) : digits;
  };

  // Log Customer Sale (decrements product stock using FEFO, updates Customer CRM & records transaction)
  const handleRecordSale = (saleData) => {
    const { newCustomer, ...cleanSaleData } = saleData;
    let resolvedCustomerId = cleanSaleData.customerId || "";
    let resolvedCustomerName = cleanSaleData.customerName || "";

    // Update or create CRM customer if linked (deduplicating by normalized phone)
    if (newCustomer && newCustomer.name) {
      const normPhone = normalizePhone(newCustomer.phone);
      const existingByPhone = normPhone
        ? customers.find((c) => normalizePhone(c.phone) === normPhone)
        : null;

      if (existingByPhone) {
        const nextSpend = (Number(existingByPhone.totalSpend) || 0) + (cleanSaleData.totalAmount || 0);
        const nextOrders = (Number(existingByPhone.totalOrders) || 0) + 1;
        const mergedCust = {
          ...existingByPhone,
          name: existingByPhone.name || newCustomer.name,
          address: newCustomer.address || existingByPhone.address || "",
          landmark: newCustomer.landmark || existingByPhone.landmark || "",
          totalSpend: nextSpend,
          totalOrders: nextOrders,
          rating: getTransactionRating({ totalSpend: nextSpend, totalOrders: nextOrders }),
          khataBalance:
            (Number(existingByPhone.khataBalance) || 0) +
            (cleanSaleData.paymentMode === "Khata" ? cleanSaleData.totalAmount || 0 : 0),
          lastVisit: cleanSaleData.date,
        };
        resolvedCustomerId = mergedCust.id;
        resolvedCustomerName = mergedCust.name;
        const updatedCusts = customers.map((c) => (c.id === mergedCust.id ? mergedCust : c));
        setCustomers(updatedCusts);
        saveCustomers(updatedCusts);
        if (user) syncCustomer(user.uid, mergedCust).catch(console.error);
      } else {
        const initSpend = cleanSaleData.totalAmount || 0;
        const createdCust = {
          id: normPhone ? `cust-${normPhone}` : `cust-${Date.now()}`,
          name: newCustomer.name,
          phone: normPhone || newCustomer.phone || "",
          address: newCustomer.address || "",
          landmark: newCustomer.landmark || "",
          rating: getTransactionRating({ totalSpend: initSpend, totalOrders: 1 }),
          notes: "",
          totalSpend: initSpend,
          totalOrders: 1,
          khataBalance: cleanSaleData.paymentMode === "Khata" ? initSpend : 0,
          lastVisit: cleanSaleData.date,
        };
        resolvedCustomerId = createdCust.id;
        resolvedCustomerName = createdCust.name;
        const updatedCusts = [createdCust, ...customers];
        setCustomers(updatedCusts);
        saveCustomers(updatedCusts);
        if (user) syncCustomer(user.uid, createdCust).catch(console.error);
      }
    } else if (resolvedCustomerId) {
      let updatedCustObj = null;
      const updatedCusts = customers.map((c) => {
        if (c.id === resolvedCustomerId) {
          const nextSpend = (Number(c.totalSpend) || 0) + (cleanSaleData.totalAmount || 0);
          const nextOrders = (Number(c.totalOrders) || 0) + 1;
          updatedCustObj = {
            ...c,
            totalSpend: nextSpend,
            totalOrders: nextOrders,
            rating: getTransactionRating({ totalSpend: nextSpend, totalOrders: nextOrders }),
            khataBalance:
              (Number(c.khataBalance) || 0) +
              (cleanSaleData.paymentMode === "Khata" ? cleanSaleData.totalAmount || 0 : 0),
            lastVisit: cleanSaleData.date,
          };
          return updatedCustObj;
        }
        return c;
      });
      setCustomers(updatedCusts);
      saveCustomers(updatedCusts);
      if (user && updatedCustObj) syncCustomer(user.uid, updatedCustObj).catch(console.error);
    }

    // Normalize multi-item cart or single-item sale payload
    const saleItems =
      Array.isArray(cleanSaleData.items) && cleanSaleData.items.length > 0
        ? cleanSaleData.items
        : [
            {
              productId: cleanSaleData.productId,
              productName: cleanSaleData.productName,
              quantity: cleanSaleData.quantity,
              sellingPrice: cleanSaleData.sellingPrice,
              totalAmount: cleanSaleData.totalAmount,
            },
          ];

    const storeKey = user?.uid || "local";
    const posOrderId = cleanSaleData.orderId || generateOrderId(storeKey, "POS");
    const billGroupId = `bill-${Date.now()}`;
    const { items: _omitItems, ...sharedBillFields } = cleanSaleData;
    const newSalesEntries = saleItems.map((item, idx) => {
      const prodRef = products.find((p) => p.id === item.productId);
      return {
        ...sharedBillFields,
        orderId: posOrderId,
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        purchasePrice:
          item.purchasePrice !== undefined
            ? Number(item.purchasePrice) || 0
            : Number(prodRef?.purchasePrice) || 0,
        sellingPrice: item.sellingPrice,
        totalAmount: item.totalAmount,
        billGroupId,
        customerId: resolvedCustomerId,
        customerName: resolvedCustomerName,
        id: `sale-${Date.now()}-${idx}`,
      };
    });

    const updatedSales = [...newSalesEntries, ...sales];
    setSales(updatedSales);
    saveSales(updatedSales);

    // Auto decrement currentStock via FEFO (First Expired, First Out) for all items in bill
    let fefoDeductionLog = [];
    const changedProductIds = new Set();
    let updatedProducts = [...products];

    saleItems.forEach((item) => {
      updatedProducts = updatedProducts.map((p) => {
        if (p.id === item.productId) {
          const fefoRes = deductStockFefo(p, item.quantity);
          fefoDeductionLog = [...fefoDeductionLog, ...fefoRes.deductionLog];
          changedProductIds.add(p.id);
          return fefoRes.updatedProduct;
        }
        return p;
      });
    });

    setProducts(updatedProducts);
    saveProducts(updatedProducts);
    if (user) {
      newSalesEntries.forEach((s) => syncSale(user.uid, s).catch(console.error));
      updatedProducts
        .filter((p) => changedProductIds.has(p.id))
        .forEach((changedProd) => syncProduct(user.uid, changedProd).catch(console.error));
    }

    // Push in-store POS Home Delivery orders into the unified Deliveries queue
    // Tagged syncedToSales/Crm/Inventory=true so marking Delivered never double-counts.
    if (cleanSaleData.deliveryType === "home_delivery") {
      const mode = String(cleanSaleData.paymentMode || "Cash");
      const isKhata = mode.toLowerCase() === "khata";
      const matchedCust = resolvedCustomerId
        ? customers.find((c) => c.id === resolvedCustomerId)
        : null;
      const nowIso = new Date().toISOString();
      const posDeliveryOrder = {
        id: posOrderId,
        orderId: posOrderId,
        channel: "pos",
        source: "pos_delivery",
        billGroupId,
        status: "new",
        customerName: resolvedCustomerName || "Walk-in Customer",
        customerPhone: newCustomer?.phone || matchedCust?.phone || "",
        customerAddress:
          cleanSaleData.deliveryNote || newCustomer?.address || matchedCust?.address || "",
        items: saleItems.map((i) => {
          const qty = Number(i.quantity) || 1;
          const unitPrice = Number(i.sellingPrice) || 0;
          return {
            id: i.productId,
            productId: i.productId,
            name: i.productName,
            qty,
            quantity: qty,
            sellingPrice: unitPrice,
            price: unitPrice,
            lineTotal: Number(i.totalAmount ?? unitPrice * qty),
          };
        }),
        subtotal: Number(cleanSaleData.totalAmount) || 0,
        deliveryFee: 0,
        handlingFee: 0,
        grandTotal: Number(cleanSaleData.totalAmount) || 0,
        paymentMode: mode,
        paymentPref: isKhata ? "Khata" : mode,
        paymentStatus: isKhata ? "khata" : "collected",
        isPrepaid: !isKhata,
        committedMinutes: Number(profile?.deliveryTimeMinutes || 15),
        orderedAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
        // Already posted by POS — prevent double-counting in syncDeliveredOrdersToCore
        syncedToSales: true,
        syncedToCrm: true,
        syncedToInventory: true,
      };
      saveLocalDelivery(storeKey, posDeliveryOrder);
      setIncomingOrders((prev) => [
        posDeliveryOrder,
        ...prev.filter((o) => (o.orderId || o.id) !== posOrderId),
      ]);
      if (user) {
        submitIncomingOrder(user.uid, posDeliveryOrder).catch(() => {});
      }
      showToast(`Sent #${posOrderId} to Deliveries queue (${isKhata ? "Khata Due" : `Paid ${mode}`})!`, "info");
    }

    // Gamification: Award XP per sale, evaluate daily milestones (5, 10, 20, 50) & revenue growth
    const todayStr = new Date().toISOString().split("T")[0];
    const yest = new Date();
    yest.setDate(yest.getDate() - 1);
    const yesterdayStr = yest.toISOString().split("T")[0];

    const todaySales = updatedSales.filter((s) => s.date === todayStr && !s.voided);
    const yestSales = updatedSales.filter((s) => s.date === yesterdayStr && !s.voided);
    const todayRev = todaySales.reduce((acc, s) => acc + (s.totalAmount || 0), 0);
    const yestRev = yestSales.reduce((acc, s) => acc + (s.totalAmount || 0), 0);

    const { updatedState: gameUpdated, events: gameEvents } = processSaleRecorded(gamification, {
      todayTotalCount: todaySales.length,
      todayRevenue: todayRev,
      yesterdayRevenue: yestRev,
    });
    setGamification(gameUpdated);
    if (user) syncGamificationCloud(user.uid, gameUpdated).catch(console.error);

    if (saleItems.length > 1) {
      const totalUnits = saleItems.reduce((acc, i) => acc + (Number(i.quantity) || 0), 0);
      showToast(`Logged ${saleItems.length} items (${totalUnits} units • ₹${cleanSaleData.totalAmount}) via FEFO!`);
    } else if (fefoDeductionLog.length > 0) {
      const details = fefoDeductionLog
        .map((b) => `${b.deductedQty} from ${b.batchNo} (Exp: ${b.expiryDate || "N/A"})`)
        .join(", ");
      showToast(`FEFO Picked: Sold ${saleItems[0].quantity} units (${details})`);
    } else {
      showToast(`Logged sale: ${saleItems[0].quantity} units of "${saleItems[0].productName}"`);
    }

    if (gameEvents && gameEvents.length > 0) {
      gameEvents.forEach((ev, idx) => {
        setTimeout(() => {
          showToast(`⚡ ${ev.title}`, "success");
        }, 500 * (idx + 1));
      });
    }
  };

  // Update product batches from FEFO Batch Manager
  const handleUpdateProductBatches = (updatedProduct) => {
    const updated = products.map((p) => (p.id === updatedProduct.id ? updatedProduct : p));
    setProducts(updated);
    saveProducts(updated);
    if (user) syncProduct(user.uid, updatedProduct).catch(console.error);
    setFefoProduct(updatedProduct);
    showToast(`Updated FEFO batches for "${updatedProduct.name}"!`);
  };

  // Idempotent Atomic GRN Inbound Commit
  const handleCommitGrn = (queueRows, commitId) => {
    const result = commitGrnBatch({
      commitId,
      processedCommitIds: processedGrnCommitIds,
      storeProducts: products,
      queueRows,
    });
    if (result.skippedDuplicate) {
      showToast("GRN already committed (duplicate skipped).", "info");
      return;
    }
    setProcessedGrnCommitIds(result.processedCommitIds);
    setProducts(result.updatedProducts);
    saveProducts(result.updatedProducts);
    if (user) {
      result.changedProducts.forEach((p) => syncProduct(user.uid, p).catch(console.error));
      syncPublicStorefront(user.uid, profile, result.updatedProducts).catch(console.error);
    }
    const enrichNote = result.enrichmentQueued > 0 ? ` • ${result.enrichmentQueued} flagged Enrich later` : "";
    const grnDate = new Date().toISOString().split("T")[0];
    const grnEntries = (queueRows || [])
      .filter((r) => (Number(r.qty) || 0) > 0)
      .map((r, idx) => {
        const qty = Number(r.qty) || 0;
        const unitCost = Number(r.purchasePrice || r.cost || 0);
        return {
          id: `inb-grn-${commitId || Date.now()}-${idx}`,
          date: grnDate,
          productId: r.productId || r.barcode || r.sku || "",
          productName: r.name || "GRN Item",
          qty,
          unitCost,
          totalCost: qty * unitCost,
          source: "grn",
        };
      });
    appendInboundEntries(grnEntries);
    showToast(`Committed ${result.committedCount} GRN item(s) to FEFO batches${enrichNote}!`);
  };

  // Import Sales CSV
  const handleImportSalesCsv = (validRows) => {
    const newSales = validRows.map((r, i) => ({
      id: `csv-${Date.now()}-${i}`,
      date: r.date,
      productId: r.productId,
      productName: r.productName,
      quantity: r.quantity,
      sellingPrice: r.sellingPrice,
      totalAmount: r.totalAmount,
      paymentMode: r.paymentMode,
      importedCsv: true,
    }));

    const updatedSales = [...newSales, ...sales];
    setSales(updatedSales);
    saveSales(updatedSales);
    if (user) syncBatchSales(user.uid, newSales).catch(console.error);
    showToast(`Successfully imported ${validRows.length} sales records!`);
  };

  // Delete Sale
  const handleDeleteSale = (saleId) => {
    const updated = sales.filter((s) => s.id !== saleId);
    setSales(updated);
    saveSales(updated);
    if (user) deleteSaleCloud(user.uid, saleId).catch(console.error);
    showToast("Sales entry deleted.", "info");
  };

  // Owner-PIN Protected Edit Sale (adjusts stock & customer CRM difference)
  const handleEditSale = (saleId, updates) => {
    const oldSale = sales.find((s) => s.id === saleId);
    if (!oldSale || oldSale.voided) return;

    const editedSale = {
      ...oldSale,
      ...updates,
      editedAt: new Date().toISOString(),
    };

    const updatedSales = sales.map((s) => (s.id === saleId ? editedSale : s));
    setSales(updatedSales);
    saveSales(updatedSales);
    if (user) syncSale(user.uid, editedSale).catch(console.error);

    // Adjust product stock AND FEFO batches by quantity difference
    const qtyDiff = (Number(oldSale.quantity) || 0) - (Number(editedSale.quantity) || 0);
    if (qtyDiff !== 0) {
      let changedProd = null;
      const updatedProducts = products.map((p) => {
        if (p.id === oldSale.productId) {
          if (qtyDiff > 0) {
            changedProd = addBatchFefo(p, {
              batchNo: "ADJ-EDIT",
              quantity: qtyDiff,
              expiryDate: p.expiryDate || "",
              purchasePrice: p.purchasePrice || 0,
            });
          } else {
            changedProd = deductStockFefo(p, Math.abs(qtyDiff)).updatedProduct;
          }
          return changedProd;
        }
        return p;
      });
      setProducts(updatedProducts);
      saveProducts(updatedProducts);
      if (user && changedProd) {
        syncProduct(user.uid, changedProd).catch(console.error);
        syncPublicStorefront(user.uid, profile, updatedProducts).catch(console.error);
      }
    }

    // Adjust linked customer CRM spend/Khata if applicable
    if (oldSale.customerId) {
      const oldAmt = Number(oldSale.totalAmount) || 0;
      const newAmt = Number(editedSale.totalAmount) || 0;
      const oldKhata = oldSale.paymentMode === "Khata" ? oldAmt : 0;
      const newKhata = editedSale.paymentMode === "Khata" ? newAmt : 0;
      let updatedCust = null;
      const updatedCusts = customers.map((c) => {
        if (c.id === oldSale.customerId) {
          const nextSpend = Math.max(0, (Number(c.totalSpend) || 0) + (newAmt - oldAmt));
          updatedCust = {
            ...c,
            totalSpend: nextSpend,
            rating: getTransactionRating({ totalSpend: nextSpend, totalOrders: c.totalOrders || 0 }),
            khataBalance: Math.max(0, (Number(c.khataBalance) || 0) + (newKhata - oldKhata)),
          };
          return updatedCust;
        }
        return c;
      });
      setCustomers(updatedCusts);
      saveCustomers(updatedCusts);
      if (user && updatedCust) syncCustomer(user.uid, updatedCust).catch(console.error);
    }

    showToast(`Updated bill for "${editedSale.productName}" (Audit logged).`);
  };

  // Owner-PIN Protected Void Sale (keeps audit trail, restores stock, reverses customer spend/Khata)
  const handleVoidSale = (saleId, voidReason) => {
    const oldSale = sales.find((s) => s.id === saleId);
    if (!oldSale || oldSale.voided) return;

    const voidedSale = {
      ...oldSale,
      voided: true,
      voidReason,
      voidedAt: new Date().toISOString(),
    };

    const updatedSales = sales.map((s) => (s.id === saleId ? voidedSale : s));
    setSales(updatedSales);
    saveSales(updatedSales);
    if (user) syncSale(user.uid, voidedSale).catch(console.error);

    // Restore stock back to shelf AND FEFO batches (zero shelf vs batch drift)
    let restoredProd = null;
    const updatedProducts = products.map((p) => {
      if (p.id === oldSale.productId) {
        restoredProd = addBatchFefo(p, {
          batchNo: "VOID-RESTORE",
          quantity: Number(oldSale.quantity) || 0,
          expiryDate: p.expiryDate || "",
          purchasePrice: p.purchasePrice || 0,
        });
        return restoredProd;
      }
      return p;
    });
    setProducts(updatedProducts);
    saveProducts(updatedProducts);
    if (user && restoredProd) {
      syncProduct(user.uid, restoredProd).catch(console.error);
      syncPublicStorefront(user.uid, profile, updatedProducts).catch(console.error);
    }

    // Reverse linked customer CRM spend/Khata
    if (oldSale.customerId) {
      const oldAmt = Number(oldSale.totalAmount) || 0;
      let updatedCust = null;
      const updatedCusts = customers.map((c) => {
        if (c.id === oldSale.customerId) {
          const nextOrders = Math.max(0, (Number(c.totalOrders) || 0) - 1);
          const nextSpend = Math.max(0, (Number(c.totalSpend) || 0) - oldAmt);
          updatedCust = {
            ...c,
            totalOrders: nextOrders,
            totalSpend: nextSpend,
            rating: getTransactionRating({ totalSpend: nextSpend, totalOrders: nextOrders }),
            khataBalance:
              oldSale.paymentMode === "Khata"
                ? Math.max(0, (Number(c.khataBalance) || 0) - oldAmt)
                : c.khataBalance || 0,
          };
          return updatedCust;
        }
        return c;
      });
      setCustomers(updatedCusts);
      saveCustomers(updatedCusts);
      if (user && updatedCust) syncCustomer(user.uid, updatedCust).catch(console.error);
    }

    showToast(`Voided bill & restored +${oldSale.quantity} units to stock.`, "info");
  };

  // Mark Product as Ordered (in-transit)
  const handleMarkAsOrdered = (productId, quantity) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    const deliveryDays = prod.deliveryDays || 2;
    const expected = new Date();
    expected.setDate(expected.getDate() + deliveryDays);

    const newOrder = {
      id: `ord-${Date.now()}`,
      productId: prod.id,
      productName: prod.name,
      supplierName: prod.supplierName || "Distributor",
      orderDate: new Date().toISOString().split("T")[0],
      expectedDelivery: expected.toISOString().split("T")[0],
      quantity: quantity || 20,
      cost: (quantity || 20) * prod.purchasePrice,
      status: "ordered",
    };

    const updatedOrders = [newOrder, ...orders.filter((o) => o.productId !== productId)];
    setOrders(updatedOrders);
    saveOrders(updatedOrders);
    if (user) syncOrder(user.uid, newOrder).catch(console.error);
    showToast(`Marked ${quantity} ${prod.unit} of "${prod.name}" as Ordered!`);
  };

  // Mark Product as Restocked (received from distributor - inserts new batch into FEFO order)
  const handleMarkAsRestocked = (productId, quantity, newBatchInfo = {}) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    const receivedQty = Math.max(0, Number(quantity) || 0);
    const orderedQty = Number(newBatchInfo.orderedQty ?? receivedQty);
    const shortQty = Math.max(0, orderedQty - receivedQty);
    const actualCost =
      newBatchInfo.unitCost !== undefined && Number(newBatchInfo.unitCost) > 0
        ? Number(newBatchInfo.unitCost)
        : Number(prod.purchasePrice) || 0;
    const todayStr = new Date().toISOString().split("T")[0];

    const newBatch = {
      quantity: receivedQty,
      batchNo: newBatchInfo.batchNo || `LOT-${Math.floor(1000 + Math.random() * 9000)}`,
      expiryDate: newBatchInfo.expiryDate || prod.expiryDate || "",
      purchasePrice: actualCost,
      receivedDate: todayStr,
    };

    let updatedProd = null;
    const updatedProducts = products.map((p) => {
      if (p.id === productId) {
        const withCost = { ...p, purchasePrice: actualCost };
        updatedProd = receivedQty > 0 ? addBatchFefo(withCost, newBatch) : withCost;
        return updatedProd;
      }
      return p;
    });
    setProducts(updatedProducts);
    saveProducts(updatedProducts);

    if (receivedQty > 0) {
      appendInboundEntries([
        {
          id: `inb-po-${Date.now()}-${productId}`,
          date: todayStr,
          productId,
          productName: prod.name,
          qty: receivedQty,
          orderedQty,
          shortQty,
          unitCost: actualCost,
          totalCost: receivedQty * actualCost,
          note: newBatchInfo.note || "",
          source: "po_receipt",
        },
      ]);
    }

    if (user) {
      if (updatedProd) syncProduct(user.uid, updatedProd).catch(console.error);
      syncPublicStorefront(user.uid, profile, updatedProducts).catch(console.error);
    }

    // Remove pending order if any
    const updatedOrders = orders.filter((o) => o.productId !== productId);
    setOrders(updatedOrders);
    saveOrders(updatedOrders);
    if (shortQty > 0) {
      showToast(
        `Received ${receivedQty}/${orderedQty} of "${prod.name}" (short by ${shortQty}).`
      );
    } else {
      showToast(`Received +${receivedQty} "${prod.name}" into stock!`);
    }
  };

  // Save Store Profile
  const handleSaveProfile = (newProfile) => {
    setProfile(newProfile);
    saveStoreProfile(newProfile);
    if (user) {
      syncStoreProfile(user.uid, newProfile).catch(console.error);
      syncPublicStorefront(user.uid, newProfile, products).catch(console.error);
    }
    if (newProfile.targetStockDays) {
      setTargetDays(newProfile.targetStockDays);
    }
    showToast("Store profile updated successfully!");
  };

  // Add Custom Local Supplier
  const handleAddSupplier = (newSup) => {
    const updated = [newSup, ...suppliers];
    setSuppliers(updated);
    saveSuppliers(updated);
    if (user) syncSupplier(user.uid, newSup).catch(console.error);
    showToast(`Added distributor "${newSup.name}"!`);
  };

  // Delete Custom Supplier
  const handleDeleteSupplier = (supId) => {
    const updated = suppliers.filter((s) => s.id !== supId);
    setSuppliers(updated);
    saveSuppliers(updated);
    if (user) deleteSupplierCloud(user.uid, supId).catch(console.error);
    showToast("Supplier removed.", "info");
  };

  // Save / Update CRM Customer (enforcing phone number as unique key to prevent duplicates)
  const handleSaveCustomer = (customerData) => {
    const normPhone = normalizePhone(customerData.phone);
    const cleanCustomer = {
      ...customerData,
      phone: normPhone || customerData.phone,
    };

    const existingById = customers.find((c) => c.id === cleanCustomer.id);
    const existingByPhone = normPhone
      ? customers.find((c) => normalizePhone(c.phone) === normPhone && c.id !== cleanCustomer.id)
      : null;

    let finalCustomer = cleanCustomer;
    let updated;

    if (existingById) {
      finalCustomer = {
        ...cleanCustomer,
        rating: getTransactionRating(cleanCustomer),
      };
      updated = customers.map((c) => (c.id === cleanCustomer.id ? finalCustomer : c));
    } else if (existingByPhone) {
      // Merge into existing customer with same phone (preserve order history & Khata)
      const mergedSpend = existingByPhone.totalSpend || 0;
      const mergedOrders = existingByPhone.totalOrders || 0;
      finalCustomer = {
        ...existingByPhone,
        ...cleanCustomer,
        id: existingByPhone.id,
        totalSpend: mergedSpend,
        totalOrders: mergedOrders,
        rating: getTransactionRating({ totalSpend: mergedSpend, totalOrders: mergedOrders }),
        khataBalance: existingByPhone.khataBalance || 0,
      };
      updated = customers.map((c) => (c.id === existingByPhone.id ? finalCustomer : c));
    } else {
      finalCustomer = {
        ...cleanCustomer,
        id: normPhone ? `cust-${normPhone}` : cleanCustomer.id || `cust-${Date.now()}`,
        rating: getTransactionRating(cleanCustomer),
      };
      updated = [finalCustomer, ...customers];
    }

    setCustomers(updated);
    saveCustomers(updated);
    if (user) syncCustomer(user.uid, finalCustomer).catch(console.error);
    showToast(
      existingById || existingByPhone
        ? `Updated "${finalCustomer.name}"!`
        : `Added "${finalCustomer.name}" to CRM!`
    );
  };

  // Load inbound log whenever active user changes
  useEffect(() => {
    setInboundLog(readInboundLog(user?.uid || "default"));
  }, [user?.uid]);

  // Auto-open 3-step onboarding once for brand-new stores with < 5 stocks
  useEffect(() => {
    if (!user || cloudLoading) return;
    const dismissedKey = `kiranastock_onboarding_dismissed_${user.uid}`;
    if (
      !profile?.onboardingCompleted &&
      products.length < 5 &&
      !localStorage.getItem(dismissedKey)
    ) {
      setIsOnboardingOpen(true);
    }
  }, [user?.uid, cloudLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleQuickAddCatalogProduct = (sku) => {
    const today = new Date().toISOString().split("T")[0];
    const expiryDate = new Date(
      Date.now() + (Number(sku.shelfLifeDays) || 180) * 86400000
    )
      .toISOString()
      .split("T")[0];
    handleSaveProduct({
      name: sku.name,
      category: sku.category || "Staples & Grains",
      unit: sku.unit || "Packets",
      currentStock: 10,
      minStock: 5,
      deliveryDays: 2,
      purchasePrice: Number(sku.defaultCost) || 50,
      sellingPrice: Number(sku.defaultMrp) || 60,
      barcode: sku.barcode || "",
      expiryDate,
      isFastExpirable: Boolean(sku.isFastExpirable),
      catalogSkuId: sku.catalogSkuId || null,
      supplierName: "",
      supplierPhone: "",
      lastRestockedDate: today,
    });
  };

  const appendInboundEntries = (entries = []) => {
    if (!entries.length) return;
    setInboundLog((prev) => {
      const next = [...entries, ...prev];
      saveInboundLog(user?.uid || "default", next);
      return next;
    });
  };

  const handleSwitchRole = (nextRole) => {
    setActiveRole(nextRole);
    try {
      localStorage.setItem("kiranastock_active_role_v1", nextRole);
    } catch {}
    if (!canAccessTab(nextRole, activeTab)) {
      setActiveTab(getDefaultTabForRole(nextRole));
    }
    showToast(
      `Switched to ${nextRole === "owner" ? "Owner" : nextRole === "staff" ? "Staff / Counter" : "Delivery Boy"} mode!`
    );
  };

  // Live subscription to incoming storefront delivery orders
  useEffect(() => {
    if (!user?.uid) {
      setIncomingOrders([]);
      setDeliveriesSyncError("");
      return;
    }
    const localInitial = readLocalDeliveries(user.uid);
    if (localInitial.length > 0) {
      setIncomingOrders(localInitial);
    }
    const unsubscribe = subscribeIncomingOrders(
      user.uid,
      (cloudOrders) => {
        setDeliveriesSyncError("");
        const mergedMap = new Map();
        readLocalDeliveries(user.uid).forEach((o) => mergedMap.set(o.orderId || o.id, o));
        cloudOrders.forEach((o) => mergedMap.set(o.orderId || o.id, o));
        setIncomingOrders(Array.from(mergedMap.values()));
      },
      (err) => {
        console.warn("Incoming orders listener unavailable (publish firestore.rules):", err);
        setDeliveriesSyncError("rules_pending");
        setIncomingOrders(readLocalDeliveries(user.uid));
      }
    );
    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [user?.uid]);

  const syncDeliveredOrdersToCore = (ordersToSync = [], options = { showFeedback: true }) => {
    const eligible = (ordersToSync || []).filter(
      (o) =>
        o &&
        o.channel !== "pos" &&
        o.status === "delivered" &&
        (!o.syncedToSales || !o.syncedToCrm || !o.syncedToInventory)
    );
    if (eligible.length === 0) {
      if (options.showFeedback) {
        showToast("All delivered orders are already synced to Sales & CRM!", "info");
      }
      return 0;
    }

    const existingSaleKeys = new Set(
      sales.map((s) => `${s.orderId || s.billGroupId || ""}::${s.productId || s.productName || ""}`)
    );
    const newSalesEntries = [];
    let updatedProducts = [...products];
    const changedProductIds = new Set();
    let updatedCustomers = [...customers];
    const changedCustomerIds = new Set();
    const orderPatches = [];

    eligible.forEach((order) => {
      const oid = order.orderId || order.id;
      const unavailableKeys = new Set(
        (order.unavailableItems || []).map((u) => u.id || u.name)
      );
      const deliveredItems = (order.items || []).filter(
        (item) => !unavailableKeys.has(item.id || item.name)
      );
      const saleDate = (order.deliveredAt || order.orderedAt || new Date().toISOString()).split("T")[0];
      const paymentMode =
        String(order.paymentPref || "").toLowerCase().includes("upi")
          ? "UPI / QR"
          : String(order.paymentPref || "").toLowerCase().includes("khata")
            ? "Khata"
            : "Cash";

      const normPhone = normalizePhone(order.customerPhone || "");
      const custId = normPhone
        ? `cust-${normPhone}`
        : `cust-on-${String(order.customerName || "guest").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

      // 1. Sync to CRM (deduped by phone + syncedOrderIds)
      let resolvedCustName = order.customerName || "Online Customer";
      if (!order.syncedToCrm) {
        const orderAmt = Number(order.grandTotal) || 0;
        const existingIdx = updatedCustomers.findIndex(
          (c) => (normPhone && normalizePhone(c.phone) === normPhone) || c.id === custId
        );
        if (existingIdx >= 0) {
          const c = updatedCustomers[existingIdx];
          const syncedIds = Array.isArray(c.syncedOrderIds) ? c.syncedOrderIds : [];
          if (!syncedIds.includes(oid)) {
            const nextSpend = (Number(c.totalSpend) || 0) + orderAmt;
            const nextOrders = (Number(c.totalOrders) || 0) + 1;
            const updatedCust = {
              ...c,
              name: c.name || resolvedCustName,
              address: order.customerAddress || c.address || "",
              totalSpend: nextSpend,
              totalOrders: nextOrders,
              rating: getTransactionRating({ totalSpend: nextSpend, totalOrders: nextOrders }),
              khataBalance:
                (Number(c.khataBalance) || 0) +
                (paymentMode === "Khata" && order.paymentStatus !== "collected" ? orderAmt : 0),
              lastVisit: saleDate,
              syncedOrderIds: [...syncedIds, oid],
            };
            updatedCustomers[existingIdx] = updatedCust;
            changedCustomerIds.add(updatedCust.id);
            resolvedCustName = updatedCust.name;
          }
        } else {
          const createdCust = {
            id: custId,
            name: resolvedCustName,
            phone: normPhone || order.customerPhone || "",
            address: order.customerAddress || "",
            landmark: "",
            notes: "Online Storefront Customer",
            totalSpend: orderAmt,
            totalOrders: 1,
            rating: getTransactionRating({ totalSpend: orderAmt, totalOrders: 1 }),
            khataBalance:
              paymentMode === "Khata" && order.paymentStatus !== "collected" ? orderAmt : 0,
            lastVisit: saleDate,
            syncedOrderIds: [oid],
          };
          updatedCustomers = [createdCust, ...updatedCustomers];
          changedCustomerIds.add(createdCust.id);
        }
      }

      // 2. Sync to Sales Data & Demand Tracking
      if (!order.syncedToSales) {
        deliveredItems.forEach((item, idx) => {
          const key = `${oid}::${item.id || item.name}`;
          if (existingSaleKeys.has(key)) return;
          existingSaleKeys.add(key);

          const prodRef = updatedProducts.find((p) => p.id === item.id);
          const qty = Number(item.qty) || 0;
          const unitPrice = Number(item.sellingPrice) || 0;
          newSalesEntries.push({
            id: `sale-${oid}-${idx}`,
            billGroupId: oid,
            orderId: oid,
            source: "online",
            date: saleDate,
            productId: item.id,
            productName: item.name,
            quantity: qty,
            purchasePrice: Number(prodRef?.purchasePrice) || 0,
            sellingPrice: unitPrice,
            totalAmount: unitPrice * qty,
            paymentMode,
            customerId: custId,
            customerName: resolvedCustName,
            customerPhone: normPhone || order.customerPhone || "",
          });
        });
      }

      // 3. Deduct FEFO Inventory Stock
      if (!order.syncedToInventory) {
        deliveredItems.forEach((item) => {
          updatedProducts = updatedProducts.map((p) => {
            if (p.id === item.id) {
              const fefoRes = deductStockFefo(p, Number(item.qty) || 0);
              changedProductIds.add(p.id);
              return fefoRes.updatedProduct;
            }
            return p;
          });
        });
      }

      orderPatches.push({
        orderId: oid,
        patch: {
          syncedToSales: true,
          syncedToCrm: true,
          syncedToInventory: true,
        },
      });
    });

    if (newSalesEntries.length > 0) {
      const nextSales = [...newSalesEntries, ...sales];
      setSales(nextSales);
      saveSales(nextSales);
      if (user) syncBatchSales(user.uid, newSalesEntries).catch(console.error);
    }

    if (changedCustomerIds.size > 0) {
      setCustomers(updatedCustomers);
      saveCustomers(updatedCustomers);
      if (user) {
        changedCustomerIds.forEach((cid) => {
          const obj = updatedCustomers.find((c) => c.id === cid);
          if (obj) syncCustomer(user.uid, obj).catch(console.error);
        });
      }
    }

    if (changedProductIds.size > 0) {
      setProducts(updatedProducts);
      saveProducts(updatedProducts);
      if (user) {
        changedProductIds.forEach((pid) => {
          const obj = updatedProducts.find((p) => p.id === pid);
          if (obj) syncProduct(user.uid, obj).catch(console.error);
        });
        syncPublicStorefront(user.uid, profile, updatedProducts).catch(console.error);
      }
    }

    if (orderPatches.length > 0) {
      const patchMap = new Map(orderPatches.map((p) => [p.orderId, p.patch]));
      setIncomingOrders((prev) =>
        prev.map((o) => {
          const oid = o.orderId || o.id;
          const p = patchMap.get(oid);
          if (p) {
            const next = { ...o, ...p };
            if (user?.uid) saveLocalDelivery(user.uid, next);
            return next;
          }
          return o;
        })
      );
      if (user?.uid) {
        orderPatches.forEach(({ orderId: oid, patch }) => {
          updateIncomingOrder(user.uid, oid, patch).catch(() => {});
        });
      }
    }

    if (options.showFeedback) {
      showToast(
        `Synced ${eligible.length} delivered order${eligible.length === 1 ? "" : "s"} to Sales, CRM & Stock!`
      );
    }
    return eligible.length;
  };

  const handleUpdateIncomingOrder = (orderId, patch) => {
    if (!user?.uid || !orderId) return;
    let updatedOrderObj = null;
    setIncomingOrders((prev) =>
      prev.map((o) => {
        if ((o.orderId || o.id) === orderId) {
          const updated = { ...o, ...patch };
          updatedOrderObj = updated;
          saveLocalDelivery(user.uid, updated);
          return updated;
        }
        return o;
      })
    );
    updateIncomingOrder(user.uid, orderId, patch).catch(() => {});

    // Auto-sync delivered orders directly to Sales, CRM & FEFO Inventory!
    if (patch.status === "delivered" && updatedOrderObj) {
      syncDeliveredOrdersToCore([updatedOrderObj], { showFeedback: false });
      showToast(`Order #${orderId} delivered & synced to Sales, CRM & Stock!`);
    } else if (patch.paymentStatus === "collected") {
      showToast(`Payment marked Collected for #${orderId}!`);
    } else if (patch.status) {
      showToast(`Order #${orderId} updated.`);
    }
  };

  // Delete CRM Customer (Owner PIN verified inside CustomersView)
  const handleDeleteCustomer = (custId, custName) => {
    const updated = customers.filter((c) => c.id !== custId);
    setCustomers(updated);
    saveCustomers(updated);
    if (user) deleteCustomerCloud(user.uid, custId).catch(console.error);
    showToast(`Removed "${custName}" from CRM.`, "info");
  };

  // Settle Khata (Udhar) Balance
  const handleSettleKhata = (custId) => {
    let settledObj = null;
    const updated = customers.map((c) => {
      if (c.id === custId) {
        settledObj = { ...c, khataBalance: 0 };
        return settledObj;
      }
      return c;
    });
    setCustomers(updated);
    saveCustomers(updated);
    if (user && settledObj) syncCustomer(user.uid, settledObj).catch(console.error);
    showToast(`Marked Khata as paid for "${settledObj?.name || "Customer"}"!`);
  };

  // Load 5 Sample Neighborhood Customers into CRM
  const handleLoadSampleCustomers = () => {
    setCustomers(INITIAL_CUSTOMERS);
    saveCustomers(INITIAL_CUSTOMERS);
    if (user) {
      INITIAL_CUSTOMERS.forEach((c) => syncCustomer(user.uid, c).catch(console.error));
    }
    showToast(`Loaded ${INITIAL_CUSTOMERS.length} neighborhood customers with landmarks!`);
  };

  // Quick 1-Click Starter Kirana Pack for New Stores (preserves store profile & suppliers)
  const handleLoadStarterPack = () => {
    setProducts(INITIAL_PRODUCTS);
    saveProducts(INITIAL_PRODUCTS);
    if (customers.length === 0) {
      setCustomers(INITIAL_CUSTOMERS);
      saveCustomers(INITIAL_CUSTOMERS);
      if (user) {
        INITIAL_CUSTOMERS.forEach((c) => syncCustomer(user.uid, c).catch(console.error));
      }
    }
    if (user) {
      seedSampleStoreCloud(user.uid, {
        products: INITIAL_PRODUCTS,
        sales,
        orders,
        profile,
        suppliers,
      }).catch(console.error);
    }
    showToast(`Loaded ${INITIAL_PRODUCTS.length} popular Indian kirana items! Ready for POS billing.`);
  };

  // Reset to Realistic Sample Dataset
  const handleResetSampleData = () => {
    if (window.confirm("Reset all data back to the realistic sample kirana store dataset?")) {
      const reset = resetToSampleData();
      if (reset) {
        setProducts(reset.products);
        setSales(reset.sales);
        setOrders(reset.orders);
        setProfile(reset.profile);
        setSuppliers(reset.suppliers);
        setTargetDays(reset.profile.targetStockDays);
        if (user) seedSampleStoreCloud(user.uid, reset).catch(console.error);
        showToast("Restored 15 Kirana products and 30-day realistic sales!");
      }
    }
  };

  // Clear All Data
  const handleClearAllData = () => {
    if (window.confirm("Are you sure you want to clear all data? This will empty all products and sales.")) {
      clearAllData();
      setProducts([]);
      setSales([]);
      setOrders([]);
      setSuppliers([]);
      if (user) clearAllCloudCollections(user.uid).catch(console.error);
      showToast("Cleared all store data.", "info");
    }
  };

  // Open WhatsApp Slip Modal
  const handleOpenWhatsAppModal = (items, customQuantities) => {
    setWhatsAppItems(items);
    setWhatsAppCustomQuantities(customQuantities || {});
    setIsWhatsAppModalOpen(true);
  };

  // Open Formula Inspector
  const handleInspectFormula = (prediction) => {
    setInspectingPrediction(prediction);
    setIsFormulaModalOpen(true);
  };

  if (publicShopId) {
    return (
      <CustomerStorefrontView
        storeId={publicShopId}
        onGoHome={() => {
          window.history.replaceState({}, "", window.location.pathname);
          setPublicShopId("");
        }}
      />
    );
  }

  if (authLoading || cloudLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans text-slate-800">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-md mb-3 animate-pulse">
          <Store className="w-6 h-6" />
        </div>
        <div className="text-sm font-bold text-slate-900">
          {authLoading ? "Checking store session..." : "Loading your store data..."}
        </div>
        <div className="text-xs text-slate-500 mt-1">Connecting securely to Firebase</div>
      </div>
    );
  }

  if (!user) {
    if (showAuth) {
      return (
        <AuthView
          key={authInitialMode}
          initialMode={authInitialMode}
          onBackToHome={() => setShowAuth(false)}
        />
      );
    }
    return (
      <LandingView
        currentLanguage={currentLanguage}
        onSelectLanguage={handleSelectLanguage}
        onStartFree={() => {
          setAuthInitialMode("signup");
          setShowAuth(true);
        }}
        onSignIn={() => {
          setAuthInitialMode("login");
          setShowAuth(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900">
      {/* 1. Left Sidebar (Fixed / Full Height) */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        restockCount={summary.productsNeedingRestock}
        deliveryRiskCount={summary.productsAtDeliveryRiskCount}
        activeDeliveryCount={
          incomingOrders.filter((o) => o.status !== "delivered" && o.status !== "cancelled").length
        }
        activeRole={activeRole}
        targetDays={targetDays}
        currentLanguage={currentLanguage}
        t={t}
        onOpenRewardsModal={() => setIsRewardsModalOpen(true)}
      />

      {/* 2. Main Right Content Area (Header + Active View) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        {/* Top Header */}
        <Header
          profile={profile}
          criticalCount={summary.productsRunningLow}
          clearanceCount={summary.clearanceUrgentItems?.length || 0}
          onOpenClearanceRadar={() => setIsClearanceModalOpen(true)}
          onOpenLogSale={() => {
            setPreselectedSaleProductId(null);
            setIsLogSaleModalOpen(true);
          }}
          onOpenAddProduct={() => {
            setEditingProduct(null);
            setIsProductModalOpen(true);
          }}
          currentLanguage={currentLanguage}
          onSelectLanguage={handleSelectLanguage}
          t={t}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          gamification={gamification}
          onOpenRewardsModal={() => setIsRewardsModalOpen(true)}
          activeRole={activeRole}
          onOpenRoleSwitcher={() => setIsRoleModalOpen(true)}
          userEmail={user?.email || ""}
          onLogout={handleLogout}
        />

        {/* Dynamic Main Workspace View */}
        <main className="flex-1 p-4 sm:p-5 lg:p-6 pb-28 sm:pb-28 lg:pb-6 min-w-0">
          {!canAccessTab(activeRole, activeTab) && (
            <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center space-y-3 max-w-md mx-auto mt-8">
              <div className="text-base font-bold text-slate-900">
                Restricted for {activeRole === "rider" ? "Delivery Boy" : "Staff"}
              </div>
              <p className="text-xs text-slate-500">
                Switch back to Owner mode using your Owner PIN to access this section.
              </p>
              <button
                type="button"
                onClick={() => setIsRoleModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Switch Role (Owner PIN)
              </button>
            </div>
          )}

          {canAccessTab(activeRole, "dashboard") && activeTab === "dashboard" && (
            <DashboardView
              summary={summary}
              predictions={predictions}
              sales={sales}
              insights={insights}
              inboundLog={inboundLog}
              incomingOrders={incomingOrders}
              customers={customers}
              products={products}
              ownerPin={profile?.ownerPin || "1234"}
              onOpenOnboarding={() => setIsOnboardingOpen(true)}
              setActiveTab={setActiveTab}
              onOpenClearanceRadar={() => setIsClearanceModalOpen(true)}
              onOpenLogSale={() => {
                setPreselectedSaleProductId(null);
                setIsLogSaleModalOpen(true);
              }}
              onOpenAddProduct={() => {
                setEditingProduct(null);
                setIsProductModalOpen(true);
              }}
              onOpenScanGrn={() => setIsGrnDrawerOpen(true)}
              onMarkAsOrdered={handleMarkAsOrdered}
              onLoadStarterPack={handleLoadStarterPack}
              hinglishMode={hinglishMode}
              t={t}
            />
          )}

          {canAccessTab(activeRole, "inventory") && activeTab === "inventory" && (
            <InventoryView
              products={products}
              predictions={predictions}
              userUid={user?.uid || ""}
              onMergeDuplicates={handleMergeDuplicateProducts}
              onOpenClearanceRadar={() => setIsClearanceModalOpen(true)}
              onOpenFefoModal={(prod) => {
                setFefoProduct(prod);
                setIsFefoModalOpen(true);
              }}
              onOpenAddProduct={() => {
                setEditingProduct(null);
                setIsProductModalOpen(true);
              }}
              onOpenScanGrn={() => setIsGrnDrawerOpen(true)}
              onOpenEditProduct={(prod) => {
                setEditingProduct(prod);
                setIsProductModalOpen(true);
              }}
              onDeleteProduct={handleDeleteProduct}
              onQuickAdjustStock={handleQuickAdjustStock}
              onOpenLogSale={(prodId) => {
                setPreselectedSaleProductId(prodId);
                setIsLogSaleModalOpen(true);
              }}
              hinglishMode={hinglishMode}
            />
          )}

          {canAccessTab(activeRole, "sales") && activeTab === "sales" && (
            <SalesView
              sales={sales}
              products={products}
              predictions={predictions}
              profile={profile}
              onOpenLogSale={() => {
                setPreselectedSaleProductId(null);
                setIsLogSaleModalOpen(true);
              }}
              onOpenCsvModal={() => setIsCsvModalOpen(true)}
              onOpenDayClose={() => setIsDayCloseOpen(true)}
              onEditSale={handleEditSale}
              onVoidSale={handleVoidSale}
              onDeleteSale={handleDeleteSale}
              hinglishMode={hinglishMode}
            />
          )}

          {canAccessTab(activeRole, "predictor") && activeTab === "predictor" && (
            <PredictorView
              predictions={predictions}
              targetDays={targetDays}
              setTargetDays={setTargetDays}
              onInspectFormula={handleInspectFormula}
              hinglishMode={hinglishMode}
            />
          )}

          {canAccessTab(activeRole, "restock") && activeTab === "restock" && (
            <RestockView
              predictions={predictions}
              orders={orders}
              suppliers={suppliers}
              profile={profile}
              onNavigateToSuppliers={() => setActiveTab("suppliers")}
              onMarkAsOrdered={handleMarkAsOrdered}
              onMarkAsRestocked={handleMarkAsRestocked}
              onOpenWhatsAppModal={handleOpenWhatsAppModal}
              hinglishMode={hinglishMode}
            />
          )}

          {canAccessTab(activeRole, "suppliers") && activeTab === "suppliers" && (
            <SuppliersView
              suppliers={suppliers}
              onAddSupplier={handleAddSupplier}
              onDeleteSupplier={handleDeleteSupplier}
              profile={profile}
              predictions={predictions}
              onOpenWhatsAppModal={handleOpenWhatsAppModal}
              hinglishMode={hinglishMode}
            />
          )}

          {canAccessTab(activeRole, "deliveries") && activeTab === "deliveries" && (
            <DeliveriesView
              orders={incomingOrders}
              profile={profile}
              onUpdateOrder={handleUpdateIncomingOrder}
              onSyncDeliveredOrders={() => syncDeliveredOrdersToCore(incomingOrders, { showFeedback: true })}
              onOpenSettings={() => setActiveTab("settings")}
              cloudSyncError={deliveriesSyncError}
            />
          )}

          {canAccessTab(activeRole, "customers") && activeTab === "customers" && (
            <CustomersView
              customers={customers}
              sales={sales}
              profile={profile}
              onSaveCustomer={handleSaveCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onSettleKhata={handleSettleKhata}
              onLoadSampleCustomers={handleLoadSampleCustomers}
            />
          )}

          {canAccessTab(activeRole, "insights") && activeTab === "insights" && (
            <InsightsView
              insights={insights}
              predictions={predictions}
              setActiveTab={setActiveTab}
              hinglishMode={hinglishMode}
              setHinglishMode={(nextVal) => handleSelectLanguage(nextVal ? "hi" : "en")}
            />
          )}

          {canAccessTab(activeRole, "settings") && activeTab === "settings" && (
            <SettingsView
              profile={profile}
              userUid={user?.uid || ""}
              onSaveProfile={handleSaveProfile}
              onResetSampleData={handleResetSampleData}
              onClearAllData={handleClearAllData}
              onLogout={handleLogout}
              productsCount={products.length}
              salesCount={sales.length}
              currentLanguage={currentLanguage}
              onSelectLanguage={handleSelectLanguage}
              t={t}
              hinglishMode={hinglishMode}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (< lg) */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        restockCount={summary.productsNeedingRestock}
        onOpenLogSale={() => {
          setPreselectedSaleProductId(null);
          setIsLogSaleModalOpen(true);
        }}
        onOpenRewardsModal={() => setIsRewardsModalOpen(true)}
        activeRole={activeRole}
        canInstallPwa={Boolean(deferredInstallPrompt)}
        onInstallPwa={handleInstallPwa}
        onLogout={handleLogout}
        storeName={profile?.storeName}
      />

      {/* 3. Toast Notification Pill */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-5 right-4 lg:right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-2xl bg-slate-900 text-white text-xs font-semibold shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200 max-w-[calc(100vw-2rem)]">
          {toast.type === "success" && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          {toast.type === "info" && <Info className="w-4 h-4 text-blue-400" />}
          {toast.type === "error" && <AlertCircle className="w-4 h-4 text-rose-400" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* 4. Modals */}
        <RoleSwitchModal
          open={isRoleModalOpen}
          onClose={() => setIsRoleModalOpen(false)}
          activeRole={activeRole}
          profile={profile}
          onSwitchRole={handleSwitchRole}
          onOpenSettings={() => {
            if (activeRole === "owner") setActiveTab("settings");
          }}
          onForgotPin={() => {
            setIsRoleModalOpen(false);
            handleLogout();
          }}
        />

      <ShopOnboardingModal
        open={isOnboardingOpen}
        onClose={() => {
          setIsOnboardingOpen(false);
          if (user?.uid) {
            localStorage.setItem(`kiranastock_onboarding_dismissed_${user.uid}`, "1");
          }
        }}
        profile={profile}
        products={products}
        currentLanguage={currentLanguage}
        onSelectLanguage={handleSelectLanguage}
        onSaveProfile={handleSaveProfile}
        onQuickAddCatalogProduct={handleQuickAddCatalogProduct}
        onOpenCustomAddProduct={() => {
          setEditingProduct(null);
          setIsProductModalOpen(true);
        }}
        onComplete={() => {
          showToast("🎉 Shop setup complete! Your storefront is ready.");
        }}
      />

      <ProductModal
        isOpen={isProductModalOpen}
        onClose={() => {
          setIsProductModalOpen(false);
          setEditingProduct(null);
        }}
        onSave={handleSaveProduct}
        editingProduct={editingProduct}
        suppliers={suppliers}
        existingProducts={products}
      />

      <LogSaleModal
        isOpen={isLogSaleModalOpen}
        onClose={() => {
          setIsLogSaleModalOpen(false);
          setPreselectedSaleProductId(null);
        }}
        products={products}
        profile={profile}
        customers={customers}
        onRecordSale={handleRecordSale}
        preselectedProductId={preselectedSaleProductId}
        onOpenAddProduct={() => {
          setEditingProduct(null);
          setIsProductModalOpen(true);
        }}
        onLoadStarterPack={handleLoadStarterPack}
        onLoadSampleCustomers={handleLoadSampleCustomers}
      />

      <CsvImportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        products={products}
        onImportConfirm={handleImportSalesCsv}
      />

      <WhatsAppSlipModal
        isOpen={isWhatsAppModalOpen}
        onClose={() => setIsWhatsAppModalOpen(false)}
        items={whatsAppItems}
        customQuantities={whatsAppCustomQuantities}
        profile={profile}
      />

      <FormulaModal
        isOpen={isFormulaModalOpen}
        onClose={() => {
          setIsFormulaModalOpen(false);
          setInspectingPrediction(null);
        }}
        productPrediction={inspectingPrediction}
        targetDays={targetDays}
      />

      <ClearanceRadarModal
        isOpen={isClearanceModalOpen}
        onClose={() => setIsClearanceModalOpen(false)}
        clearanceItems={summary.fastExpirableItems || []}
        profile={profile}
        onOpenLogSale={(prodId) => {
          setPreselectedSaleProductId(prodId);
          setIsLogSaleModalOpen(true);
        }}
        onApplyClearanceDiscount={handleApplyClearanceDiscount}
      />

      <DayCloseModal
        isOpen={isDayCloseOpen}
        onClose={() => setIsDayCloseOpen(false)}
        sales={sales}
        products={products}
        predictions={predictions}
        customers={customers}
        profile={profile}
      />

      <ScanGrnDrawer
        isOpen={isGrnDrawerOpen}
        onClose={() => setIsGrnDrawerOpen(false)}
        storeProducts={products}
        onCommitGrn={handleCommitGrn}
      />

      <FefoBatchModal
        isOpen={isFefoModalOpen}
        onClose={() => {
          setIsFefoModalOpen(false);
          setFefoProduct(null);
        }}
        product={fefoProduct}
        onUpdateProductBatches={handleUpdateProductBatches}
      />

      {/* Gamification XP & Rewards System Modal */}
      <RewardsModal
        isOpen={isRewardsModalOpen}
        onClose={() => setIsRewardsModalOpen(false)}
        gamification={gamification}
        todaySalesCount={summary.todaySalesCount || 0}
        todayRevenue={summary.todayRevenue || 0}
        yesterdayRevenue={summary.yesterdayRevenue || 0}
      />
    </div>
  );
}
