import os
import csv
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

sample_dir = os.path.join(os.getcwd(), "sample_data")
os.makedirs(sample_dir, exist_ok=True)

# 1. Update shipping_bills_sample.csv with RBI 2026 test cases:
# - <= 10L vs > 10L
# - INR vs USD
# - Approaching deadline (7.5-9m) & Overdue (>9m)
sb_csv = os.path.join(sample_dir, "shipping_bills_sample.csv")
with open(sb_csv, "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow([
        "SB_Number", "SB_Date", "Port_Code", "IEC", "Exporter_Name", 
        "Buyer_Name", "Invoice_No", "Invoice_Date", "Currency", "FOB_Amount"
    ])
    # SB 1: USD 14,500 (>10L, INR ~12.07L). Matched via Marketplace ($14,350 net, $150 fees). Date: 2026-08-10 (3m ago)
    writer.writerow(["8492019", "2026-08-10", "INNSA1", "0319482012", "ACME EXPORTS INDIA PVT LTD", "APEX GLOBAL RETAIL LLC", "INV-2026-089", "2026-08-08", "USD", "14500.00"])
    
    # SB 2: USD 8,200 (<= 10L, INR ~6.82L - Reg 4(2) eligible!). Matched wire $8,165. Date: 2026-08-18 (3m ago)
    writer.writerow(["9281745", "2026-08-18", "INMAA1", "0319482012", "ACME EXPORTS INDIA PVT LTD", "NORDIC COMPONENTS GMBH", "INV-2026-094", "2026-08-15", "USD", "8200.00"])
    
    # SB 3: USD 22,000 (>10L, INR ~18.3L). Partial $21,120. Date: 2026-07-20 (4m ago)
    writer.writerow(["3391024", "2026-07-20", "INDEL4", "0319482012", "ACME EXPORTS INDIA PVT LTD", "PACIFIC RIM LOGISTICS PTE", "INV-2026-102", "2026-07-18", "USD", "22000.00"])
    
    # SB 4: USD 19,400 (>10L, INR ~16.1L). Overdue (>9 months, date 2026-01-15, >300d elapsed). Unmatched
    writer.writerow(["5510293", "2026-01-15", "INBOM4", "0319482012", "ACME EXPORTS INDIA PVT LTD", "EUROASIA TRADING CORP", "INV-2026-041", "2026-01-12", "USD", "19400.00"])
    
    # SB 5: USD 6,750 (<= 10L, INR ~5.61L - Reg 4(2) eligible!). Matched $6,750. Date: 2026-09-02 (2.5m ago)
    writer.writerow(["7719284", "2026-09-02", "INCOK1", "0319482012", "ACME EXPORTS INDIA PVT LTD", "AUSTIN PRECISION TOOLS LLC", "INV-2026-115", "2026-08-30", "USD", "6750.00"])
    
    # SB 6: Approaching Deadline Test Case! USD 11,800 (<= 10L, INR ~9.82L). Dated 2026-03-20 (~239 days elapsed -> Approaching 9m deadline!)
    writer.writerow(["6628190", "2026-03-20", "INNSA1", "0319482012", "ACME EXPORTS INDIA PVT LTD", "TORONTO VALVES INC", "INV-2026-062", "2026-03-18", "USD", "11800.00"])
    
    # SB 7: Rupee Invoicing Test Case! INR 850,000 (<= 10L). Rupee trade settlement mechanism. 12-month limit! Dated 2026-02-10 (9m elapsed, not overdue because 12m limit!)
    writer.writerow(["9910482", "2026-02-10", "INNSA1", "0319482012", "ACME EXPORTS INDIA PVT LTD", "MOSCOW INDUSTRIAL TRADING", "INV-2026-INR-01", "2026-02-08", "INR", "850000.00"])

