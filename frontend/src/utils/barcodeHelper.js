// Kirana Barcode and Expiry Date Utilities
// Supports GS1 Barcode parsing (AI 17/15 for Expiry Date) and Indian Kirana EAN-13 catalog

export const KIRANA_BARCODE_CATALOG = {
  "8901262010012": {
    name: "Amul Taaza Toned Milk (500ml)",
    category: "Dairy & Cold",
    unit: "Pouches",
    purchasePrice: 25,
    sellingPrice: 27,
    shelfLifeDays: 3, // Perishable
    isFastExpirable: true,
    supplierName: "",
  },
  "8901063012015": {
    name: "Britannia 100% Whole Wheat Bread (400g)",
    category: "Bakery & Bread",
    unit: "Packets",
    purchasePrice: 42,
    sellingPrice: 50,
    shelfLifeDays: 3, // Perishable Bread
    isFastExpirable: true,
    supplierName: "",
  },
  "8901262030010": {
    name: "Amul Masti Spiced Buttermilk (200ml)",
    category: "Dairy & Cold",
    unit: "Pouches",
    purchasePrice: 12,
    sellingPrice: 15,
    shelfLifeDays: 3, // Perishable Chaas
    isFastExpirable: true,
    supplierName: "",
  },
  "8901719101014": {
    name: "Parle-G Gluco Biscuits (800g)",
    category: "Snacks & Biscuits",
    unit: "Packets",
    purchasePrice: 68,
    sellingPrice: 78,
    shelfLifeDays: 180,
    supplierName: "",
  },
  "8901058852445": {
    name: "Maggi 2-Minute Masala Noodles (70g)",
    category: "Instant Food",
    unit: "Packets",
    purchasePrice: 12,
    sellingPrice: 14,
    shelfLifeDays: 240,
    supplierName: "",
  },
  "8901030010015": {
    name: "Tata Salt Vacuum Evaporated (1kg)",
    category: "Staples & Spices",
    unit: "Packets",
    purchasePrice: 24,
    sellingPrice: 28,
    shelfLifeDays: 730,
    supplierName: "",
  },
  "8906007280145": {
    name: "Fortune Sunlite Refined Sunflower Oil (1L)",
    category: "Oils & Ghee",
    unit: "Pouches",
    purchasePrice: 132,
    sellingPrice: 148,
    shelfLifeDays: 270,
    supplierName: "",
  },
  "8901314010523": {
    name: "Colgate Strong Teeth Toothpaste (150g)",
    category: "Personal Care",
    unit: "Pcs",
    purchasePrice: 88,
    sellingPrice: 105,
    shelfLifeDays: 730,
    supplierName: "",
  },
  "8901030383782": {
    name: "Surf Excel Quick Wash Detergent (1kg)",
    category: "Cleaning & Household",
    unit: "Packets",
    purchasePrice: 135,
    sellingPrice: 155,
    shelfLifeDays: 730,
    supplierName: "",
  },
  "8901764012234": {
    name: "Coca-Cola Original Taste (750ml PET)",
    category: "Beverages",
    unit: "Bottles",
    purchasePrice: 34,
    sellingPrice: 40,
    shelfLifeDays: 120,
    supplierName: "",
  },
  "8904063200124": {
    name: "Haldiram's Nagpur Aloo Bhujia (200g)",
    category: "Snacks & Biscuits",
    unit: "Packets",
    purchasePrice: 48,
    sellingPrice: 58,
    shelfLifeDays: 180,
    supplierName: "",
  },
};

/**
 * Decode Expiry Date from Barcode string
 * Supports:
 * 1. GS1 Application Identifier (17)YYMMDD or 17YYMMDD (Expiry date)
 * 2. GS1 Application Identifier (15)YYMMDD or 15YYMMDD (Best before date)
 * 3. 2D / QR code formatted string containing EXP:YYYY-MM-DD or EXP:DD/MM/YYYY
 * 4. Catalog fallback: matches EAN-13 barcode and estimates expiry based on shelf life
 */
