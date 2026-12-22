// ₹0 Smart Indian Kirana Search & Voice Transcript Matcher
// Handles:
// 1. Multi-language Google Speech codes (en-IN, hi-IN, gu-IN, mr-IN, etc.)
// 2. Hindi / Hinglish / Gujarati / Marathi / regional synonym expansion
// 3. Phonetic Indian brand spelling fixes (e.g. "parle ji" -> "parle-g", "ashirvad" -> "aashirvaad")
// 4. Spoken filler-word removal ("ek packet amul doodh chahiye" -> "amul milk")
// 5. Picking the best match among Google Speech's top 3 alternatives

export const VOICE_LANGUAGES = [
  { code: "en-IN", short: "EN", label: "English / Hinglish" },
  { code: "hi-IN", short: "हिं", label: "हिन्दी (Hindi)" },
  { code: "gu-IN", short: "ગુ", label: "ગુજરાતી (Gujarati)" },
  { code: "mr-IN", short: "मर", label: "मराठी (Marathi)" },
  { code: "pa-IN", short: "ਪੰ", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "bn-IN", short: "বা", label: "বাংলা (Bengali)" },
  { code: "ta-IN", short: "த", label: "தமிழ் (Tamil)" },
  { code: "te-IN", short: "తె", label: "తెలుగు (Telugu)" },
  { code: "kn-IN", short: "ಕ", label: "ಕನ್ನಡ (Kannada)" },
];

const FILLER_WORDS = new Set([
  "mujhe", "muje", "hamen", "hume", "ek", "do", "teen", "char", "paanch",
  "chahiye", "chahie", "chaye", "dedo", "de", "la", "lao", "bhejo", "dalo",
  "please", "pls", "give", "me", "want", "need", "add", "show", "find",
  "search", "for", "of", "the", "a", "an", "to", "in", "my", "cart",
  "packet", "packets", "pack", "packs", "pouch", "bottle", "box", "piece",
  "pcs", "kilo", "kg", "gram", "gm", "litre", "liter", "wala", "wali",
  "मुझे", "चाहिए", "दे", "दो", "एक", "पैकेट", "किलो", "લાવો", "જોઈએ", "એક",
]);

// Brand / spelling phonetic normalization
const BRAND_FIXES = [
  [/\bparle\s*ji\b/gi, "parle-g"],
  [/\bparleg\b/gi, "parle-g"],
  [/\bparle\s*g\b/gi, "parle-g"],
  [/\bashirvaad\b|\bashirvad\b|\baashirvad\b/gi, "aashirvaad"],
  [/\bamool\b|\bamull\b/gi, "amul"],
  [/\bmagi\b|\bmaggie\b|\bmagee\b/gi, "maggi"],
  [/\bfortun\b|\bfarchun\b/gi, "fortune"],
  [/\bdetol\b/gi, "dettol"],
  [/\blifebouy\b|\blifeboy\b/gi, "lifebuoy"],
  [/\bsurfexel\b|\bsurf\s*excel\b/gi, "surf excel"],
  [/\bcocacola\b|\bcoka\s*cola\b|\bcoke\b/gi, "coca-cola"],
  [/\bhaldiram\b/gi, "haldiram"],
  [/\bbritania\b|\bbritaniya\b/gi, "britannia"],
  [/\bcolget\b|\bkolgate\b/gi, "colgate"],
  [/\bpatanjli\b/gi, "patanjali"],
  [/\bnescafe\b|\bnes\s*cafe\b/gi, "nescafe"],
  [/\bred\s*lebal\b|\bredlebel\b/gi, "red label"],
  [/\bbiskut\b|\bbiskit\b|\bbiskits\b|\bbiscut\b/gi, "biscuit"],
];

