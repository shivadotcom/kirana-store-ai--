// Kirana Supplier & Mandi Network Dataset
// Stores custom distributors added by the shopkeeper

export const SUPPLIER_TYPES = [
  "All Types",
  "Dairy & Cold (दूध/दही/छाछ)",
  "Bakery & Bread (ब्रेड/पाव)",
  "Staples & Grains (अनाज/दाल/चावल/आटा)",
  "FMCG & Snacks (बिस्कुट/मैगी/नमकीन)",
  "Edible Oils & Ghee (तेल/घी)",
  "Spices & Condiments (मसाले)",
  "Personal Care & Hygiene (साबुन/पेस्ट)",
  "Cleaning & Household (डिटर्जेंट/सफाई)",
  "Beverages & Cold Drinks (कोल्ड ड्रिंक्स/चाय)",
];

export const SUPPLIER_AREAS = [
  "All Areas",
  "Delhi NCR (Subhash Nagar, Chandni Chowk, Okhla)",
  "Mumbai MMR (Vashi APMC, Dadar, Borivali)",
  "Bengaluru (Yeshwanthpur APMC, KR Market)",
  "Pune (Market Yard, Gultekdi)",
  "Jaipur (Surajpole Mandi, Muhana)",
  "Lucknow (Alambagh Mandi, Chowk)",
  "Ahmedabad (Kalupur Mandi, Jamalpur)",
  "Local / Nearby Mandi (स्थानीय मंडी)",
];

// Default empty - Shopkeeper adds their own actual suppliers
export const INITIAL_SUPPLIERS = [];

// Helper to map product category to supplier type
export function mapCategoryToSupplierType(category) {
  if (!category) return null;
  const c = category.toLowerCase();
  if (c.includes("dairy") || c.includes("milk") || c.includes("cold")) return "Dairy & Cold (दूध/दही/छाछ)";
  if (c.includes("bakery") || c.includes("bread") || c.includes("pav") || c.includes("toast")) return "Bakery & Bread (ब्रेड/पाव)";
  if (c.includes("staples") || c.includes("grains") || c.includes("rice") || c.includes("sugar") || c.includes("flour") || c.includes("atta") || c.includes("dal")) return "Staples & Grains (अनाज/दाल/चावल/आटा)";
  if (c.includes("fmcg") || c.includes("snack") || c.includes("biscuit") || c.includes("maggi") || c.includes("noodle") || c.includes("confection")) return "FMCG & Snacks (बिस्कुट/मैगी/नमकीन)";
  if (c.includes("oil") || c.includes("ghee") || c.includes("edible")) return "Edible Oils & Ghee (तेल/घी)";
  if (c.includes("spice") || c.includes("masala") || c.includes("salt")) return "Spices & Condiments (मसाले)";
  if (c.includes("personal") || c.includes("hygiene") || c.includes("soap") || c.includes("paste") || c.includes("shampoo")) return "Personal Care & Hygiene (साबुन/पेस्ट)";
  if (c.includes("cleaning") || c.includes("detergent") || c.includes("household")) return "Cleaning & Household (डिटर्जेंट/सफाई)";
  if (c.includes("beverage") || c.includes("drink") || c.includes("tea") || c.includes("coffee") || c.includes("cold drink")) return "Beverages & Cold Drinks (कोल्ड ड्रिंक्स/चाय)";
  return "FMCG & Snacks (बिस्कुट/मैगी/नमकीन)";
}

// Helper to generate real WhatsApp order link
export function buildWhatsAppSupplierUrl(phone, storeName, items = []) {
  if (!phone) return null;
  const cleanPhone = phone.replace(/[^0-9]/g, "");
  const intlPhone = cleanPhone.startsWith("91") ? cleanPhone : `91${cleanPhone}`;
  
  let msg = `*Kirana Purchase Order (दुकान आर्डर)*\nFrom: *${storeName || "My Kirana Store"}*\nDate: ${new Date().toLocaleDateString("en-IN")}\n\n`;
  if (items.length > 0) {
    msg += `Items Required (सामान):\n`;
    items.forEach((item, idx) => {
      msg += `${idx + 1}. ${item.productName || item.name} - *${item.quantity || item.recommendedOrderQty} ${item.unit || "pkts"}*\n`;
    });
    msg += `\nPlease confirm rate & delivery time. Thank you!`;
  } else {
    msg += `Namaste Ji,\nI am placing a restocking order for my kirana store. Please share today's wholesale rate list and dispatch schedule.`;
  }
  
  return `https://wa.me/${intlPhone}?text=${encodeURIComponent(msg)}`;
}

// Helper to generate Google Maps query URL
export function buildGoogleMapsUrl(queryOrAddress) {
  if (!queryOrAddress) return "https://www.google.com/maps";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryOrAddress)}`;
}

// Helper to search wholesale mandis externally on IndiaMART or Justdial
export function buildExternalDirectoryUrl(platform, query, area = "") {
  const fullQuery = `${query} ${area}`.trim();
  if (platform === "indiamart") {
    return `https://dir.indiamart.com/search.mp?ss=${encodeURIComponent(fullQuery)}`;
  }
  if (platform === "justdial") {
    return `https://www.justdial.com/search?q=${encodeURIComponent(fullQuery)}`;
  }
  return "#";
}
