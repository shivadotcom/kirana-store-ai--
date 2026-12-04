import os
import csv
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

def create_icegate_pdf(filepath, sb_no, sb_date, port_code, inv_no, inv_date, fob_val, buyer, exporter, items_desc):
    doc = SimpleDocTemplate(filepath, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=30, bottomMargin=30)
    styles = getSampleStyleSheet()
    normal = styles['Normal']

    header_style = ParagraphStyle(
        'HeaderStyle',
        parent=normal,
        fontName='Helvetica-Bold',
        fontSize=11,
        alignment=1, # Center
        leading=14,
        textColor=colors.HexColor('#0F172A')
    )
    sub_header = ParagraphStyle(
        'SubHeader',
        parent=normal,
        fontName='Helvetica',
        fontSize=8.5,
        alignment=1,
        leading=11,
        textColor=colors.HexColor('#475569')
    )
    th_style = ParagraphStyle(
        'TH',
        parent=normal,
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        textColor=colors.HexColor('#1E293B')
    )
    td_style = ParagraphStyle(
        'TD',
        parent=normal,
        fontName='Helvetica',
        fontSize=8,
        leading=10,
        textColor=colors.HexColor('#0F172A')
    )

    story = []

    # Customs Header
    story.append(Paragraph("INDIAN CUSTOMS EDI SYSTEM - EXPORT PROMOTION COPY", header_style))
    story.append(Paragraph("CENTRAL BOARD OF INDIRECT TAXES AND CUSTOMS | ICEGATE NATIONAL PORTAL", sub_header))
    story.append(Spacer(1, 6))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0F172A'), spaceAfter=8))

    # Basic SB Details Table
    sb_table_data = [
        [
            Paragraph(f"<b>Customs Port of Loading:</b> {port_code}", td_style),
            Paragraph(f"<b>Shipping Bill No:</b> {sb_no}", td_style),
            Paragraph(f"<b>SB Date:</b> {sb_date}", td_style)
        ],
        [
            Paragraph(f"<b>IEC:</b> 0319482012", td_style),
            Paragraph(f"<b>CB Code:</b> AAACB8892RCH001", td_style),
            Paragraph(f"<b>State of Origin:</b> MAHARASHTRA", td_style)
        ],
        [
            Paragraph(f"<b>Exporter Name:</b> {exporter}", td_style),
            Paragraph(f"<b>Consignee / Buyer:</b> {buyer}", td_style),
            Paragraph(f"<b>Country of Destination:</b> UNITED STATES", td_style)
        ]
    ]

    t_sb = Table(sb_table_data, colWidths=[180, 180, 180])
    t_sb.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t_sb)
    story.append(Spacer(1, 10))

    # Invoice Details Section
    story.append(Paragraph("<b>COMMERCIAL INVOICE & CURRENCY VALUATION DETAILS</b>", th_style))
    story.append(Spacer(1, 4))

    inv_table_data = [
        [
            Paragraph("Invoice No", th_style),
            Paragraph("Invoice Date", th_style),
            Paragraph("Currency", th_style),
            Paragraph("Total FOB Value (USD)", th_style),
            Paragraph("Freight (USD)", th_style),
            Paragraph("Insurance (USD)", th_style)
        ],
        [
            Paragraph(inv_no, td_style),
            Paragraph(inv_date, td_style),
            Paragraph("USD", td_style),
            Paragraph(f"${fob_val:,.2f}", td_style),
            Paragraph("$0.00", td_style),
            Paragraph("$0.00", td_style)
        ]
    ]
    t_inv = Table(inv_table_data, colWidths=[90, 80, 60, 120, 95, 95])
    t_inv.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('ALIGN', (3,1), (5,1), 'RIGHT'),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t_inv)
    story.append(Spacer(1, 10))

    # Item particulars
    story.append(Paragraph("<b>ITEMIZED EXPORT GOODS SPECIFICATION</b>", th_style))
    story.append(Spacer(1, 4))
    item_table_data = [
        [
            Paragraph("Item #", th_style),
            Paragraph("RITC / HS Code", th_style),
            Paragraph("Description of Goods", th_style),
            Paragraph("Quantity", th_style),
            Paragraph("Unit Price", th_style),
            Paragraph("FOB Value", th_style)
        ],
        [
            Paragraph("001", td_style),
            Paragraph("73181500", td_style),
            Paragraph(items_desc, td_style),
            Paragraph("1,250 PCS", td_style),
            Paragraph(f"${fob_val/1250:,.2f}", td_style),
            Paragraph(f"${fob_val:,.2f}", td_style)
        ]
    ]
    t_item = Table(item_table_data, colWidths=[40, 80, 220, 60, 65, 75])
    t_item.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t_item)
    story.append(Spacer(1, 12))

    # Statutory declaration footer
    footer_text = "Declaration under Foreign Trade Policy (2023-28) & FEMA 1999: We declare that the particulars given above are true and correct. Export proceeds shall be realized within the prescribed period of nine months from date of shipment through Authorized Dealer Category-I bank."
    story.append(Paragraph(footer_text, ParagraphStyle('Foot', parent=normal, fontName='Helvetica-Oblique', fontSize=7, leading=9, textColor=colors.HexColor('#64748B'))))
    story.append(Spacer(1, 14))

    # Signatures
    sig_data = [
        [Paragraph("<b>Let Export Order (LEO) Granted</b><br/>Customs Appraiser: VERIFIED & CLEARED", td_style),
         Paragraph("<b>For Exporter / Authorized Signatory</b><br/>Digitally Signed via ICEGATE PKI", td_style)]
    ]
    t_sig = Table(sig_data, colWidths=[270, 270])
    story.append(t_sig)

    doc.build(story)
    print(f"Generated PDF: {filepath}")

