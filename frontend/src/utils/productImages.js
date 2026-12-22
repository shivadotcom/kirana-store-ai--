// Helper to provide 2 crisp, instant-loading product visuals (Front Pack & Back/Info View)
// Supports real custom image URLs when present (item.images / item.imageUrl),
// and falls back to clean category-styled SVG cards that work offline on slow networks.

const CATEGORY_THEMES = {
  "Dairy & Cold": { bg: "#eff6ff", accent: "#2563eb", label: "FRESH DAIRY", emoji: "🥛" },
  "Bakery & Bread": { bg: "#fffbeb", accent: "#d97706", label: "FRESH BAKERY", emoji: "🍞" },
  "Snacks & Biscuits": { bg: "#fef3c7", accent: "#b45309", label: "SNACKS", emoji: "🍪" },
  "Staples & Grains": { bg: "#f0fdf4", accent: "#059669", label: "STAPLES", emoji: "🌾" },
  "Staples & Spices": { bg: "#fef2f2", accent: "#dc2626", label: "SPICES", emoji: "🌶️" },
  Beverages: { bg: "#f0f9ff", accent: "#0284c7", label: "BEVERAGE", emoji: "☕" },
  "Personal Care": { bg: "#fdf2f8", accent: "#db2777", label: "PERSONAL CARE", emoji: "🧴" },
  "Home Care": { bg: "#ecfeff", accent: "#0891b2", label: "HOME CARE", emoji: "🧼" },
  "Packaged Food": { bg: "#fff7ed", accent: "#ea580c", label: "PACKAGED FOOD", emoji: "🍜" },
  Oil: { bg: "#fefce8", accent: "#ca8a04", label: "COOKING OIL", emoji: "🫙" },
};

export function getCategoryTheme(category = "") {
  const key = Object.keys(CATEGORY_THEMES).find(
    (k) => k.toLowerCase() === String(category).trim().toLowerCase()
  );
  if (key) return CATEGORY_THEMES[key];

  const lower = String(category).toLowerCase();
  if (lower.includes("dairy") || lower.includes("milk") || lower.includes("cold")) {
    return CATEGORY_THEMES["Dairy & Cold"];
  }
  if (lower.includes("bread") || lower.includes("bakery")) {
    return CATEGORY_THEMES["Bakery & Bread"];
  }
  if (lower.includes("biscuit") || lower.includes("snack") || lower.includes("namkeen")) {
    return CATEGORY_THEMES["Snacks & Biscuits"];
  }
  if (lower.includes("spice") || lower.includes("masala")) {
    return CATEGORY_THEMES["Staples & Spices"];
  }
  if (lower.includes("staple") || lower.includes("grain") || lower.includes("atta") || lower.includes("rice")) {
    return CATEGORY_THEMES["Staples & Grains"];
  }
  if (lower.includes("tea") || lower.includes("coffee") || lower.includes("drink") || lower.includes("bev")) {
    return CATEGORY_THEMES["Beverages"];
  }
  if (lower.includes("soap") || lower.includes("personal") || lower.includes("hair") || lower.includes("care")) {
    return CATEGORY_THEMES["Personal Care"];
  }
  if (lower.includes("clean") || lower.includes("detergent") || lower.includes("home")) {
    return CATEGORY_THEMES["Home Care"];
  }
  return { bg: "#f1f5f9", accent: "#047857", label: "KIRANA ITEM", emoji: "🛒" };
}

function escapeXml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function extractPackSize(name = "") {
  const match = String(name).match(
    /(\d+(?:\.\d+)?\s*(?:kg|g|gm|ml|l|ltr|pcs|pack|packs|x\s*\d+))/i
  );
  return match ? match[1].toUpperCase() : "STANDARD";
}

function extractShortTitle(name = "") {
  const cleaned = String(name).replace(/\([^)]*\)/g, "").trim();
  const words = cleaned.split(/\s+/).slice(0, 3).join(" ");
  return words.length > 20 ? `${words.slice(0, 18)}…` : words || "Product";
}

function buildFrontPackSvg(item) {
  const theme = getCategoryTheme(item.category);
  const title = escapeXml(extractShortTitle(item.name));
  const pack = escapeXml(extractPackSize(item.name));
  const label = escapeXml(theme.label);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
    <rect width="240" height="240" rx="28" fill="${theme.bg}"/>
    <rect x="24" y="20" width="192" height="28" rx="14" fill="${theme.accent}" fill-opacity="0.14"/>
    <text x="120" y="39" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="800" fill="${theme.accent}" text-anchor="middle" letter-spacing="1">${label}</text>
    <circle cx="120" cy="112" r="50" fill="#ffffff" stroke="${theme.accent}" stroke-opacity="0.22" stroke-width="2"/>
    <text x="120" y="128" font-size="48" text-anchor="middle">${theme.emoji}</text>
    <text x="120" y="190" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="800" fill="#0f172a" text-anchor="middle">${title}</text>
    <rect x="70" y="202" width="100" height="22" rx="11" fill="${theme.accent}"/>
    <text x="120" y="217" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="800" fill="#ffffff" text-anchor="middle">${pack}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildInfoLabelSvg(item) {
  const theme = getCategoryTheme(item.category);
  const price = Number(item.sellingPrice) || 0;
  const unit = escapeXml(item.unit || "Unit");
  const pack = escapeXml(extractPackSize(item.name));
  const code = escapeXml(String(item.barcode || item.id || "KIRANA").slice(-10).toUpperCase());

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
    <rect width="240" height="240" rx="28" fill="#ffffff" stroke="#e2e8f0" stroke-width="4"/>
    <rect x="20" y="20" width="200" height="58" rx="16" fill="${theme.bg}"/>
    <text x="120" y="42" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="800" fill="${theme.accent}" text-anchor="middle" letter-spacing="1">PACK DETAILS &amp; MRP</text>
    <text x="120" y="68" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="900" fill="#0f172a" text-anchor="middle">₹${price}</text>
    <rect x="24" y="96" width="192" height="1" fill="#e2e8f0"/>
    <text x="32" y="122" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="#64748b">PACK SIZE</text>
    <text x="208" y="122" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="800" fill="#0f172a" text-anchor="end">${pack}</text>
    <text x="32" y="148" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="#64748b">UNIT</text>
    <text x="208" y="148" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="800" fill="#0f172a" text-anchor="end">${unit}</text>
    <text x="32" y="174" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="#64748b">QUALITY</text>
    <text x="208" y="174" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="800" fill="#059669" text-anchor="end">FRESH STOCK ✓</text>
    <rect x="44" y="190" width="152" height="28" rx="8" fill="#f8fafc" stroke="#cbd5e1"/>
    <text x="120" y="208" font-family="monospace" font-size="11" font-weight="700" fill="#334155" text-anchor="middle" letter-spacing="1.5">${code}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Returns exactly 2 product photos/visuals for recognition:
 * [{ src, label }, { src, label }]
 */
export function getProductTwoPhotos(item = {}) {
  const customImages = Array.isArray(item.images)
    ? item.images.filter(Boolean).slice(0, 2)
    : item.imageUrl
      ? [item.imageUrl]
      : [];

  if (customImages.length >= 2) {
    return [
      { src: customImages[0], label: "Front View" },
      { src: customImages[1], label: "Pack Info" },
    ];
  }
  if (customImages.length === 1) {
    return [
      { src: customImages[0], label: "Front View" },
      { src: buildInfoLabelSvg(item), label: "Pack Info" },
    ];
  }

  return [
    { src: buildFrontPackSvg(item), label: "Front Pack" },
    { src: buildInfoLabelSvg(item), label: "Pack Info" },
  ];
}
