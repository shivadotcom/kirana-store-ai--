// Realistic Indian Kirana store initial products and 30-day sales generator

export const SAMPLE_STORE_PROFILE = {
  storeName: "Shree Ganesh Kirana & General Store",
  ownerName: "Rajesh Gupta",
  phone: "+91 98765 43210",
  address: "Shop No. 4, Main Market, Subhash Nagar, Delhi - 110027",
  targetStockDays: 14, // Configurable target stock coverage period (days)
  currency: "₹",
};

export const INITIAL_PRODUCTS = [
  {
    id: "prod-1",
    name: "Parle-G Gluco Biscuits (800g)",
    category: "Snacks & Biscuits",
    unit: "Packets",
    currentStock: 8,
    minStock: 25, // Safety stock
    deliveryDays: 2, // Supplier lead time
    purchasePrice: 68,
    sellingPrice: 78,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-18",
    barcode: "8901719101014",
    expiryDate: "2027-05-15",
    status: "active",
  },
  {
    id: "prod-2",
    name: "Amul Taaza Toned Milk (500ml)",
    category: "Dairy & Cold",
    unit: "Pouches",
    currentStock: 14,
    minStock: 40,
    deliveryDays: 1,
    purchasePrice: 25,
    sellingPrice: 27,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-24",
    barcode: "8901262010012",
    expiryDate: "2026-11-27", // FEFO 1st batch
    isFastExpirable: true,
    clearanceDiscountPrice: 25,
    status: "active",
    batches: [
      { id: "b-milk-1", batchNo: "LOT-M24A", quantity: 8, expiryDate: "2026-11-27", receivedDate: "2026-11-24", purchasePrice: 25 },
      { id: "b-milk-2", batchNo: "LOT-M25B", quantity: 6, expiryDate: "2026-11-29", receivedDate: "2026-11-25", purchasePrice: 25 },
    ],
  },
  {
    id: "prod-3",
    name: "Maggi 2-Minute Masala Noodles (70g)",
    category: "Instant Food",
    unit: "Packets",
    currentStock: 22,
    minStock: 30,
    deliveryDays: 3,
    purchasePrice: 12,
    sellingPrice: 14,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-15",
    barcode: "8901058852445",
    expiryDate: "2027-07-20",
    status: "active",
  },
  {
    id: "prod-4",
    name: "Tata Salt Vacuum Evaporated (1kg)",
    category: "Staples & Spices",
    unit: "Packets",
    currentStock: 48,
    minStock: 20,
    deliveryDays: 4,
    purchasePrice: 24,
    sellingPrice: 28,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-20",
    barcode: "8901030010015",
    expiryDate: "2028-10-31",
    status: "active",
  },
  {
    id: "prod-5",
    name: "Fortune Sunlite Refined Sunflower Oil (1L)",
    category: "Oils & Ghee",
    unit: "Pouches",
    currentStock: 11,
    minStock: 16,
    deliveryDays: 3,
    purchasePrice: 132,
    sellingPrice: 148,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-16",
    barcode: "8906007280145",
    expiryDate: "2027-08-15",
    status: "active",
  },
  {
    id: "prod-6",
    name: "Colgate Strong Teeth Toothpaste (150g)",
    category: "Personal Care",
    unit: "Pcs",
    currentStock: 19,
    minStock: 12,
    deliveryDays: 4,
    purchasePrice: 88,
    sellingPrice: 105,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-19",
    barcode: "8901314010523",
    expiryDate: "2028-04-10",
    status: "active",
  },
  {
    id: "prod-7",
    name: "Surf Excel Quick Wash Detergent (1kg)",
    category: "Cleaning & Household",
    unit: "Packets",
    currentStock: 9,
    minStock: 15,
    deliveryDays: 3,
    purchasePrice: 135,
    sellingPrice: 155,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-14",
    barcode: "8901030383782",
    expiryDate: "2028-09-25",
    status: "active",
  },
  {
    id: "prod-8",
    name: "Coca-Cola Original Taste (750ml PET)",
    category: "Beverages",
    unit: "Bottles",
    currentStock: 6,
    minStock: 24,
    deliveryDays: 2,
    purchasePrice: 34,
    sellingPrice: 40,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-21",
    barcode: "8901764012234",
    expiryDate: "2027-03-30",
    status: "active",
  },
  {
    id: "prod-9",
    name: "India Gate Basmati Rice Feast Rozzana (5kg)",
    category: "Staples & Grains",
    unit: "Bags",
    currentStock: 7,
    minStock: 12,
    deliveryDays: 5,
    purchasePrice: 380,
    sellingPrice: 430,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-12",
    barcode: "8901537001021",
    expiryDate: "2028-11-15",
    status: "active",
  },
  {
    id: "prod-10",
    name: "Madhur Pure & Hygienic Sugar (1kg)",
    category: "Staples & Grains",
    unit: "Packets",
    currentStock: 35,
    minStock: 25,
    deliveryDays: 3,
    purchasePrice: 44,
    sellingPrice: 50,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-20",
    barcode: "8906010580121",
    expiryDate: "2028-05-20",
    status: "active",
  },
  {
    id: "prod-11",
    name: "Aashirvaad Shudh Chakki Atta (5kg)",
    category: "Staples & Grains",
    unit: "Bags",
    currentStock: 15,
    minStock: 22,
    deliveryDays: 3,
    purchasePrice: 235,
    sellingPrice: 265,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-17",
    barcode: "8901030722123",
    expiryDate: "2027-02-28",
    status: "active",
  },
  {
    id: "prod-12",
    name: "MDH Deggi Mirch Powder (100g)",
    category: "Staples & Spices",
    unit: "Boxes",
    currentStock: 28,
    minStock: 10,
    deliveryDays: 4,
    purchasePrice: 74,
    sellingPrice: 88,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-10",
    barcode: "8902167000102",
    expiryDate: "2027-11-10",
    status: "active",
  },
  {
    id: "prod-13",
    name: "Dettol Original Bathing Soap (125g x 3)",
    category: "Personal Care",
    unit: "Packs",
    currentStock: 16,
    minStock: 12,
    deliveryDays: 3,
    purchasePrice: 142,
    sellingPrice: 165,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-18",
    barcode: "8901396010015",
    expiryDate: "2028-08-18",
    status: "active",
  },
  {
    id: "prod-14",
    name: "Haldiram's Nagpur Aloo Bhujia (200g)",
    category: "Snacks & Biscuits",
    unit: "Packets",
    currentStock: 11,
    minStock: 20,
    deliveryDays: 2,
    purchasePrice: 48,
    sellingPrice: 58,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-19",
    barcode: "8904063200124",
    expiryDate: "2026-12-10", // 15 days left
    status: "active",
  },
  {
    id: "prod-15",
    name: "Brooke Bond Red Label Tea (500g)",
    category: "Beverages",
    unit: "Boxes",
    currentStock: 22,
    minStock: 12,
    deliveryDays: 4,
    purchasePrice: 245,
    sellingPrice: 280,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-16",
    barcode: "8901030020144",
    expiryDate: "2027-10-15",
    status: "active",
  },
  {
    id: "prod-16",
    name: "Britannia 100% Whole Wheat Bread (400g)",
    category: "Bakery & Bread",
    unit: "Packets",
    currentStock: 12,
    minStock: 8,
    deliveryDays: 1,
    purchasePrice: 40,
    sellingPrice: 50,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-24",
    barcode: "8901063012015",
    expiryDate: "2026-11-26", // FEFO 1st batch
    isFastExpirable: true,
    clearanceDiscountPrice: 42,
    status: "active",
    batches: [
      { id: "b-bread-1", batchNo: "LOT-BR24", quantity: 5, expiryDate: "2026-11-26", receivedDate: "2026-11-24", purchasePrice: 40 },
      { id: "b-bread-2", batchNo: "LOT-BR25", quantity: 7, expiryDate: "2026-11-28", receivedDate: "2026-11-25", purchasePrice: 40 },
    ],
  },
  {
    id: "prod-17",
    name: "Amul Masti Spiced Buttermilk / Chaas (200ml)",
    category: "Dairy & Cold",
    unit: "Pouches",
    currentStock: 18,
    minStock: 15,
    deliveryDays: 1,
    purchasePrice: 12,
    sellingPrice: 15,
    supplierName: "",
    supplierPhone: "",
    lastRestockedDate: "2026-11-24",
    barcode: "8901262030010",
    expiryDate: "2026-11-27", // Expires in 2 days!
    isFastExpirable: true,
    clearanceDiscountPrice: 12,
    status: "active",
  },
];

