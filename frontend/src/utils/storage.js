// LocalStorage persistence for KiranaStock AI
import { INITIAL_PRODUCTS, SAMPLE_STORE_PROFILE, generatePastSales, INITIAL_ORDERS } from "../data/initialData";
import { INITIAL_SUPPLIERS } from "../data/supplierData";

const KEYS = {
  PRODUCTS: "kiranastock_products_v1",
  SALES: "kiranastock_sales_v1",
  ORDERS: "kiranastock_orders_v1",
  PROFILE: "kiranastock_profile_v1",
  SUPPLIERS: "kiranastock_suppliers_v1",
  CUSTOMERS: "kiranastock_customers_v1",
  CUSTOM_SAMPLE_INITIALIZED: "kiranastock_init_v1",
  SAMPLE_SUPPLIERS_CLEARED: "kiranastock_sample_suppliers_cleared_v1",
};

export function loadStoreProfile() {
  try {
    const raw = localStorage.getItem(KEYS.PROFILE);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error("Failed to load store profile", e);
  }
  return SAMPLE_STORE_PROFILE;
}

export function saveStoreProfile(profile) {
  try {
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  } catch (e) {
    console.error("Failed to save store profile", e);
  }
}

export function loadProducts() {
  try {
    const raw = localStorage.getItem(KEYS.PRODUCTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Ensure barcode, expiryDate, and fast-expirable fields are backfilled for sample items
        const enriched = parsed.map((p) => {
          const sample = INITIAL_PRODUCTS.find((init) => init.id === p.id);
          if (sample) {
            return {
              ...p,
              barcode: p.barcode || sample.barcode || "",
              expiryDate: p.expiryDate || sample.expiryDate || "",
              isFastExpirable: p.isFastExpirable ?? sample.isFastExpirable ?? false,
              clearanceDiscountPrice: p.clearanceDiscountPrice ?? sample.clearanceDiscountPrice ?? "",
              batches: p.batches || sample.batches || undefined,
            };
          }
          return p;
        });

        // Add new sample products (Bread, Buttermilk) if missing from stored products
        INITIAL_PRODUCTS.forEach((sample) => {
          if (!enriched.some((p) => p.id === sample.id)) {
            enriched.push(sample);
          }
        });

        // One-time cleanup of old pre-filled sample supplier names/phones
        if (!localStorage.getItem(KEYS.SAMPLE_SUPPLIERS_CLEARED)) {
          const samplePhones = new Set([
            "9876543210", "9823456789", "9811223344", "9845012345",
            "9876123456", "9899112233", "9822334455", "9833445566",
            "9812345678", "9877889900", "9855667788", "9866778899",
            "9844332211", "9811447788",
          ]);
          const cleaned = enriched.map((p) => {
            if (p.id && p.id.startsWith("prod-") && samplePhones.has((p.supplierPhone || "").trim())) {
              return { ...p, supplierName: "", supplierPhone: "" };
            }
            return p;
          });
          localStorage.setItem(KEYS.SAMPLE_SUPPLIERS_CLEARED, "1");
          saveProducts(cleaned);
          return cleaned;
        }

        return enriched;
      }
    }
  } catch (e) {
    console.error("Failed to load products", e);
  }
  // Initialize with sample products
  saveProducts(INITIAL_PRODUCTS);
  return INITIAL_PRODUCTS;
}

export function saveProducts(products) {
  try {
    localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
  } catch (e) {
    console.error("Failed to save products", e);
  }
}

