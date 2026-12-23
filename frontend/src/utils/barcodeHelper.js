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
function gs1DateToIso(yymmdd) {
  if (!/^\d{6}$/.test(yymmdd)) return "";
  const yy = parseInt(yymmdd.slice(0, 2), 10);
  const mm = parseInt(yymmdd.slice(2, 4), 10);
  const dd = parseInt(yymmdd.slice(4, 6), 10);
  if (mm < 1 || mm > 12) return "";
  const year = 2000 + yy;
  // GS1 allows day "00" meaning last day of month
  const day = dd === 0 ? new Date(year, mm, 0).getDate() : dd;
  if (day < 1 || day > 31) return "";
  return `${year}-${String(mm).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Full zero-cost GS1 2D Parser (DataMatrix, GS1-128, Digital Link QR, parenthesized AIs).
 * Extracts:
 * - (01) GTIN / Product ID (14 digits, also strips leading 0 for EAN-13 lookup)
 * - (10) Batch / Lot Number
 * - (11) Manufacturing Date (YYMMDD -> YYYY-MM-DD)
 * - (15)/(17) Best-Before / Expiry Date (YYMMDD -> YYYY-MM-DD)
 * - (392n) / (393n) Price / MRP (n = decimal places)
 */
export function parseGs1Barcode(rawBarcode) {
  if (!rawBarcode || typeof rawBarcode !== "string") return null;
  const raw = rawBarcode.trim();
  const result = {
    isGs1: false,
    gtin: "",
    lookupBarcode: raw,
    batchNo: "",
    mfgDate: "",
    expiryDate: "",
    mrp: null,
    source: "",
  };

  // 1. GS1 Digital Link URL: https://.../01/08901262010012/10/LOT-1?17=270131&11=260731&3922=61900
  if (/^https?:\/\//i.test(raw) && /\/01\/\d{8,14}/.test(raw)) {
    result.isGs1 = true;
    result.source = "GS1 Digital Link QR";
    const gtinM = raw.match(/\/01\/(\d{8,14})/);
    if (gtinM) {
      result.gtin = gtinM[1];
      result.lookupBarcode = gtinM[1].length === 14 && gtinM[1].startsWith("0") ? gtinM[1].slice(1) : gtinM[1];
    }
    const batchPath = raw.match(/\/10\/([^/?&#]+)/);
    if (batchPath) result.batchNo = decodeURIComponent(batchPath[1]);

    const qs = raw.includes("?") ? raw.split("?")[1].split("#")[0] : "";
    if (qs) {
      const params = new URLSearchParams(qs);
      if (params.get("10") && !result.batchNo) result.batchNo = params.get("10");
      if (params.get("11")) result.mfgDate = gs1DateToIso(params.get("11"));
      if (params.get("17")) result.expiryDate = gs1DateToIso(params.get("17"));
      else if (params.get("15")) result.expiryDate = gs1DateToIso(params.get("15"));
      for (const [k, v] of params.entries()) {
        const pm = k.match(/^39[23]([0-9])$/);
        if (pm && /^\d+$/.test(v)) {
          const decimals = Number(pm[1]);
          result.mrp = Number(v) / Math.pow(10, decimals);
          break;
        }
      }
    }
    return result;
  }

  // 2. Parenthesized GS1 Human-Readable Format: (01)...(17)...(10)...(3922)...
  if (/\((?:01|10|11|15|17|39[23][0-9])\)/.test(raw)) {
    result.isGs1 = true;
    result.source = "GS1 2D Barcode";
    const pairs = [...raw.matchAll(/\((\d{2,4})\)([^()]+)/g)];
    for (const [, ai, val] of pairs) {
      const cleanVal = val.trim();
      if (ai === "01" && /^\d{8,14}$/.test(cleanVal)) {
        result.gtin = cleanVal;
        result.lookupBarcode = cleanVal.length === 14 && cleanVal.startsWith("0") ? cleanVal.slice(1) : cleanVal;
      } else if (ai === "10") {
        result.batchNo = cleanVal;
      } else if (ai === "11") {
        result.mfgDate = gs1DateToIso(cleanVal);
      } else if (ai === "17" || (ai === "15" && !result.expiryDate)) {
        result.expiryDate = gs1DateToIso(cleanVal);
      } else if (/^39[23]([0-9])$/.test(ai) && /^\d+$/.test(cleanVal)) {
        const decimals = Number(ai.slice(3));
        const amountStr = ai.startsWith("393") && cleanVal.length > 3 ? cleanVal.slice(3) : cleanVal;
        if (/^\d+$/.test(amountStr)) {
          result.mrp = Number(amountStr) / Math.pow(10, decimals);
        }
      }
    }
    return result;
  }

  // 3. Raw GS1-128 / DataMatrix element stream with optional GS (\x1d) separators
  // Strip Symbology Identifier prefix like ]d2 / ]C1 / ]Q3 if scanner sends it
  const stream = raw.replace(/^\][a-zA-Z]\d/, "");
  if (stream.startsWith("01") && stream.length >= 16) {
    const gtinCandidate = stream.slice(2, 16);
    if (/^\d{14}$/.test(gtinCandidate)) {
      result.isGs1 = true;
      result.source = "GS1 DataMatrix / 128";
      result.gtin = gtinCandidate;
      result.lookupBarcode = gtinCandidate.startsWith("0") ? gtinCandidate.slice(1) : gtinCandidate;

      let pos = 16;
      const GS = "\x1d";
      while (pos < stream.length) {
        if (stream[pos] === GS) {
          pos += 1;
          continue;
        }
        const ai2 = stream.slice(pos, pos + 2);
        const ai4 = stream.slice(pos, pos + 4);
        if (ai2 === "17" || ai2 === "15") {
          const d = gs1DateToIso(stream.slice(pos + 2, pos + 8));
          if (d && (ai2 === "17" || !result.expiryDate)) result.expiryDate = d;
          pos += 8;
        } else if (ai2 === "11") {
          result.mfgDate = gs1DateToIso(stream.slice(pos + 2, pos + 8));
          pos += 8;
        } else if (ai2 === "10") {
          const nextGs = stream.indexOf(GS, pos + 2);
          const end = nextGs === -1 ? stream.length : nextGs;
          result.batchNo = stream.slice(pos + 2, end).trim();
          pos = nextGs === -1 ? stream.length : nextGs + 1;
        } else if (/^392([0-9])$/.test(ai4)) {
          const decimals = Number(ai4[3]);
          const nextGs = stream.indexOf(GS, pos + 4);
          const end = nextGs === -1 ? stream.length : nextGs;
          const numStr = stream.slice(pos + 4, end);
          if (/^\d+$/.test(numStr)) result.mrp = Number(numStr) / Math.pow(10, decimals);
          pos = nextGs === -1 ? stream.length : nextGs + 1;
        } else {
          break;
        }
      }
      return result;
    }
  }

  return null;
}

/**
 * Decode Expiry Date from Barcode string (backward-compatible helper)
 */
export function decodeBarcodeExpiry(rawBarcode) {
  if (!rawBarcode || typeof rawBarcode !== "string") return null;

  const cleaned = rawBarcode.trim();

  // Pattern 0: Full GS1 2D / Digital Link / DataMatrix parser
  const gs1 = parseGs1Barcode(cleaned);
  if (gs1 && gs1.expiryDate) {
    return {
      expiryDate: gs1.expiryDate,
      batchNo: gs1.batchNo || "",
      mfgDate: gs1.mfgDate || "",
      mrp: gs1.mrp,
      gtin: gs1.gtin || "",
      lookupBarcode: gs1.lookupBarcode || cleaned,
      source: gs1.source || "GS1 2D Barcode",
    };
  }

  // Pattern 1: Text formatted EXP:YYYY-MM-DD or EXP:DD-MM-YYYY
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
 * Smart category / product-aware near-expiry alert thresholds (days before expiry).
 * - Perishables / Dairy / Bakery: critical 1d, near-expiry 3d
 * - Snacks / Beverages / Instant Food / Sauces (3-6 mo): critical 7d, near-expiry 30d
 * - Staples / Oils / Spices / Dry Fruits / Baby / Health (6-12 mo): critical 15d, near-expiry 45d
 * - Personal Care / Cleaning / Other (12-24+ mo): critical 30d, near-expiry 60d
 * Custom per-product `nearExpiryAlertDays` overrides category defaults.
 */
export function getNearExpiryThresholds(productOrOptions = {}) {
  const customDays = Number(productOrOptions?.nearExpiryAlertDays || productOrOptions?.alertDays || 0);
  if (customDays > 0) {
    return {
      criticalDays: Math.max(1, Math.min(customDays, Math.round(customDays / 3))),
      soonDays: customDays,
      label: `Custom (${customDays}d)`,
    };
  }
  const cat = String(productOrOptions?.category || "").toLowerCase();
  const isFast = Boolean(productOrOptions?.isFastExpirable);

  if (
    isFast ||
    cat.includes("dairy") ||
    cat.includes("bakery") ||
    cat.includes("bread") ||
    cat.includes("fruit") ||
    cat.includes("vegetable")
  ) {
    return { criticalDays: 1, soonDays: 3, label: "Perishable (3d)" };
  }
  if (
    cat.includes("snack") ||
    cat.includes("biscuit") ||
    cat.includes("instant") ||
    cat.includes("beverage") ||
    cat.includes("sauce") ||
    cat.includes("spread") ||
    cat.includes("sweet") ||
    cat.includes("chocolate")
  ) {
    return { criticalDays: 7, soonDays: 30, label: "FMCG (30d)" };
  }
  if (
    cat.includes("oil") ||
    cat.includes("ghee") ||
    cat.includes("staple") ||
    cat.includes("grain") ||
    cat.includes("spice") ||
    cat.includes("dry fruit") ||
    cat.includes("health") ||
    cat.includes("baby")
  ) {
    return { criticalDays: 15, soonDays: 45, label: "Staples (45d)" };
  }
  if (cat.includes("personal") || cat.includes("cleaning") || cat.includes("household") || cat.includes("pooja")) {
    return { criticalDays: 30, soonDays: 60, label: "Long-life (60d)" };
  }
  return { criticalDays: 7, soonDays: 30, label: "Standard (30d)" };
}

/**
 * Calculate status and days left for an expiry date using product/category-aware near-expiry windows.
 */
export function getExpiryStatus(expiryDate, productOrOptions = {}) {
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
  const formattedDate = exp.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const { criticalDays, soonDays, label } = getNearExpiryThresholds(productOrOptions);

  if (daysLeft < 0) {
    return {
      daysLeft,
      status: "expired",
      badge: `Expired ${Math.abs(daysLeft)}d ago`,
      formattedDate,
      thresholdLabel: label,
      colorClass: "text-rose-700 bg-rose-100 border-rose-300 font-bold",
      isExpiringSoon: true,
      isExpired: true,
    };
  } else if (daysLeft <= criticalDays) {
    return {
      daysLeft,
      status: "critical",
      badge: daysLeft === 0 ? "Expires Today!" : `Clear Now • ${daysLeft}d left`,
      formattedDate,
      thresholdLabel: label,
      colorClass: "text-rose-800 bg-rose-100 border-rose-300 font-bold",
      isExpiringSoon: true,
      isExpired: false,
    };
  } else if (daysLeft <= soonDays) {
    return {
      daysLeft,
      status: "soon",
      badge: `Near Expiry • ${daysLeft}d left`,
      formattedDate,
      thresholdLabel: label,
      colorClass: "text-amber-800 bg-amber-100 border-amber-300 font-semibold",
      isExpiringSoon: true,
      isExpired: false,
    };
  } else {
    return {
      daysLeft,
      status: "safe",
      badge: formattedDate,
      formattedDate,
      thresholdLabel: label,
      colorClass: "text-emerald-700 bg-emerald-50 border-emerald-200",
      isExpiringSoon: false,
      isExpired: false,
    };
  }
}
