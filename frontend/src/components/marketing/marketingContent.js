// Factual marketing content for KiranaStock (Zero fabricated metrics, testimonials, or unimplemented claims)

export const NAV_LINKS = [
  { href: "#top", label: "Home" },
  { href: "#shopkeepers", label: "For Shopkeepers" },
  { href: "#customers", label: "For Customers" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#features", label: "Features" },
  { href: "#mission", label: "Our Mission" },
  { href: "#faqs", label: "FAQs" },
];

export const RETAIL_TYPES = [
  "Kirana & Grocery",
  "General Stores",
  "Small Supermarkets",
  "Pharmacies",
  "Stationery Shops",
  "Cosmetics & Care",
  "Local Retailers",
];

export const FEATURE_GROUPS = [
  {
    id: "sell",
    label: "Sell",
    title: "Fast counter billing from your phone",
    accent: "coral",
    items: [
      "Mobile POS billing with barcode scanning",
      "Cash (with change calculator), UPI / QR and Khata",
      "Sequential daily Order IDs across counter and online bills",
      "Sales history, search and Day Close summary",
    ],
  },
  {
    id: "manage",
    label: "Manage",
    title: "One stock book with lot and expiry control",
    accent: "cobalt",
    items: [
      "Real-time inventory with duplicate-SKU prevention",
      "Barcode scan inbound (Scan GRN) and actual-qty receiving",
      "Lot and batch tracking with FEFO + FIFO ordering",
      "Category-aware near-expiry alerts and off-shelf quarantine",
    ],
  },
  {
    id: "grow",
    label: "Grow",
    title: "Your own online store and direct orders",
    accent: "ink",
    items: [
      "Dedicated online storefront with store link and QR code",
      "Direct orders into one unified Deliveries queue",
      "Customer CRM, Khata ledger and WhatsApp statements",
      "Retailer-controlled delivery radius, fees and timings",
    ],
  },
  {
    id: "understand",
    label: "Understand",
    title: "Clear numbers to guide buying decisions",
    accent: "cobalt",
    items: [
      "Restock suggestions based on daily sales and lead time",
      "Supplier management and WhatsApp order slips",
      "Period reports (Today, 7D, 15D, 30D, MTD, YTD)",
      "PIN-gated profit and cost visibility for owners",
    ],
  },
];

export const MERCHANT_CONTROLS = [
  { title: "Product prices", desc: "You set the selling price for every item in your shop and online store." },
  { title: "Online availability", desc: "Hide out-of-stock items or keep them visible with Notify Me requests." },
  { title: "Delivery charges", desc: "Offer free delivery above a bill value or charge your own fee." },
  { title: "Delivery area", desc: "Set your exact service distance using a map pin and radius." },
  { title: "Minimum order value", desc: "Decide the smallest order that qualifies for free delivery." },
  { title: "Store timings", desc: "Set expected delivery minutes and update them whenever needed." },
  { title: "Vacation Mode", desc: "Pause online ordering with a custom reopen message when closed." },
  { title: "Staff permissions", desc: "Switch between Owner, Staff and Delivery Boy modes with PIN lock." },
  { title: "Khata accounts", desc: "Track credit balances, partial payments and payment dates per customer." },
  { title: "Order handling", desc: "Accept, pack, mark partial out-of-stock items, or cancel with a reason." },
];

export const ONBOARDING_STEPS = [
  {
    step: "01",
    title: "Create your store",
    desc: "Sign in with Google or email and enter your shop name, phone number and location.",
  },
  {
    step: "02",
    title: "Add your products",
    desc: "Search the starter catalog, scan barcodes, or add your own items with stock, cost and expiry.",
  },
  {
    step: "03",
    title: "Start billing & tracking stock",
    desc: "Bill walk-in and phone orders from your Android phone while stock updates automatically.",
  },
  {
    step: "04",
    title: "Configure your online store",
    desc: "Set your delivery area, minimum bill value, delivery time and availability rules.",
  },
  {
    step: "05",
    title: "Share your link or QR code",
    desc: "Print your counter QR code or share your store link directly on WhatsApp.",
  },
  {
    step: "06",
    title: "Receive & deliver orders",
    desc: "Pack orders, track on-time delivery and keep counter and online stock connected.",
  },
];

export const SECURITY_SAFEGUARDS = [
  {
    title: "Separate store accounts",
    desc: "Each retailer's products, sales, suppliers and customers live inside its own authenticated store account.",
  },
  {
    title: "Database access rules",
    desc: "Firestore security rules block other users from reading or modifying your private store records.",
  },
  {
    title: "Public storefront separation",
    desc: "Only customer-facing item names, selling prices, stock availability and photos are published to your store link. Purchase costs, PINs, supplier contacts and customer lists are never exposed.",
  },
  {
    title: "Role modes & Owner PIN",
    desc: "Hand a shop phone to Staff or a Delivery Boy in limited mode. Profits, costs, settings and deletes stay locked behind your Owner PIN.",
  },
  {
    title: "Cloud backup & sync",
    desc: "Store records sync to Google Cloud Firestore so your data stays available across devices after sign-in.",
  },
];

export const FAQS = [
  {
    q: "What is KiranaStock?",
    a: "KiranaStock is a retail management and online store platform for independent Indian shops. It brings counter billing (POS), inventory, batch and expiry tracking, supplier restocking, customer Khata, a direct online storefront and local delivery management into one place.",
  },
  {
    q: "Can I manage my physical shop and online store together?",
    a: "Yes. Both counter sales and online orders connect to the same inventory and order system. When an item is sold at the counter or fulfilled online, your stock updates in one place.",
  },
  {
    q: "Do I get my own online store?",
    a: "Yes. Every registered retailer gets a dedicated storefront link and QR code showing only their store's name, products, prices, availability and delivery rules.",
  },
  {
    q: "Can customers order directly from my shop?",
    a: "Yes. When a customer opens your store link or scans your QR code, they can browse available items, add to cart and place an order that arrives directly in your Deliveries dashboard.",
  },
  {
    q: "Who handles delivery?",
    a: "You do. KiranaStock does not operate a central delivery fleet. You decide your delivery area, delivery person, delivery charges, minimum order value and committed delivery time.",
  },
  {
    q: "Can I set delivery charges and pause online orders?",
    a: "Yes. You can configure free delivery thresholds, small-order delivery fees, handling charges and service radius. When your shop is closed or on holiday, turn on Vacation Mode to pause ordering with a reopen message.",
  },
  {
    q: "How does inventory update between counter and online orders?",
    a: "Counter POS bills deduct stock using FEFO (First Expired, First Out) immediately. Online orders arrive in your Deliveries queue and sync into Sales, CRM and FEFO inventory once marked delivered, with duplicate-sync guards to prevent double counting.",
  },
  {
    q: "Can I track product expiry dates and batches?",
    a: "Yes. Products support lot/batch tracking with expiry and received dates. Category-aware near-expiry alerts highlight items to clear or return, and expired lots are excluded from billing and online listings.",
  },
  {
    q: "Can I manage customer Khata?",
    a: "Yes. You can record Khata bills at the counter, accept full or partial repayments with exact payment dates, view each customer's individual purchase and payment ledger, and share a WhatsApp statement.",
  },
  {
    q: "Can staff or delivery helpers use the app?",
    a: "Yes. The app includes three modes on your device: Owner (full access), Staff (billing, stock receiving, packing and Khata receipts without costs/deletes), and Delivery Boy (deliveries only). Switching back to Owner requires your PIN.",
  },
  {
    q: "How much does KiranaStock cost?",
    a: "KiranaStock offers one complete Single Store plan: ₹999/month (monthly), ₹2,397/3 months (₹799/month effective, save ₹600), or ₹7,193/year (approx. ₹599/month effective, save ₹4,795). Prices are exclusive of GST where applicable, and your first subscription payment is covered by a 30-day money-back guarantee.",
  },
  {
    q: "How is my store information protected?",
    a: "Your store data is isolated by account using Firebase Authentication and Firestore security rules. Public storefront pages publish only customer-facing catalog fields and never include your purchase prices, supplier details, PINs or customer records.",
  },
];