// Canonical kirana synonym groups (regional / Hindi / Hinglish <-> English)
const SYNONYM_MAP = [
  { terms: ["sarso tel", "sarson tel", "sarso", "sarson", "rai tel", "सरसों तेल", "सरसों", "સરસવ તેલ"], expands: ["mustard oil", "mustard", "oil", "kachi ghani"] },
  { terms: ["tel", "oil", "तेल", "તેલ"], expands: ["oil", "sunflower", "mustard", "groundnut", "ghee"] },
  { terms: ["cheeni", "chini", "shakkar", "shakar", "sakar", "चीनी", "शक्कर", "ખાંડ", "साखर"], expands: ["sugar", "madhur"] },
  { terms: ["doodh", "dudh", "milk", "दूध", "દૂધ", "पाळ", "பாಲ್"], expands: ["milk", "amul", "taaza", "gold", "toned"] },
  { terms: ["dahi", "curd", "दही", "દહીં"], expands: ["dahi", "curd", "masti"] },
  { terms: ["chaas", "chhas", "buttermilk", "छाछ", "છાશ"], expands: ["buttermilk", "chaas", "masti"] },
  { terms: ["atta", "aata", "gehu", "gehun", "आटा", "લોટ", "गहू"], expands: ["atta", "wheat", "chakki", "aashirvaad"] },
  { terms: ["namak", "nimak", "salt", "नमक", "મીઠું", "मीठ"], expands: ["salt", "tata salt"] },
  { terms: ["chai patti", "chai", "chay", "tea", "चाय", "चाय पत्ती", "ચા"], expands: ["tea", "chai", "red label", "taaza", "wagh bakri", "taj mahal"] },
  { terms: ["kofi", "coffee", "कॉफी", "કોફી"], expands: ["coffee", "nescafe", "bru"] },
  { terms: ["bread", "double roti", "pav", "ब्रेड", "पाव", "બ્રેડ"], expands: ["bread", "whole wheat", "brown bread", "britannia"] },
  { terms: ["mirch", "lal mirch", "deggi mirch", "chilli", "chili", "मिर्च", "लाल मिर्च", "મરચું"], expands: ["mirch", "chilli", "mdh", "everest"] },
  { terms: ["haldi", "turmeric", "हल्दी", "હળદર"], expands: ["haldi", "turmeric"] },
  { terms: ["jeera", "jira", "cumin", "जीरा", "જીરું"], expands: ["jeera", "cumin"] },
  { terms: ["dhaniya", "dhania", "coriander", "धनिया", "ધાણા"], expands: ["dhaniya", "coriander"] },
  { terms: ["masala", "spices", "मसाला", "મસાલા"], expands: ["masala", "spice", "mdh", "everest", "catch"] },
  { terms: ["chawal", "rice", "basmati", "चावल", "ચોખા", "तांदूळ"], expands: ["rice", "basmati", "india gate"] },
  { terms: ["dal", "daal", "pulses", "दाल", "દાળ"], expands: ["dal", "moong", "toor", "chana", "urad", "masoor"] },
  { terms: ["sabun", "soap", "साबुन", "સાબુ"], expands: ["soap", "bathing", "dettol", "lux", "dove", "lifebuoy", "pears", "santoor", "cinthol"] },
  { terms: ["manjan", "paste", "toothpaste", "पेस्ट", "टूथपेस्ट"], expands: ["toothpaste", "colgate", "pepsodent", "sensodyne", "dant kanti"] },
  { terms: ["detergent", "washing powder", "surf", "सर्फ", "डिटर्जेंट"], expands: ["detergent", "surf excel", "ariel", "tide", "rin", "wheel", "ghadi"] },
  { terms: ["namkeen", "bhujia", "sev", "mixture", "नमकीन", "भुजिया", "નમકીન"], expands: ["bhujia", "namkeen", "haldiram", "bikaji", "balaji", "sev"] },
  { terms: ["chips", "wafers", "wafer", "चिप्स", "वेफर"], expands: ["wafers", "chips", "lays", "balaji", "bingo", "kurkure"] },
  { terms: ["noodles", "noodle", "मैगी", "नूडल्स"], expands: ["maggi", "noodles", "yippee"] },
  { terms: ["chocolate", "choklet", "चॉकलेट"], expands: ["chocolate", "cadbury", "dairy milk", "kitkat", "munch", "5 star", "gems"] },
  { terms: ["shahad", "honey", "शहद", "મધ"], expands: ["honey", "dabur"] },
  { terms: ["ghee", "ghi", "घी", "ઘી"], expands: ["ghee", "amul", "patanjali", "gowardhan"] },
  { terms: ["cold drink", "colddrink", "soda", "कोल्ड ड्रिंक"], expands: ["coca-cola", "pepsi", "sprite", "thums up", "fanta", "maaza"] },
  { terms: ["pyaaz", "pyaz", "kanda", "dungri", "onion", "प्याज", "कांदा", "ડુંગળી"], expands: ["onion", "pyaaz"] },
  { terms: ["aloo", "alu", "batata", "potato", "आलू", "बटाटा"], expands: ["potato", "aloo"] },
  { terms: ["agarbatti", "incense", "dhoop", "अगरबत्ती", "धूप", "અગરબત્તી"], expands: ["agarbatti", "incense", "dhoop", "cycle", "mangaldeep", "zed black"] },
  { terms: ["ketchup", "sauce", "सॉस", "केचप"], expands: ["ketchup", "sauce", "kissan", "maggi"] },
  { terms: ["diaper", "डायपर"], expands: ["diaper", "pampers", "huggies"] },
  { terms: ["badam", "almond", "बादाम", "બદામ"], expands: ["almond", "badam", "happilo"] },
  { terms: ["kaju", "cashew", "काजू"], expands: ["cashew", "kaju", "happilo"] },
];