export function decodeBarcodeExpiry(rawBarcode) {
  if (!rawBarcode || typeof rawBarcode !== "string") return null;

  const cleaned = rawBarcode.trim();

  // Pattern 1: GS1 (17)YYMMDD or (15)YYMMDD with parentheses
  const gs1ParenMatch = cleaned.match(/\((?:17|15)\)(\d{2})(\d{2})(\d{2})/);
  if (gs1ParenMatch) {
    const year = 2000 + parseInt(gs1ParenMatch[1], 10);
    const month = gs1ParenMatch[2].padStart(2, "0");
    const day = gs1ParenMatch[3].padStart(2, "0");
    return {
      expiryDate: `${year}-${month}-${day}`,
      source: "GS1 Barcode (AI 17/15 Expiry)",
    };
  }

  // Pattern 2: Text formatted EXP:YYYY-MM-DD or EXP:DD-MM-YYYY
  const textExpMatch = cleaned.match(/exp(?:iry)?:?\s*(\d{4})[-/.](\d{2})[-/.](\d{2})/i);
  if (textExpMatch) {
    return {
      expiryDate: `${textExpMatch[1]}-${textExpMatch[2]}-${textExpMatch[3]}`,
      source: "QR/Text Barcode Format",
    };
  }

  const textExpMatchDMY = cleaned.match(/exp(?:iry)?:?\s*(\d{2})[-/.](\d{2})[-/.](\d{4})/i);
  if (textExpMatchDMY) {
    return {
      expiryDate: `${textExpMatchDMY[3]}-${textExpMatchDMY[2]}-${textExpMatchDMY[1]}`,
      source: "QR/Text Barcode Format (DD-MM-YYYY)",
    };
  }

  // Pattern 3: Embedded GS1 string e.g. 01089012620100121726112810...
  // Look for "17" followed by 6 digits (YYMMDD)
  const embeddedGs1Match = cleaned.match(/17(\d{2})(\d{2})(\d{2})/);
  if (embeddedGs1Match) {
    const yy = parseInt(embeddedGs1Match[1], 10);
    const mm = parseInt(embeddedGs1Match[2], 10);
    const dd = parseInt(embeddedGs1Match[3], 10);
    // Sanity check: year between 24 and 35, month 1-12, day 1-31
    if (yy >= 24 && yy <= 35 && mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      const year = 2000 + yy;
      const month = String(mm).padStart(2, "0");
      const day = String(dd).padStart(2, "0");
      return {
        expiryDate: `${year}-${month}-${day}`,
        source: "GS1 AI 17 Data Stream",
      };
    }
  }

  // Pattern 4: Indian Kirana EAN-13 catalog lookup
  const digitsOnly = cleaned.replace(/[^0-9]/g, "");
  if (KIRANA_BARCODE_CATALOG[digitsOnly]) {
    const item = KIRANA_BARCODE_CATALOG[digitsOnly];
    const target = new Date();
    target.setDate(target.getDate() + (item.shelfLifeDays || 90));
    return {
      expiryDate: target.toISOString().split("T")[0],
      source: `Catalog (${item.shelfLifeDays}d shelf life)`,
      matchedCatalog: item,
    };
  }

  return null;
}

/**
 * Calculate status and days left for an expiry date
 */
export function getExpiryStatus(expiryDate) {
  if (!expiryDate) {
    return {
      daysLeft: null,
      status: "none",
      badge: "No Expiry Set",
      colorClass: "text-slate-400 bg-slate-50 border-slate-200",
      isExpiringSoon: false,
      isExpired: false,
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const exp = new Date(expiryDate);
  exp.setHours(0, 0, 0, 0);

  const diffTime = exp.getTime() - today.getTime();
  const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (daysLeft < 0) {
    return {
      daysLeft,
      status: "expired",
      badge: `Expired ${Math.abs(daysLeft)}d ago`,
      formattedDate: exp.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      colorClass: "text-rose-700 bg-rose-100 border-rose-300 font-bold",
      isExpiringSoon: true,
      isExpired: true,
    };
  } else if (daysLeft <= 3) {
    return {
      daysLeft,
      status: "critical",
      badge: daysLeft === 0 ? "Expires Today!" : `Expires in ${daysLeft}d!`,
      formattedDate: exp.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      colorClass: "text-rose-800 bg-rose-100 border-rose-300 font-bold animate-pulse",
      isExpiringSoon: true,
      isExpired: false,
    };
  } else if (daysLeft <= 14) {
    return {
      daysLeft,
      status: "soon",
      badge: `Exp: ${daysLeft} days`,
      formattedDate: exp.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      colorClass: "text-amber-800 bg-amber-100 border-amber-300 font-semibold",
      isExpiringSoon: true,
      isExpired: false,
    };
  } else if (daysLeft <= 45) {
    return {
      daysLeft,
      status: "warning",
      badge: `Exp: ${daysLeft} days`,
      formattedDate: exp.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      colorClass: "text-blue-700 bg-blue-50 border-blue-200",
      isExpiringSoon: false,
      isExpired: false,
    };
  } else {
    return {
      daysLeft,
      status: "safe",
      badge: exp.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      formattedDate: exp.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      colorClass: "text-emerald-700 bg-emerald-50 border-emerald-200",
      isExpiringSoon: false,
      isExpired: false,
    };
  }
}
