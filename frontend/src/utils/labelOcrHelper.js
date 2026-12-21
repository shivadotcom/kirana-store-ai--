// On-Device Retail Label OCR Parser & Runner (₹0 API Cost, runs via Tesseract.js WASM)
// Extracts variable dot-matrix/ink-jet stamped fields that 1D EAN-13/UPC-A barcodes
// physically cannot store: Batch No., Expiry Date, and MRP (₹).

const MONTHS = {
  JAN: "01",
  FEB: "02",
  MAR: "03",
  APR: "04",
  MAY: "05",
  JUN: "06",
  JUL: "07",
  AUG: "08",
  SEP: "09",
  SEPT: "09",
  OCT: "10",
  NOV: "11",
  DEC: "12",
};

function lastDayOfMonth(year, monthStr) {
  const y = Number(year);
  const m = Number(monthStr);
  const day = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function normalizeYear(rawYear) {
  const s = String(rawYear || "").trim();
  if (s.length === 4) return s;
  if (s.length === 2) return `20${s}`;
  return "";
}

/**
 * Parse a date string in common Indian FMCG stamp formats into YYYY-MM-DD:
 * - JAN-2028 / JAN 2028 / JAN-28 / 01/2028 / 01.28
 * - 31.07.2026 / 31/07/2026 / 31-07-26
 */
export function parseIndianStampDate(raw) {
  if (!raw) return "";
  const text = String(raw).toUpperCase().replace(/\s+/g, " ").trim();

  // DD.MM.YYYY or DD/MM/YYYY or DD-MM-YY
  const dmy = text.match(/\b([0-3]?\d)[./-]([01]?\d)[./-](20\d{2}|\d{2})\b/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = normalizeYear(dmy[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  // MMM-YYYY / MMM YYYY / MMM-YY (e.g. JAN-2028, JUL-26)
  const monYear = text.match(
    /\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEPT?|OCT|NOV|DEC)[./\-\s]*(20\d{2}|\d{2})\b/
  );
  if (monYear) {
    const m = MONTHS[monYear[1]];
    const year = normalizeYear(monYear[2]);
    if (m && year) {
      return lastDayOfMonth(year, m);
    }
  }

  // MM/YYYY or MM-YYYY
  const my = text.match(/\b(0?[1-9]|1[0-2])[./-](20\d{2})\b/);
  if (my) {
    return lastDayOfMonth(my[2], my[1]);
  }

  return "";
}

/**
 * Parse Batch No., Expiry Date, and MRP (₹) from raw OCR text of an Indian FMCG label.
 */
export function parseProductLabelText(rawText) {
  const text = String(rawText || "");
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let batchNo = "";
  let expiryDate = "";
  let mrp = null;

  // 1. Extract Batch No.
  const batchMatch = text.match(
    /(?:batch\s*(?:no\.?|#)?|b\.?\s*no\.?|lot\s*(?:no\.?)?)[:\s-]*([A-Z0-9][A-Z0-9\-/]{3,16})/i
  );
  if (batchMatch) {
    batchNo = batchMatch[1].toUpperCase().trim();
  } else {
    // Fallback for split-column dot-matrix labels (e.g. ON jar where label column is separate)
    const tokenMatch = text.match(/\b([0-9A-Z]{2,4}\d{4,7}[0-9A-Z]{0,3})\b/);
    if (tokenMatch && !/^\d{8,14}$/.test(tokenMatch[1]) && !tokenMatch[1].startsWith("20")) {
      batchNo = tokenMatch[1].toUpperCase();
    }
  }

  // 2. Extract Expiry Date (prefer labeled Exp/Use By/Best Before, else latest MMM-YYYY / DD.MM.YYYY)
  const expLabeled = text.match(
    /(?:exp(?:iry)?\.?\s*(?:date)?|use\s*by|best\s*before)[:\s-]*([^\n]{3,28})/i
  );
  if (expLabeled) {
    expiryDate = parseIndianStampDate(expLabeled[1]);
  }
  if (!expiryDate) {
    // Gather all date candidates and pick the LATEST future-most date (Exp is always after Mfg/PKD)
    const candidates = [];
    const allMonYear = text.matchAll(
      /\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEPT?|OCT|NOV|DEC)[./\-\s]*(20\d{2}|\d{2})\b/gi
    );
    for (const m of allMonYear) {
      const iso = parseIndianStampDate(m[0]);
      if (iso) candidates.push(iso);
    }
    const allDmy = text.matchAll(/\b([0-3]?\d)[./-]([01]?\d)[./-](20\d{2})\b/g);
    for (const m of allDmy) {
      const iso = parseIndianStampDate(m[0]);
      if (iso) candidates.push(iso);
    }
    if (candidates.length > 0) {
      candidates.sort();
      expiryDate = candidates[candidates.length - 1];
    }
  }

  // 3. Extract MRP (ignoring "USP Rs. per g", dates, and phone/barcode numbers)
  const mrpLines = lines.filter(
    (l) => /mrp|m\.r\.p|incl\.?\s*of/i.test(l) && !/usp|per\s*g|per\s*ml|per\s*kg/i.test(l)
  );
  for (const line of mrpLines) {
    const m = line.match(/(?:₹|rs\.?|inr|mrp[:\s]*)?\s*(\d{2,5}(?:\.\d{1,2})?)\b/i);
    if (m) {
      const val = Number(m[1]);
      if (val >= 5 && val <= 50000 && val !== 2024 && val !== 2025 && val !== 2026 && val !== 2027 && val !== 2028) {
        mrp = val;
        break;
      }
    }
  }
  if (mrp === null) {
    // Fallback for split-column dot-matrix labels: look for explicit ".00" price like "619.00"
    const decPrice = text.match(/\b(\d{2,5}\.00)\b/);
    if (decPrice) {
      const val = Number(decPrice[1]);
      if (val >= 5 && val <= 50000) mrp = val;
    }
  }

  return { batchNo, expiryDate, mrp, rawText: text };
}

/**
 * Run on-device Tesseract OCR on an image File/Blob/DataURL (lazy-loaded).
 */
export async function scanProductLabelImage(imageSource, onProgress) {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    logger: (m) => {
      if (onProgress && m.status === "recognizing text") {
        onProgress(Math.round((m.progress || 0) * 100));
      }
    },
  });
  try {
    const {
      data: { text },
    } = await worker.recognize(imageSource);
    return parseProductLabelText(text);
  } finally {
    await worker.terminate();
  }
}