def generate_all_samples():
    sample_dir = os.path.join(os.getcwd(), "sample_data")
    os.makedirs(sample_dir, exist_ok=True)

    # 1. Generate realistic PDF Shipping Bills
    create_icegate_pdf(
        filepath=os.path.join(sample_dir, "SB_8492019_INNSA1.pdf"),
        sb_no="8492019",
        sb_date="2024-03-12",
        port_code="INNSA1",
        inv_no="INV-2024-089",
        inv_date="2024-03-10",
        fob_val=14500.0,
        buyer="APEX GLOBAL RETAIL LLC (USA)",
        exporter="ACME EXPORTS INDIA PRIVATE LIMITED",
        items_desc="High Precision Industrial Fasteners & Brass Valve Assemblies"
    )

    create_icegate_pdf(
        filepath=os.path.join(sample_dir, "SB_9281745_INMAA1.pdf"),
        sb_no="9281745",
        sb_date="2024-03-18",
        port_code="INMAA1",
        inv_no="INV-2024-094",
        inv_date="2024-03-15",
        fob_val=8200.0,
        buyer="NORDIC COMPONENTS GMBH",
        exporter="ACME EXPORTS INDIA PRIVATE LIMITED",
        items_desc="Precision Cast Iron Flanges and Marine Couplings"
    )

    # 2. Generate Shipping Bills CSV (covering all 3 statuses)
    sb_csv = os.path.join(sample_dir, "shipping_bills_sample.csv")
    with open(sb_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([
            "SB_Number", "SB_Date", "Port_Code", "IEC", "Exporter_Name", 
            "Buyer_Name", "Invoice_No", "Invoice_Date", "Currency", "FOB_Amount"
        ])
        writer.writerow(["8492019", "2024-03-12", "INNSA1", "0319482012", "ACME EXPORTS INDIA PVT LTD", "APEX GLOBAL RETAIL LLC", "INV-2024-089", "2024-03-10", "USD", "14500.00"])
        writer.writerow(["9281745", "2024-03-18", "INMAA1", "0319482012", "ACME EXPORTS INDIA PVT LTD", "NORDIC COMPONENTS GMBH", "INV-2024-094", "2024-03-15", "USD", "8200.00"])
        writer.writerow(["3391024", "2024-03-22", "INDEL4", "0319482012", "ACME EXPORTS INDIA PVT LTD", "PACIFIC RIM LOGISTICS PTE", "INV-2024-102", "2024-03-20", "USD", "22000.00"])
        writer.writerow(["5510293", "2023-11-20", "INBOM4", "0319482012", "ACME EXPORTS INDIA PVT LTD", "EUROASIA TRADING CORP", "INV-2023-041", "2023-11-18", "USD", "19400.00"])
        writer.writerow(["7719284", "2024-03-28", "INCOK1", "0319482012", "ACME EXPORTS INDIA PVT LTD", "AUSTIN PRECISION TOOLS LLC", "INV-2024-115", "2024-03-25", "USD", "6750.00"])
    print(f"Generated CSV: {sb_csv}")

    # 3. Generate Bank Statement CSV
    bank_csv = os.path.join(sample_dir, "bank_inward_remittances_sample.csv")
    with open(bank_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([
            "IRM_Ref", "Settlement_Date", "Remitter_Name", "Currency", 
            "Credit_Amount_FCY", "Exchange_Rate", "Credit_Amount_INR", 
            "Bank_Charges_FCY", "Purpose_Code", "Narrative_Remarks", "Invoice_No"
        ])
        # Wire 1: Match for INV-2024-089 (Net 14350 from Amazon/Apex payout, $150 fees accounted)
        writer.writerow([
            "IRM/HDFC/2024/0912", "2024-03-25", "APEX GLOBAL RETAIL LLC", "USD",
            "14350.00", "83.25", "1194637.50", "150.00", "P0102",
            "INWARD WIRE REMITTANCE REF INV-2024-089 SB 8492019 VIA CITIBANK NY", "INV-2024-089"
        ])
        # Wire 2: Match for INV-2024-094 (Direct Wire $8,165, $35 SWIFT charge = -0.43% variance)
        writer.writerow([
            "IRM/HDFC/2024/0934", "2024-03-27", "NORDIC COMPONENTS GMBH", "USD",
            "8165.00", "83.30", "680144.50", "35.00", "P0102",
            "WIRE TFR FOR EXPORT INVOICE INV-2024-094 DEUTSCHE BANK FRANKFURT", "INV-2024-094"
        ])
        # Wire 3: Match for INV-2024-102 (Deduction of $880 intermediary charges = 4% variance)
        writer.writerow([
            "IRM/HDFC/2024/0978", "2024-04-02", "PACIFIC RIM LOGISTICS PTE", "USD",
            "21120.00", "83.18", "1756761.60", "880.00", "P0102",
            "EXPORT PAYMENT INV-2024-102 LESS AGENT COMMISSION AND INTERMEDIARY FEE", "INV-2024-102"
        ])
        # Wire 4: Exact Match for INV-2024-115 ($6,750 100% matched)
        writer.writerow([
            "IRM/HDFC/2024/1005", "2024-04-05", "AUSTIN PRECISION TOOLS LLC", "USD",
            "6750.00", "83.22", "561735.00", "0.00", "P0102",
            "FULL VALUE SETTLEMENT INV-2024-115 VIA WELLS FARGO NA", "INV-2024-115"
        ])
        # Wire 5: Unmapped Inward Remittance (For unmapped section in audit)
        writer.writerow([
            "IRM/HDFC/2024/1042", "2024-04-10", "TOKYO ADVANCED METALS LTD", "USD",
            "3400.00", "83.20", "282880.00", "25.00", "P0102",
            "ADVANCE PAYMENT FOR PROPOSED ORDERS REF ADV-9901", ""
        ])
    print(f"Generated CSV: {bank_csv}")

    # 4. Generate Marketplace Settlement CSV
    market_csv = os.path.join(sample_dir, "marketplace_settlement_sample.csv")
    with open(market_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([
            "Settlement_ID", "Invoice_No", "Channel", "Settlement_Date", 
            "Gross_Amount", "Fee_Deductions", "Net_Disbursed", "Currency", "Bank_Ref"
        ])
        writer.writerow([
            "MS-AMZ-2024-8841", "INV-2024-089", "Amazon Global Selling (US)", "2024-03-24",
            "14500.00", "150.00", "14350.00", "USD", "IRM/HDFC/2024/0912"
        ])
        writer.writerow([
            "MS-WAL-2024-3012", "INV-2024-102", "Walmart Marketplace US", "2024-04-01",
            "22000.00", "880.00", "21120.00", "USD", "IRM/HDFC/2024/0978"
        ])
    print(f"Generated CSV: {market_csv}")

if __name__ == "__main__":
    generate_all_samples()