export function normalizeQuery(raw = "") {
  let q = String(raw || "").toLowerCase().trim();
  q = q.replace(/[.,!?।]+/g, " ");
  for (const [pattern, replacement] of BRAND_FIXES) {
    q = q.replace(pattern, replacement);
  }
  const tokens = q
    .split(/\s+/)
    .filter((tok) => tok && !FILLER_WORDS.has(tok));
  return tokens.join(" ").trim() || q;
}

export function getExpandedKeywords(raw = "") {
  const cleaned = normalizeQuery(raw);
  if (!cleaned) return [];
  const keywords = new Set([cleaned]);
  cleaned.split(/\s+/).forEach((tok) => {
    if (tok.length >= 2) keywords.add(tok);
  });

  for (const group of SYNONYM_MAP) {
    const matched = group.terms.some(
      (term) => cleaned.includes(term) || term.includes(cleaned)
    );
    if (matched) {
      group.expands.forEach((ex) => keywords.add(ex));
    }
  }
  return Array.from(keywords);
}

/**
 * Smart match for both typed and voice search queries.
 * Returns true if the product matches direct text, brand phonetic fix, or regional synonym.
 */
export function matchesKiranaQuery(item = {}, rawQuery = "") {
  const q = normalizeQuery(rawQuery);
  if (!q) return true;

  const haystack = `${item.name || ""} ${item.category || ""} ${item.brand || ""}`.toLowerCase();
  if (haystack.includes(q)) return true;

  const expanded = getExpandedKeywords(rawQuery);
  if (expanded.some((kw) => kw.length >= 2 && haystack.includes(kw))) {
    return true;
  }

  // Fallback token match (all meaningful tokens present somewhere in haystack)
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length > 0 && tokens.every((t) => haystack.includes(t))) {
    return true;
  }
  return false;
}

/**
 * Evaluates Google Speech's top alternatives (maxAlternatives = 3) against actual
 * store inventory and picks whichever transcript matches the most real products.
 */
export function pickBestVoiceTranscript(alternatives = [], items = []) {
  if (!Array.isArray(alternatives) || alternatives.length === 0) return "";
  let bestTranscript = alternatives[0];
  let bestScore = -1;

  for (const alt of alternatives) {
    const clean = String(alt || "").replace(/[.,!?।]+$/g, "").trim();
    if (!clean) continue;
    let score = 0;
    for (const item of items) {
      if (matchesKiranaQuery(item, clean)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestTranscript = clean;
    }
  }
  return bestTranscript;
}