export function loadSales(products = INITIAL_PRODUCTS) {
  try {
    const raw = localStorage.getItem(KEYS.SALES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.error("Failed to load sales", e);
  }
  // Generate realistic 30-day sales
  const sales = generatePastSales(products, 30);
  saveSales(sales);
  return sales;
}

export function saveSales(sales) {
  try {
    localStorage.setItem(KEYS.SALES, JSON.stringify(sales));
  } catch (e) {
    console.error("Failed to save sales", e);
  }
}

export function loadOrders() {
  try {
    const raw = localStorage.getItem(KEYS.ORDERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error("Failed to load orders", e);
  }
  saveOrders(INITIAL_ORDERS);
  return INITIAL_ORDERS;
}

export function saveOrders(orders) {
  try {
    localStorage.setItem(KEYS.ORDERS, JSON.stringify(orders));
  } catch (e) {
    console.error("Failed to save orders", e);
  }
}

export function loadSuppliers() {
  try {
    const raw = localStorage.getItem(KEYS.SUPPLIERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // Keep only user-added custom suppliers; purge all old dummy/pre-seeded suppliers (sup-1..sup-24)
        const userSuppliers = parsed.filter(
          (s) => s.isCustom === true && !s.id?.startsWith("sup-")
        );
        saveSuppliers(userSuppliers);
        return userSuppliers;
      }
    }
  } catch (e) {
    console.error("Failed to load suppliers", e);
  }
  saveSuppliers([]);
  return [];
}

export function saveSuppliers(suppliers) {
  try {
    localStorage.setItem(KEYS.SUPPLIERS, JSON.stringify(suppliers));
  } catch (e) {
    console.error("Failed to save suppliers", e);
  }
}

export function loadCustomers() {
  try {
    const raw = localStorage.getItem(KEYS.CUSTOMERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error("Failed to load customers", e);
  }
  return [];
}

export function saveCustomers(customers) {
  try {
    localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(customers));
  } catch (e) {
    console.error("Failed to save customers", e);
  }
}

/**
 * Reset all application state back to clean realistic sample dataset
 */
export function resetToSampleData() {
  try {
    localStorage.removeItem(KEYS.PRODUCTS);
    localStorage.removeItem(KEYS.SALES);
    localStorage.removeItem(KEYS.ORDERS);
    localStorage.removeItem(KEYS.PROFILE);
    localStorage.removeItem(KEYS.SUPPLIERS);

    const products = INITIAL_PRODUCTS;
    const sales = generatePastSales(products, 30);
    const orders = INITIAL_ORDERS;
    const profile = SAMPLE_STORE_PROFILE;
    const suppliers = INITIAL_SUPPLIERS;

    saveProducts(products);
    saveSales(sales);
    saveOrders(orders);
    saveStoreProfile(profile);
    saveSuppliers(suppliers);

    return { products, sales, orders, profile, suppliers };
  } catch (e) {
    console.error("Failed to reset sample data", e);
    return null;
  }
}

/**
 * Clear all data (empty store)
 */
export function clearAllData() {
  try {
    saveProducts([]);
    saveSales([]);
    saveOrders([]);
    return true;
  } catch (e) {
    console.error("Failed to clear data", e);
    return false;
  }
}

/**
 * Export full backup as JSON
 */
export function exportBackupJSON() {
  return JSON.stringify({
    version: "1.0",
    exportDate: new Date().toISOString(),
    profile: loadStoreProfile(),
    products: loadProducts(),
    sales: loadSales(),
    orders: loadOrders(),
    suppliers: loadSuppliers(),
  }, null, 2);
}

/**
 * Import backup JSON
 */
export function importBackupJSON(jsonString) {
  try {
    const data = JSON.parse(jsonString);
    if (data.products && Array.isArray(data.products)) {
      saveProducts(data.products);
    }
    if (data.sales && Array.isArray(data.sales)) {
      saveSales(data.sales);
    }
    if (data.orders && Array.isArray(data.orders)) {
      saveOrders(data.orders);
    }
    if (data.profile) {
      saveStoreProfile(data.profile);
    }
    if (data.suppliers && Array.isArray(data.suppliers)) {
      saveSuppliers(data.suppliers);
    }
    return { success: true, count: data.products?.length || 0 };
  } catch (e) {
    return { success: false, error: e.message };
  }
}