# 2. Update bank_inward_remittances_sample.csv
bank_csv = os.path.join(sample_dir, "bank_inward_remittances_sample.csv")
with open(bank_csv, "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow([
        "IRM_Ref", "Settlement_Date", "Remitter_Name", "Currency", 
        "Credit_Amount_FCY", "Exchange_Rate", "Credit_Amount_INR", 
        "Bank_Charges_FCY", "Purpose_Code", "Narrative_Remarks", "Invoice_No"
    ])
    writer.writerow(["IRM/HDFC/2026/0912", "2026-08-25", "APEX GLOBAL RETAIL LLC", "USD", "14350.00", "83.25", "1194637.50", "150.00", "P0102", "INWARD WIRE REF INV-2026-089 SB 8492019", "INV-2026-089"])
    writer.writerow(["IRM/HDFC/2026/0934", "2026-08-28", "NORDIC COMPONENTS GMBH", "USD", "8165.00", "83.30", "680144.50", "35.00", "P0102", "WIRE FOR INV-2026-094 VIA DEUTSCHE BANK", "INV-2026-094"])
    writer.writerow(["IRM/HDFC/2026/0978", "2026-08-30", "PACIFIC RIM LOGISTICS PTE", "USD", "21120.00", "83.18", "1756761.60", "880.00", "P0102", "EXPORT SETTLEMENT INV-2026-102 LESS FEES", "INV-2026-102"])
    writer.writerow(["IRM/HDFC/2026/1005", "2026-09-12", "AUSTIN PRECISION TOOLS LLC", "USD", "6750.00", "83.22", "561735.00", "0.00", "P0102", "FULL PROCEEDS INV-2026-115 WELLS FARGO", "INV-2026-115"])
    writer.writerow(["IRM/HDFC/2026/1055", "2026-04-05", "MOSCOW INDUSTRIAL TRADING", "INR", "850000.00", "1.00", "850000.00", "0.00", "P0102", "SPECIAL RUPEE VOSTRO ACCOUNT CREDIT INV-2026-INR-01", "INV-2026-INR-01"])

# 3. Create import_bills_of_entry_sample.csv
boe_csv = os.path.join(sample_dir, "import_bills_of_entry_sample.csv")
with open(boe_csv, "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow([
        "BoE_Number", "BoE_Date", "Port_Code", "IEC", "Importer_Name",
        "Supplier_Name", "Invoice_No", "Invoice_Date", "Currency", "CIF_Value",
        "CIF_INR", "Importer_Type", "Import_Type"
    ])
    # BoE 1: Goods > 10L ($18,500 = ~15.4L). Corporate. Matched with ORM.
    writer.writerow(["9102834", "2026-05-15", "INNSA1", "0319482012", "ACME EXPORTS INDIA PVT LTD", "SHANGHAI PRECISION TOOLS CO", "INV-IMP-2026-01", "2026-05-10", "USD", "18500.00", "1540125.00", "Company", "Goods"])
    
    # BoE 2: Goods <= 10L ($9,200 = ~7.65L). Reg 4(2) Self-Declaration Eligible.
    writer.writerow(["8831920", "2026-06-20", "INMAA1", "0319482012", "ACME EXPORTS INDIA PVT LTD", "TOKYO ADVANCED BEARINGS", "INV-IMP-2026-02", "2026-06-18", "USD", "9200.00", "765900.00", "Company", "Goods"])
    
    # BoE 3: Goods in INR <= 10L (INR 480,000). Reg 4(2) Self-Declaration Eligible.
    writer.writerow(["6610294", "2026-07-12", "INDEL4", "0319482012", "ACME EXPORTS INDIA PVT LTD", "DUBAI INDUSTRIAL TRADING", "INV-IMP-2026-03", "2026-07-08", "INR", "480000.00", "480000.00", "Company", "Goods"])
    
    # BoE 4: Service Import by Individual ($14,000 = ~11.6L). EXEMPT per Nov 2, 2026 amendment (importer == Individual)!
    writer.writerow(["7710291", "2026-08-05", "INDEL4", "0319482012", "RAJESH SHARMA (PROPRIETOR)", "CLOUDHOST SERVICES USA", "INV-SRV-2026-01", "2026-08-01", "USD", "14000.00", "1165500.00", "Individual", "Services"])
    
    # BoE 5: Service Import by Company <= 10L ($8,500 = ~7.07L). EXEMPT per Nov 2, 2026 amendment (value <= 10L)!
    writer.writerow(["7710292", "2026-08-15", "INBOM4", "0319482012", "ACME EXPORTS INDIA PVT LTD", "BERLIN CONSULTING GMBH", "INV-SRV-2026-02", "2026-08-12", "USD", "8500.00", "707625.00", "Company", "Services"])
    
    # BoE 6: Service Import by Company > 10L ($25,000 = ~20.8L). Tracked under IDPMS! Matched with ORM.
    writer.writerow(["7710293", "2026-08-20", "INBOM4", "0319482012", "ACME EXPORTS INDIA PVT LTD", "ZURICH ENGINEERING AG", "INV-SRV-2026-03", "2026-08-18", "USD", "25000.00", "2081250.00", "Company", "Services"])
    
    # BoE 7: Goods Overdue > 10L ($31,000 = ~25.8L). Dated 2026-04-02 (>220 days ago). Unmatched ORM.
    writer.writerow(["4410982", "2026-04-02", "INNSA1", "0319482012", "ACME EXPORTS INDIA PVT LTD", "KOREA SHIPBUILDING CORP", "INV-IMP-2026-04", "2026-03-28", "USD", "31000.00", "2580750.00", "Company", "Goods"])