// Helper to generate past 30 days of realistic sales data
export function generatePastSales(products = INITIAL_PRODUCTS, days = 30) {
  const sales = [];
  const today = new Date();

  const baselineRates = {
    "prod-1": 13,
    "prod-2": 28,
    "prod-3": 5.2,
    "prod-4": 5.8,
    "prod-5": 4.1,
    "prod-6": 2.4,
    "prod-7": 3.6,
    "prod-8": 8.5,
    "prod-9": 1.9,
    "prod-10": 6.8,
    "prod-11": 4.9,
    "prod-12": 1.4,
    "prod-13": 2.1,
    "prod-14": 4.6,
    "prod-15": 2.3,
    "prod-16": 4.2, // Bread
    "prod-17": 5.8, // Chaas
  };

  for (let i = days; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;

    products.forEach((prod) => {
      const base = baselineRates[prod.id] || 3.0;
      const weekendMultiplier = isWeekend ? (["prod-1", "prod-2", "prod-3", "prod-8", "prod-14", "prod-16", "prod-17"].includes(prod.id) ? 1.35 : 1.1) : 1.0;
      
      let recentTrend = 1.0;
      if (i <= 7) {
        if (prod.id === "prod-2") recentTrend = 1.30;
        if (prod.id === "prod-1") recentTrend = 1.20;
      }

      const seed = (i * 37 + prod.name.length * 13) % 100;
      const jitter = 0.8 + (seed / 100) * 0.4;
      let qty = Math.round(base * weekendMultiplier * recentTrend * jitter);
      if (qty < 0) qty = 0;

      if (qty > 0 || Math.random() > 0.1) {
        const totalAmount = qty * prod.sellingPrice;
        sales.push({
          id: `sale-${dateStr}-${prod.id}`,
          date: dateStr,
          productId: prod.id,
          productName: prod.name,
          quantity: qty,
          sellingPrice: prod.sellingPrice,
          totalAmount: totalAmount,
          paymentMode: (seed % 3 === 0) ? "UPI" : (seed % 3 === 1) ? "Cash" : "Khata",
          createdOffline: true,
        });
      }
    });
  }

  return sales;
}

export const INITIAL_ORDERS = [
  {
    id: "ord-1",
    productId: "prod-2",
    productName: "Amul Taaza Toned Milk (500ml)",
    supplierName: "",
    orderDate: "2026-11-25",
    expectedDelivery: "2026-11-26",
    quantity: 40,
    cost: 40 * 25,
    status: "ordered",
  }
];
