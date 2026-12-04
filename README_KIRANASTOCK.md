# KiranaStock AI (किराना स्टॉक AI) 🛒
### Smart Inventory & Restocking Predictor for Small Kirana Stores in India

A modern, simple, and functional web application designed specifically for Indian kirana store owners (दुकानदार) to prevent stockouts, predict demand, and restock products on time using mathematical calculations and realistic retail lead times.

---

## 🌟 Key Features

### 1. 📊 Real-Time Dashboard
- **6 Top KPI Cards**:
  - Total Products in Store
  - Products Running Low ($\le 2$ days left)
  - Products Needing Reorder Soon (below Reorder Point)
  - Estimated Inventory Capital Value (in ₹)
  - Products at Risk Before Next Supplier Delivery (Lead Time Risk)
  - Today's Sales (Revenue in ₹ & Units sold)
- **Urgent Delivery Risk Alert Banner**: Highlights items that will hit zero before distributor delivery arrives.
- **7-Day Sales Trend Velocity Chart**: Interactive SVG bar chart showing daily revenue & units.
- **Stock Health Distribution Meter**: Breakdown across Critical, Reorder Needed, Reorder Soon, Optimal, and Overstocked.
- **Immediate Restock Priorities**: Top urgent items with 1-click "Mark Ordered".

### 2. 📦 Inventory Management
- Full CRUD operations: **Add, Edit, and Delete** products.
- Fields: Product Name, Category, Unit (Packets, Pouches, Bottles, Bags, etc.), Current Stock, Safety Stock (Min Buffer), Supplier Delivery Days (Lead Time), Purchase Price, Selling Price, Supplier Name, and WhatsApp Phone.
- **Quick Adjust Shelf Stock (+ / -)**: Fast inline counters for daily physical shelf verification.
- Search, filter by Category, filter by Health Status, and sort by Urgency / Value / Name.

### 3. 📈 Sales Data & CSV Importer
- **Quick POS / Log Customer Sale Modal**: Record daily sales with automatic stock deduction and payment method tracking (📱 UPI / QR, 💵 Cash, 📒 Khata/Udhar).
- **Functional CSV Upload & Parser**:
  - Drag-and-drop or file upload.
  - Automatically maps and validates headers (`Date, Product Name, Quantity, Selling Price, Payment Mode`).
  - Previews parsed rows and flags invalid entries before importing.
- **Downloadable Sample CSV Template**: One-click download with realistic Indian Kirana rows.
- **Average Daily Sales (ADS) Velocity**: Detailed table showing 30-Day ADS, 7-Day ADS, and % Growth/Decline trend.
- **Export Sales CSV**: Download complete sales transaction history.

### 4. 🧠 AI Restock Prediction Engine
- **100% Deterministic & Auditable Mathematics**:
  - **Average Daily Sales ($ADS$)**: $\text{Total Units Sold in 30 Days} \div 30$.
  - **Days Until Stockout**: $\text{Current Stock} \div ADS$.
  - **Lead Time Demand ($LTD$)**: $ADS \times \text{Supplier Delivery Days}$.
  - **Reorder Point ($ROP$)**: $LTD + \text{Safety Stock}$.
  - **Lead Time Risk**: $\text{Current Stock} < LTD$ (Stock runs out before supplier vehicle arrives).
  - **Recommended Order Quantity**: $(ADS \times \text{Target Coverage Days}) + LTD + \text{Safety Stock} - \text{Current Stock}$.
  - **Predicted Demand**: Next 7 Days and 30 Days (with demand surge adjustments).
- **Configurable Target Stock Coverage**: Toggle between 7, 14 (recommended), 21, or 30 days.
- **"Math / Formula Inspector" Modal**: Click "Math" on any product to view exact numerical steps and equations.

### 5. 🚨 Restock Recommendations & WhatsApp PO Generator
- Dedicated page for products needing distributor orders.
- Filter by Distributor / Agency (e.g., Amul, Nestle, Parle, ITC, Adani Wilmar).
- Editable suggested order quantities with real-time restock budget calculation.
- **"Mark as Ordered"**: Moves product into "In Transit" status.
- **"Mark as Restocked"**: Confirms received shipment and instantly updates inventory stock.
- **WhatsApp Order Slip Generator**: Generates formatted bilingual (Hindi + English) purchase orders with 1-click **"Copy to Clipboard"** and **"Send on WhatsApp"** (`wa.me`) integration.

### 6. 💡 Smart Natural-Language Insights
Generates plain, non-technical advice:
- *"Maggi 70g may run out in 4 days."*
- *"You sold 30% more Amul milk this week than last week."*
- *"You may need to order 24 packets of biscuits."*
- *"5 products are at risk of running out before the next delivery."*
- *"₹14,200 is tied up in slow-moving inventory (>45 days stock)."*
- **Bilingual Hindi / Hinglish Toggle**: Instant Hindi explanations for shopkeepers across India.

### 7. ⚙️ Settings & Offline Data Management
- Store Profile (Store Name, Owner Name, WhatsApp Number, Address).
- **100% LocalStorage Offline Ready**: No account setup, no paid APIs required.
- **Reset to Realistic Sample Data**: Restores 15 Indian kirana staple products with 30-day sales history.
- **Backup & Restore**: Export full JSON backup or restore anytime.

---

## 🛍️ Preloaded Realistic Sample Products

1. **Parle-G Gluco Biscuits (800g)** - High daily velocity, low stock
2. **Amul Taaza Toned Milk (500ml)** - Fast mover, critical lead time risk
3. **Maggi 2-Minute Masala Noodles (70g)** - Consistent snack, runs out in ~4 days
4. **Tata Salt Vacuum Evaporated (1kg)** - Steady seller
5. **Fortune Sunlite Refined Sunflower Oil (1L)** - High value, reorder needed
6. **Colgate Strong Teeth Toothpaste (150g)** - Hygiene staple
7. **Surf Excel Quick Wash Detergent (1kg)** - Cleaning staple
8. **Coca-Cola Original Taste (750ml PET)** - Beverage, high velocity
9. **India Gate Basmati Rice Feast Rozzana (5kg)** - Premium staple grain
10. **Madhur Pure & Hygienic Sugar (1kg)** - Regular staple
11. **Aashirvaad Shudh Chakki Atta (5kg)** - Daily staple
12. **MDH Deggi Mirch Powder (100g)** - Spices
13. **Dettol Original Bathing Soap (125g x 3)** - Personal care
14. **Haldiram's Nagpur Aloo Bhujia (200g)** - Evening snack
15. **Brooke Bond Red Label Tea (500g)** - Beverage

---

## 🚀 How to Run Locally

```bash
# Navigate to the frontend directory
cd frontend

# Install dependencies (if not already installed)
npm install

# Start the Vite development server
npm run dev

# Or build for production
npm run build
npm run preview
```

Open [http://localhost:5173](http://localhost:5173) in your browser.