# 4. Create bank_outward_remittances_sample.csv
orm_csv = os.path.join(sample_dir, "bank_outward_remittances_sample.csv")
with open(orm_csv, "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow([
        "ORM_Ref", "SWIFT_Ref", "Remittance_Date", "Beneficiary_Name", "Currency",
        "Paid_Amount_FCY", "Exchange_Rate", "Paid_Amount_INR", "Invoice_No", "Purpose_Code", "Narrative_Remarks"
    ])
    writer.writerow(["ORM/HDFC/2026/801", "SWIFTN20260519", "2026-05-20", "SHANGHAI PRECISION TOOLS CO", "USD", "18500.00", "83.25", "1540125.00", "INV-IMP-2026-01", "S0102", "PAYMENT FOR BOE 9102834 INV-IMP-2026-01"])
    writer.writerow(["ORM/HDFC/2026/842", "SWIFTN20260625", "2026-06-25", "TOKYO ADVANCED BEARINGS", "USD", "9200.00", "83.20", "765440.00", "INV-IMP-2026-02", "S0102", "SETTLEMENT FOR INV-IMP-2026-02 BOE 8831920"])
    writer.writerow(["ORM/HDFC/2026/888", "SWIFTN20260718", "2026-07-18", "DUBAI INDUSTRIAL TRADING", "INR", "480000.00", "1.00", "480000.00", "INV-IMP-2026-03", "S0102", "RUPEE DIRECT SETTLEMENT INV-IMP-2026-03"])
    writer.writerow(["ORM/HDFC/2026/915", "SWIFTN20260828", "2026-08-28", "ZURICH ENGINEERING AG", "USD", "25000.00", "83.30", "2082500.00", "INV-SRV-2026-03", "S1002", "ENGINEERING TECHNICAL SERVICES INV-SRV-2026-03"])

# 5. Create dgft_ebrc_status_sample.csv
ebrc_csv = os.path.join(sample_dir, "dgft_ebrc_status_sample.csv")
with open(ebrc_csv, "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow([
        "Shipping_Bill_No", "SB_Date", "Port_Code", "Invoice_No", "eBRC_Number",
        "eBRC_Date", "Bank_Name", "IFSC_Code", "Realized_Currency", "Realized_Amount_FCY",
        "Realized_Amount_INR", "Status"
    ])
    # SB 8492019: e-BRC Generated
    writer.writerow(["8492019", "2026-08-10", "INNSA1", "INV-2026-089", "BRC20260899120", "2026-08-28", "HDFC Bank Ltd", "HDFC0000060", "USD", "14350.00", "1194637.50", "Active"])
    
    # SB 7719284: e-BRC Generated
    writer.writerow(["7719284", "2026-09-02", "INCOK1", "INV-2026-115", "BRC20260948190", "2026-09-18", "HDFC Bank Ltd", "HDFC0000060", "USD", "6750.00", "561735.00", "Active"])
    
    # SB 9910482: e-BRC Generated (INR Vostro)
    writer.writerow(["9910482", "2026-02-10", "INNSA1", "INV-2026-INR-01", "BRC20260410294", "2026-04-12", "HDFC Bank Ltd", "HDFC0000060", "INR", "850000.00", "850000.00", "Active"])
    
    # Note: SB 9281745 ($8,165) and SB 3391024 ($21,120) are NOT in the DGFT e-BRC dump!
    # They will be flagged as "e-BRC Pending Bank Upload", blocking export incentives!

