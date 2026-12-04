import os
import csv
import pandas as pd

def generate_test_suite():
    output_dir = os.path.join(os.getcwd(), "test_suite_data")
    os.makedirs(output_dir, exist_ok=True)
    backend_test_dir = os.path.join(os.getcwd(), "backend", "test_suite_data")
    os.makedirs(backend_test_dir, exist_ok=True)

    print(f"Generating synthetic edge-case test data in: {output_dir}")

    # =========================================================================
    # 1. Messy Export Shipping Bills (CSB-V & EDI formats)
    # Cases A, B, C, D, E (4 Amazon SBs), F (Dirty formatting & duplicates)
    # =========================================================================
    sb_rows = [
        # Case A: Boundary <= INR 10 Lakhs (INR 9,99,500) -> Must be Reg 4(2) eligible
        {
            "SB Number": "SB-1000101",
            "SB Date": "2026-08-15",
            "Port Code": "INNSA1",
            "IEC": "0319482012",
            "Exporter Name": "ACME GLOBAL EXPORTS PVT LTD",
            "Buyer Name": "NORDIC TRADING OY",
            "Invoice No": "INV-EXP-BOUNDARY-10L",
            "Invoice Date": "2026-08-10",
            "Currency": "INR",
            "FOB Amount": 999500.0
        },
        # Case B: Boundary > INR 10 Lakhs (INR 10,00,500) -> Full AD Bank Dossier required
        {
            "SB Number": "SB-1000102",
            "SB Date": "2026-08-15",
            "Port Code": "INNSA1",
            "IEC": "0319482012",
            "Exporter Name": "ACME GLOBAL EXPORTS PVT LTD",
            "Buyer Name": "PACIFIC RIM IMPORTERS LLC",
            "Invoice No": "INV-EXP-OVER-10L",
            "Invoice Date": "2026-08-10",
            "Currency": "INR",
            "FOB Amount": 1000500.0
        },
        # Case C: FX Deadline Test (USD invoice dated 9.5 months ago -> 2026-01-30)
        # Ref date: 2026-11-14 -> ~288 days > 270 days (9 months) -> Must flag Overdue
        {
            "SB Number": "SB-1000103",
            "SB Date": "2026-01-30",
            "Port Code": "INBOM4",
            "IEC": "0319482012",
            "Exporter Name": "ACME GLOBAL EXPORTS PVT LTD",
            "Buyer Name": "OVERSEAS BUYER DUBAI LLC",
            "Invoice No": "INV-EXP-OVERDUE-FX",
            "Invoice Date": "2026-01-25",
            "Currency": "USD",
            "FOB Amount": 5000.0
        },
        # Case D: INR Settlement Test (INR invoice dated 10.5 months ago -> 2026-01-01)
        # Ref date: 2026-11-14 -> 317 days. Since currency is INR, statutory limit is 12m (365 days).
        # Approaching threshold is 315 days. Must NOT flag Overdue!
        {
            "SB Number": "SB-1000104",
            "SB Date": "2026-01-01",
            "Port Code": "INBLR4",
            "IEC": "0319482012",
            "Exporter Name": "ACME GLOBAL EXPORTS PVT LTD",
            "Buyer Name": "COLOMBO TEA & COMMODITIES LTD",
            "Invoice No": "INV-EXP-INR-10M",
            "Invoice Date": "2025-12-28",
            "Currency": "INR",
            "FOB Amount": 450000.0
        },
        # Case E: Amazon Pooled Payout (4 separate CSB-V bills totaling $4,000)
        {
            "SB Number": "CSB-AMZ-001",
            "SB Date": "2026-09-10",
            "Port Code": "INDEL4",
            "IEC": "0319482012",
            "Exporter Name": "ACME GLOBAL EXPORTS PVT LTD",
            "Buyer Name": "AMAZON US CONSUMER A",
            "Invoice No": "INV-AMZ-POOL-1",
            "Invoice Date": "2026-09-08",
            "Currency": "USD",
            "FOB Amount": 1000.0
        },
        {
            "SB Number": "CSB-AMZ-002",
            "SB Date": "2026-09-11",
            "Port Code": "INDEL4",
            "IEC": "0319482012",
            "Exporter Name": "ACME GLOBAL EXPORTS PVT LTD",
            "Buyer Name": "AMAZON US CONSUMER B",
            "Invoice No": "INV-AMZ-POOL-2",
            "Invoice Date": "2026-09-09",
            "Currency": "USD",
            "FOB Amount": 1200.0
        },
        {
            "SB Number": "CSB-AMZ-003",
            "SB Date": "2026-09-12",
            "Port Code": "INDEL4",
            "IEC": "0319482012",
            "Exporter Name": "ACME GLOBAL EXPORTS PVT LTD",
            "Buyer Name": "AMAZON US CONSUMER C",
            "Invoice No": "INV-AMZ-POOL-3",
            "Invoice Date": "2026-09-10",
            "Currency": "USD",
            "FOB Amount": 800.0
        },
        {
            "SB Number": "CSB-AMZ-004",
            "SB Date": "2026-09-13",
            "Port Code": "INDEL4",
            "IEC": "0319482012",
            "Exporter Name": "ACME GLOBAL EXPORTS PVT LTD",
            "Buyer Name": "AMAZON US CONSUMER D",
            "Invoice No": "INV-AMZ-POOL-4",
            "Invoice Date": "2026-09-11",
            "Currency": "USD",
            "FOB Amount": 1000.0
        },
        # Case F: Dirty Formatting (Missing port code, extra whitespace, duplicate row)
        {
            "SB Number": "SB-DIRTY-7788",
            "SB Date": "2026-07-20",
            "Port Code": "",  # Empty -> must fallback to INNSA1
            "IEC": "0319482012",
            "Exporter Name": "ACME GLOBAL EXPORTS PVT LTD",
            "Buyer Name": "EURO IMPORTS GMBH",
            "Invoice No": "  INV-001  ",  # Extra whitespace
            "Invoice Date": "2026-07-18",
            "Currency": "USD",
            "FOB Amount": 15000.0
        },
        # Duplicate row of SB-DIRTY-7788 to test parser deduplication and resilience
        {
            "SB Number": "SB-DIRTY-7788",
            "SB Date": "2026-07-20",
            "Port Code": "NAN",  # "NAN" string
            "IEC": "0319482012",
            "Exporter Name": "ACME GLOBAL EXPORTS PVT LTD",
            "Buyer Name": "EURO IMPORTS GMBH",
            "Invoice No": "INV-001",
            "Invoice Date": "2026-07-18",
            "Currency": "USD",
            "FOB Amount": 15000.0
        }
    ]

    sb_df = pd.DataFrame(sb_rows)
    sb_csv_path = os.path.join(output_dir, "shipping_bills_stress.csv")
    sb_df.to_csv(sb_csv_path, index=False)
    sb_df.to_csv(os.path.join(backend_test_dir, "shipping_bills_stress.csv"), index=False)
    print(f"  Created {sb_csv_path} ({len(sb_rows)} rows)")

    # =========================================================================
    # 2. Bank Inward Remittance Statements
    # Cases A, B, E (Pooled $3,180 net), F (Whitespace match)
    # =========================================================================
    bank_rows = [
        # Match for Case A
        {
            "IRM Ref": "IRM/HDFC/2026/0991",
            "Settlement Date": "2026-08-25",
            "Remitter Name": "NORDIC TRADING OY",
            "Credit Amount FCY": 999500.0,
            "Exchange Rate": 1.0,
            "Credit Amount INR": 999500.0,
            "Bank Charges FCY": 0.0,
            "Purpose Code": "P0102",
            "Narrative Remarks": "INWARD WIRE FOR INV-EXP-BOUNDARY-10L FULL SETTLEMENT",
            "Invoice No": "INV-EXP-BOUNDARY-10L"
        },
        # Match for Case B
        {
            "IRM Ref": "IRM/ICICI/2026/1042",
            "Settlement Date": "2026-08-28",
            "Remitter Name": "PACIFIC RIM IMPORTERS LLC",
            "Credit Amount FCY": 1000500.0,
            "Exchange Rate": 1.0,
            "Credit Amount INR": 1000500.0,
            "Bank Charges FCY": 0.0,
            "Purpose Code": "P0102",
            "Narrative Remarks": "INWARD WIRE FOR INV-EXP-OVER-10L",
            "Invoice No": "INV-EXP-OVER-10L"
        },
        # Case E: Single Pooled Bank Credit for Amazon ($3,180 net after $820 / 20.5% deduction)
        {
            "IRM Ref": "IRM/HDFC/2026/AMZ-POOL",
            "Settlement Date": "2026-09-20",
            "Remitter Name": "AMAZON PAYMENTS INC",
            "Credit Amount FCY": 3180.0,
            "Exchange Rate": 83.25,
            "Credit Amount INR": 264735.0,
            "Bank Charges FCY": 0.0,
            "Purpose Code": "P0103",
            "Narrative Remarks": "AMAZON DISBURSEMENT SETTLEMENT AMZ-PAYOUT-POOL-2026 FTR/INW/99210",
            "Invoice No": ""  # Pooled payout has no single invoice in bank record
        },
        # Case F: Match for Dirty INV-001 (bank narrative has INV001 without hyphens/spaces)
        {
            "IRM Ref": "IRM/SBI/2026/0882",
            "Settlement Date": "2026-08-05",
            "Remitter Name": "EURO IMPORTS GMBH",
            "Credit Amount FCY": 14750.0,  # $250 bank charge (<6%)
            "Exchange Rate": 83.25,
            "Credit Amount INR": 1227937.5,
            "Bank Charges FCY": 250.0,
            "Purpose Code": "P0102",
            "Narrative Remarks": "FIRC CREDIT AGAINST INV001 EXPORT CHARGES USD 250 DEDUCTED",
            "Invoice No": "INV001"
        }
    ]

    bank_df = pd.DataFrame(bank_rows)
    bank_csv_path = os.path.join(output_dir, "bank_inward_stress.csv")
    bank_df.to_csv(bank_csv_path, index=False)
    bank_df.to_csv(os.path.join(backend_test_dir, "bank_inward_stress.csv"), index=False)
    print(f"  Created {bank_csv_path} ({len(bank_rows)} rows)")

    # =========================================================================
    # 3. Marketplace Settlement Data
    # Case E: Amazon Pooled Settlement AMZ-PAYOUT-POOL-2026 with 4 invoices
    # =========================================================================
    settle_rows = [
        {
            "Settlement ID": "AMZ-PAYOUT-POOL-2026",
            "Invoice No": "INV-AMZ-POOL-1",
            "Channel": "Amazon Global Selling (US)",
            "Settlement Date": "2026-09-18",
            "Gross Amount": 1000.0,
            "Fee Deductions": 205.0,
            "Net Disbursed": 795.0,
            "Bank Ref": "IRM/HDFC/2026/AMZ-POOL"
        },
        {
            "Settlement ID": "AMZ-PAYOUT-POOL-2026",
            "Invoice No": "INV-AMZ-POOL-2",
            "Channel": "Amazon Global Selling (US)",
            "Settlement Date": "2026-09-18",
            "Gross Amount": 1200.0,
            "Fee Deductions": 246.0,
            "Net Disbursed": 954.0,
            "Bank Ref": "IRM/HDFC/2026/AMZ-POOL"
        },
        {
            "Settlement ID": "AMZ-PAYOUT-POOL-2026",
            "Invoice No": "INV-AMZ-POOL-3",
            "Channel": "Amazon Global Selling (US)",
            "Settlement Date": "2026-09-18",
            "Gross Amount": 800.0,
            "Fee Deductions": 164.0,
            "Net Disbursed": 636.0,
            "Bank Ref": "IRM/HDFC/2026/AMZ-POOL"
        },
        {
            "Settlement ID": "AMZ-PAYOUT-POOL-2026",
            "Invoice No": "INV-AMZ-POOL-4",
            "Channel": "Amazon Global Selling (US)",
            "Settlement Date": "2026-09-18",
            "Gross Amount": 1000.0,
            "Fee Deductions": 205.0,
            "Net Disbursed": 795.0,
            "Bank Ref": "IRM/HDFC/2026/AMZ-POOL"
        }
    ]

    settle_df = pd.DataFrame(settle_rows)
    settle_csv_path = os.path.join(output_dir, "marketplace_stress.csv")
    settle_df.to_csv(settle_csv_path, index=False)
    settle_df.to_csv(os.path.join(backend_test_dir, "marketplace_stress.csv"), index=False)
    print(f"  Created {settle_csv_path} ({len(settle_rows)} rows)")

    # =========================================================================
    # 4. Import Bills of Entry (BoE)
    # Cases G, H, I
    # =========================================================================
    boe_rows = [
        # Case G1: Goods Import <= INR 10 Lakhs (CIF USD $10,000 = INR 8,32,500)
        # Reg 4(2) Quarterly Eligible
        {
            "BoE Number": "BOE-G1-SMALL-10L",
            "BoE Date": "2026-08-01",
            "Port Code": "INNSA1",
            "IEC": "0319482012",
            "Importer Name": "ACME IMPORTS INDIA PVT LTD",
            "Supplier Name": "SHANGHAI PRECISION TOOLS CO",
            "Invoice No": "INV-IMP-G1-001",
            "Invoice Date": "2026-07-25",
            "Currency": "USD",
            "CIF Value": 10000.0,
            "CIF INR": 832500.0,
            "Importer Type": "Company",
            "Import Type": "Goods"
        },
        # Case G2: Goods Import > INR 10 Lakhs (CIF USD $30,000 = INR 24,97,500)
        # Requires full IDPMS BoE Closure Dossier
        {
            "BoE Number": "BOE-G2-LARGE-10L",
            "BoE Date": "2026-08-05",
            "Port Code": "INNSA1",
            "IEC": "0319482012",
            "Importer Name": "ACME IMPORTS INDIA PVT LTD",
            "Supplier Name": "TOKYO OPTRONICS CORP",
            "Invoice No": "INV-IMP-G2-002",
            "Invoice Date": "2026-07-30",
            "Currency": "USD",
            "CIF Value": 30000.0,
            "CIF INR": 2497500.0,
            "Importer Type": "Company",
            "Import Type": "Goods"
        },
        # Case H1: Service Import Nov 2, 2026 Rule - Pvt Ltd Company <= INR 10L (INR 8,00,000)
        # EXEMPT from mandatory IDPMS tracking!
        {
            "BoE Number": "BOE-H1-SRV-8L-EXEMPT",
            "BoE Date": "2026-08-10",
            "Port Code": "INNSA1",
            "IEC": "0319482012",
            "Importer Name": "ACME TECH SOLUTIONS PVT LTD",
            "Supplier Name": "CLOUDSCALE SYSTEMS IRELAND",
            "Invoice No": "INV-SRV-8L-CLOUD",
            "Invoice Date": "2026-08-05",
            "Currency": "INR",
            "CIF Value": 800000.0,
            "CIF INR": 800000.0,
            "Importer Type": "Company",
            "Import Type": "Services"
        },
        # Case H2: Service Import Nov 2, 2026 Rule - Pvt Ltd Company > INR 10L (INR 12,50,000)
        # NOT EXEMPT! Must flag for IDPMS knock-off
        {
            "BoE Number": "BOE-H2-SRV-12L-TRACKED",
            "BoE Date": "2026-08-12",
            "Port Code": "INNSA1",
            "IEC": "0319482012",
            "Importer Name": "ACME TECH SOLUTIONS PVT LTD",
            "Supplier Name": "ENTERPRISE ERP SAAS USA",
            "Invoice No": "INV-SRV-12L-SAAS",
            "Invoice Date": "2026-08-08",
            "Currency": "INR",
            "CIF Value": 1250000.0,
            "CIF INR": 1250000.0,
            "Importer Type": "Company",
            "Import Type": "Services"
        },
        # Case I: Advance Remittance Mismatch (BoE filed 60 days after advance payment)
        # Advance payment was $20,000; BoE partial arrival is $14,000
        {
            "BoE Number": "BOE-I-ADV-PARTIAL",
            "BoE Date": "2026-08-01",  # 60 days after 2026-06-01
            "Port Code": "INNSA1",
            "IEC": "0319482012",
            "Importer Name": "ACME IMPORTS INDIA PVT LTD",
            "Supplier Name": "SEOUL SEMICONDUCTORS LTD",
            "Invoice No": "INV-ADV-2026-01",
            "Invoice Date": "2026-07-28",
            "Currency": "USD",
            "CIF Value": 14000.0,
            "CIF INR": 1165500.0,
            "Importer Type": "Company",
            "Import Type": "Goods"
        }
    ]

    boe_df = pd.DataFrame(boe_rows)
    boe_csv_path = os.path.join(output_dir, "import_boe_stress.csv")
    boe_df.to_csv(boe_csv_path, index=False)
    boe_df.to_csv(os.path.join(backend_test_dir, "import_boe_stress.csv"), index=False)
    print(f"  Created {boe_csv_path} ({len(boe_rows)} rows)")

    # =========================================================================
    # 5. Outward Remittances (ORM / Form A2)
    # Cases G1, G2, H2, I
    # =========================================================================
    orm_rows = [
        # Match for Case G1
        {
            "ORM Ref": "ORM/HDFC/2026/0501",
            "SWIFT Ref": "SWIFT-G1-001",
            "Remittance Date": "2026-08-15",
            "Beneficiary Name": "SHANGHAI PRECISION TOOLS CO",
            "Currency": "USD",
            "Paid Amount FCY": 10000.0,
            "Exchange Rate": 83.25,
            "Paid Amount INR": 832500.0,
            "Invoice No": "INV-IMP-G1-001",
            "Purpose Code": "S0102",
            "Narrative Remarks": "OUTWARD DIRECT REMITTANCE AGAINST BOE-G1-SMALL-10L"
        },
        # Match for Case G2
        {
            "ORM Ref": "ORM/HDFC/2026/0502",
            "SWIFT Ref": "SWIFT-G2-002",
            "Remittance Date": "2026-08-20",
            "Beneficiary Name": "TOKYO OPTRONICS CORP",
            "Currency": "USD",
            "Paid Amount FCY": 30000.0,
            "Exchange Rate": 83.25,
            "Paid Amount INR": 2497500.0,
            "Invoice No": "INV-IMP-G2-002",
            "Purpose Code": "S0102",
            "Narrative Remarks": "OUTWARD REMITTANCE FOR BOE-G2-LARGE-10L"
        },
        # Match for Case H2 (Tracked service import)
        {
            "ORM Ref": "ORM/ICICI/2026/0912",
            "SWIFT Ref": "SWIFT-H2-003",
            "Remittance Date": "2026-08-22",
            "Beneficiary Name": "ENTERPRISE ERP SAAS USA",
            "Currency": "INR",
            "Paid Amount FCY": 1250000.0,
            "Exchange Rate": 1.0,
            "Paid Amount INR": 1250000.0,
            "Invoice No": "INV-SRV-12L-SAAS",
            "Purpose Code": "S0802",
            "Narrative Remarks": "PAYMENT FOR SOFTWARE SERVICES SAAS SUBSCRIPTION"
        },
        # Case I: Advance Remittance paid 60 days PRIOR to BoE date
        {
            "ORM Ref": "ORM/ADV/2026/009",
            "SWIFT Ref": "SWIFT-ADV-992",
            "Remittance Date": "2026-06-01",  # Exactly 61 days before 2026-08-01
            "Beneficiary Name": "SEOUL SEMICONDUCTORS LTD",
            "Currency": "USD",
            "Paid Amount FCY": 20000.0,  # Full advance paid
            "Exchange Rate": 83.25,
            "Paid Amount INR": 1665000.0,
            "Invoice No": "INV-ADV-2026-01",
            "Purpose Code": "S0101",  # Advance import of goods
            "Narrative Remarks": "100% ADVANCE PAYMENT FOR CHIPS PURCHASE CONTRACT INV-ADV-2026-01"
        }
    ]

    orm_df = pd.DataFrame(orm_rows)
    orm_csv_path = os.path.join(output_dir, "bank_outward_stress.csv")
    orm_df.to_csv(orm_csv_path, index=False)
    orm_df.to_csv(os.path.join(backend_test_dir, "bank_outward_stress.csv"), index=False)
    print(f"  Created {orm_csv_path} ({len(orm_rows)} rows)")

    # =========================================================================
    # 6. DGFT e-BRC Dump (Case J)
    # 2 valid e-BRCs, 1 pending with bank, 1 FOB value mismatch ($15k vs $12k)
    # =========================================================================
    ebrc_rows = [
        # Valid e-BRC 1 (for Case A: SB-1000101)
        {
            "Shipping Bill No": "SB-1000101",
            "SB Date": "2026-08-15",
            "Port Code": "INNSA1",
            "Invoice No": "INV-EXP-BOUNDARY-10L",
            "eBRC Number": "BRC2026HDFC00129",
            "eBRC Date": "2026-09-02",
            "Bank Name": "HDFC BANK LTD",
            "IFSC Code": "HDFC0000060",
            "Realized Currency": "INR",
            "Realized Amount FCY": 999500.0,
            "Realized Amount INR": 999500.0,
            "Status": "Utilized"
        },
        # Valid e-BRC 2 (for Case E: CSB-AMZ-001)
        {
            "Shipping Bill No": "CSB-AMZ-001",
            "SB Date": "2026-09-10",
            "Port Code": "INDEL4",
            "Invoice No": "INV-AMZ-POOL-1",
            "eBRC Number": "BRC2026HDFC00130",
            "eBRC Date": "2026-09-25",
            "Bank Name": "HDFC BANK LTD",
            "IFSC Code": "HDFC0000060",
            "Realized Currency": "USD",
            "Realized Amount FCY": 1000.0,
            "Realized Amount INR": 83250.0,
            "Status": "Active"
        },
        # Case J - Mismatch: SB-DIRTY-7788 has ICEGATE FOB $15,000, but e-BRC only shows $12,000
        # Discrepancy = $3,000 (> 2% and > $100) -> Must flag "e-BRC Value Mismatch / Discrepancy"
        {
            "Shipping Bill No": "SB-DIRTY-7788",
            "SB Date": "2026-07-20",
            "Port Code": "INNSA1",
            "Invoice No": "INV-001",
            "eBRC Number": "BRC2026SBI00984",
            "eBRC Date": "2026-08-15",
            "Bank Name": "STATE BANK OF INDIA",
            "IFSC Code": "SBIN0000456",
            "Realized Currency": "USD",
            "Realized Amount FCY": 12000.0,  # $3,000 shortfall
            "Realized Amount INR": 999000.0,
            "Status": "Discrepancy"
        }
        # Note: Case B (SB-1000102) is closed in EDPMS but has NO entry in e-BRC dump
        # -> Must flag "e-BRC Pending Bank Upload"!
    ]

    ebrc_df = pd.DataFrame(ebrc_rows)
    ebrc_csv_path = os.path.join(output_dir, "dgft_ebrc_stress.csv")
    ebrc_df.to_csv(ebrc_csv_path, index=False)
    ebrc_df.to_csv(os.path.join(backend_test_dir, "dgft_ebrc_stress.csv"), index=False)
    print(f"  Created {ebrc_csv_path} ({len(ebrc_rows)} rows)")

    # Also generate a malformed/corrupted file for Phase 2 HTTP 400 validation
    bad_csv_path = os.path.join(output_dir, "malformed_corrupt.csv")
    with open(bad_csv_path, "w", encoding="utf-8") as f:
        f.write("RandomGarbageHeader1,Header2\nXYZ,123\nABC,456\n")
    print(f"  Created {bad_csv_path} for HTTP 400 error testing")

    print("\n>>> ALL TEST SUITE DATA GENERATED SUCCESSFULLY! <<<")

if __name__ == "__main__":
    generate_test_suite()
