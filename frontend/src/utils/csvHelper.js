// CSV Importer and Exporter for KiranaStore AI

/**
 * Generate sample CSV content for sales upload
 */
export function generateSampleSalesCsv() {
  const headers = ["Date", "Product Name", "Quantity Sold", "Selling Price", "Payment Mode", "Notes"];
  const rows = [
    ["2026-11-24", "Parle-G Gluco Biscuits (800g)", "14", "78", "UPI", "Morning rush"],
    ["2026-11-24", "Amul Taaza Toned Milk (500ml)", "32", "27", "Cash", "Regular delivery"],
    ["2026-11-24", "Maggi 2-Minute Masala Noodles (70g)", "6", "14", "Cash", "School kids"],
    ["2026-11-24", "Tata Salt Vacuum Evaporated (1kg)", "7", "28", "UPI", "Grocery basket"],
    ["2026-11-24", "Fortune Sunlite Refined Sunflower Oil (1L)", "4", "148", "Cash", ""],
    ["2026-11-25", "Parle-G Gluco Biscuits (800g)", "12", "78", "Cash", ""],
    ["2026-11-25", "Amul Taaza Toned Milk (500ml)", "29", "27", "UPI", ""],
    ["2026-11-25", "Surf Excel Quick Wash Detergent (1kg)", "5", "155", "UPI", "Home cleaning"],
    ["2026-11-25", "Coca-Cola Original Taste (750ml PET)", "9", "40", "Cash", "Chilled"],
  ];

  return [headers.join(","), ...rows.map((r) => r.map((c) => {
    const str = String(c ?? "");
    const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
  }).join(","))].join("\n");
}

/**
 * Trigger browser file download
 */
export function downloadFile(filename, content, type = "text/csv;charset=utf-8;") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Parse CSV text into array of objects with robust header recognition
 */
export function parseSalesCsv(csvText, existingProducts = []) {
  const lines = csvText
    .split(/\r\n|\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return {
      success: false,
      error: "CSV file is empty or missing data rows.",
      rows: [],
      validCount: 0,
      invalidCount: 0,
    };
  }

  if (lines.length > 5001) {
    return {
      success: false,
      error: "CSV file exceeds maximum limit of 5,000 rows per upload.",
      rows: [],
      validCount: 0,
      invalidCount: 0,
    };
  }

  // Parse header line respecting quotes
  const parseLine = (line) => {
    const result = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        result.push(cur.trim());
        cur = "";
      } else {
        cur += char;
      }
    }
    result.push(cur.trim());
    return result;
  };

  const headerLine = lines[0];
  const headers = parseLine(headerLine).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));

  // Identify column indices
  let dateIdx = headers.findIndex((h) => h.includes("date"));
  let prodIdx = headers.findIndex((h) => h.includes("product") || h.includes("item") || h.includes("name"));
  let qtyIdx = headers.findIndex((h) => h.includes("quantity") || h.includes("qty") || h.includes("units") || h.includes("sold"));
  let priceIdx = headers.findIndex((h) => h.includes("price") || h.includes("rate") || h.includes("mrp"));
  let paymentIdx = headers.findIndex((h) => h.includes("payment") || h.includes("mode") || h.includes("type"));

  if (prodIdx === -1 || qtyIdx === -1) {
    return {
      success: false,
      error: "Could not find 'Product Name' and 'Quantity' columns in CSV. Please use the provided template.",
      rows: [],
      validCount: 0,
      invalidCount: 0,
    };
  }

  const parsedRows = [];
  let validCount = 0;
  let invalidCount = 0;
  const todayStr = new Date().toISOString().split("T")[0];

  for (let i = 1; i < lines.length; i++) {
    const rawCols = parseLine(lines[i]);
    if (!rawCols || rawCols.length < 2) continue;

    const rawProd = rawCols[prodIdx] || "";
    const rawQty = rawCols[qtyIdx] || "";
    const rawDate = dateIdx !== -1 && rawCols[dateIdx] ? rawCols[dateIdx] : todayStr;
    const rawPrice = priceIdx !== -1 && rawCols[priceIdx] ? rawCols[priceIdx] : "";
    const rawPayment = paymentIdx !== -1 && rawCols[paymentIdx] ? rawCols[paymentIdx] : "Cash";

    const qty = parseInt(rawQty, 10);
    const cleanedProdName = rawProd.replace(/^"|"$/g, "").trim();

    if (!cleanedProdName || isNaN(qty) || qty <= 0) {
      invalidCount++;
      parsedRows.push({
        rowNumber: i + 1,
        isValid: false,
        error: "Missing product name or invalid positive quantity",
        raw: lines[i],
      });
      continue;
    }

    // Match with existing product
    const matchedProduct = existingProducts.find(
      (p) =>
        p.name.toLowerCase() === cleanedProdName.toLowerCase() ||
        p.name.toLowerCase().includes(cleanedProdName.toLowerCase()) ||
        cleanedProdName.toLowerCase().includes(p.name.toLowerCase())
    );

    const unitPrice = parseFloat(rawPrice) || (matchedProduct ? matchedProduct.sellingPrice : 50);
    const validDate = isNaN(Date.parse(rawDate)) ? todayStr : new Date(rawDate).toISOString().split("T")[0];

    validCount++;
    parsedRows.push({
      rowNumber: i + 1,
      isValid: true,
      productId: matchedProduct ? matchedProduct.id : `prod-custom-${Date.now()}-${i}`,
      productName: matchedProduct ? matchedProduct.name : cleanedProdName,
      quantity: qty,
      date: validDate,
      sellingPrice: unitPrice,
      totalAmount: qty * unitPrice,
      paymentMode: rawPayment || "Cash",
      isMatched: !!matchedProduct,
    });
  }

  return {
    success: validCount > 0,
    rows: parsedRows,
    validCount,
    invalidCount,
    error: validCount === 0 ? "No valid sales rows found in CSV." : null,
  };
}

/**
 * Export sales history to CSV
 */
export function exportSalesHistoryCsv(sales) {
  const headers = ["Date", "Product Name", "Quantity Sold", "Selling Price", "Total Amount (INR)", "Payment Mode"];
  const rows = sales.map((s) => [
    s.date,
    `"${(s.productName || "").replace(/"/g, '""')}"`,
    s.quantity,
    s.sellingPrice || 0,
    s.totalAmount || (s.quantity * (s.sellingPrice || 0)),
    s.paymentMode || "Cash",
  ]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}