# 6. Generate Realistic Import Bill of Entry PDF
def create_boe_pdf(filepath):
    doc = SimpleDocTemplate(filepath, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=30, bottomMargin=30)
    styles = getSampleStyleSheet()
    normal = styles['Normal']
    h1 = ParagraphStyle('H1', parent=normal, fontName='Helvetica-Bold', fontSize=11, alignment=1, leading=14, textColor=colors.HexColor('#0F172A'))
    h2 = ParagraphStyle('H2', parent=normal, fontName='Helvetica', fontSize=8.5, alignment=1, leading=11, textColor=colors.HexColor('#475569'))
    th = ParagraphStyle('TH', parent=normal, fontName='Helvetica-Bold', fontSize=8, leading=10, textColor=colors.HexColor('#1E293B'))
    td = ParagraphStyle('TD', parent=normal, fontName='Helvetica', fontSize=8, leading=10, textColor=colors.HexColor('#0F172A'))

    story = []
    story.append(Paragraph("INDIAN CUSTOMS EDI SYSTEM - IMPORT HOME CONSUMPTION COPY", h1))
    story.append(Paragraph("CENTRAL BOARD OF INDIRECT TAXES AND CUSTOMS | ICEGATE IDPMS GATEWAY", h2))
    story.append(Spacer(1, 6))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0F172A'), spaceAfter=8))

    data_top = [
        [Paragraph("<b>Customs Port:</b> INNSA1", td), Paragraph("<b>Bill of Entry No:</b> 9102834", td), Paragraph("<b>BoE Date:</b> 2026-05-15", td)],
        [Paragraph("<b>IEC:</b> 0319482012", td), Paragraph("<b>Importer Type:</b> Company", td), Paragraph("<b>Import Category:</b> Goods", td)],
        [Paragraph("<b>Importer Name:</b> ACME EXPORTS INDIA PVT LTD", td), Paragraph("<b>Supplier:</b> SHANGHAI PRECISION TOOLS CO", td), Paragraph("<b>Country of Origin:</b> CHINA", td)]
    ]
    t1 = Table(data_top, colWidths=[180, 180, 180])
    t1.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t1)
    story.append(Spacer(1, 10))

    story.append(Paragraph("<b>COMMERCIAL INVOICE & CIF VALUATION</b>", th))
    story.append(Spacer(1, 4))
    data_inv = [
        [Paragraph("Invoice No", th), Paragraph("Invoice Date", th), Paragraph("Currency", th), Paragraph("CIF Value (USD)", th), Paragraph("Assessable Value (INR)", th)],
        [Paragraph("INV-IMP-2026-01", td), Paragraph("2026-05-10", td), Paragraph("USD", td), Paragraph("$18,500.00", td), Paragraph("₹1,540,125.00", td)]
    ]
    t2 = Table(data_inv, colWidths=[100, 90, 70, 140, 140])
    t2.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t2)
    story.append(Spacer(1, 12))

    story.append(Paragraph("FEMA 1999 & IDPMS Declaration: Outward remittance to be knocked off through Authorized Dealer Category-I bank on RBI IDPMS portal within prescribed period.", ParagraphStyle('Foot', parent=normal, fontName='Helvetica-Oblique', fontSize=7, leading=9, textColor=colors.HexColor('#64748B'))))
    doc.build(story)

create_boe_pdf(os.path.join(sample_dir, "BoE_9102834_INNSA1.pdf"))
print("Generated all updated sample files for EDPMS, IDPMS, e-BRC and 2026 regulations!")
