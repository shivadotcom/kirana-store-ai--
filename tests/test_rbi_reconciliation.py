import os
import sys
import io
import pytest
import httpx
from fastapi.testclient import TestClient
from openpyxl import load_workbook
from docx import Document

# Ensure backend module can be imported
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "backend"))

from app.main import app
from app.models import ReconciliationItem, IDPMSReconciliationItem, EbrcAuditItem
from app.parsers.shipping_bill import parse_shipping_bills
from app.parsers.bank_statement import parse_bank_statements
from app.parsers.marketplace_invoice import parse_marketplace_settlements
from app.parsers.import_boe import parse_import_boes
from app.parsers.outward_remittance import parse_outward_remittances
from app.parsers.ebrc_parser import parse_ebrc_records
from app.reconciliation.engine import ReconciliationEngine
from app.reconciliation.idpms_engine import IDPMSReconciliationEngine
from app.reconciliation.ebrc_engine import EbrcAuditEngine

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "test_suite_data")
BASE_URL = "http://127.0.0.1:8000"


@pytest.fixture(scope="module")
def parsed_data():
    """Load and parse all stress test files once for testing."""
    with open(os.path.join(DATA_DIR, "shipping_bills_stress.csv"), "rb") as f:
        sbs = parse_shipping_bills(f.read(), "shipping_bills_stress.csv")
    with open(os.path.join(DATA_DIR, "bank_inward_stress.csv"), "rb") as f:
        bcs = parse_bank_statements(f.read(), "bank_inward_stress.csv")
    with open(os.path.join(DATA_DIR, "marketplace_stress.csv"), "rb") as f:
        mps = parse_marketplace_settlements(f.read(), "marketplace_stress.csv")
    with open(os.path.join(DATA_DIR, "import_boe_stress.csv"), "rb") as f:
        boes = parse_import_boes(f.read(), "import_boe_stress.csv")
    with open(os.path.join(DATA_DIR, "bank_outward_stress.csv"), "rb") as f:
        orms = parse_outward_remittances(f.read(), "bank_outward_stress.csv")
    with open(os.path.join(DATA_DIR, "dgft_ebrc_stress.csv"), "rb") as f:
        ebrcs = parse_ebrc_records(f.read(), "dgft_ebrc_stress.csv")

    return {
        "sbs": sbs,
        "bcs": bcs,
        "mps": mps,
        "boes": boes,
        "orms": orms,
        "ebrcs": ebrcs
    }


# ============================================================================
# PHASE 1 & 2: Cases A through F (EDPMS Engine)
# ============================================================================

def test_case_a_boundary_lte_10_lakh(parsed_data):
    """Case A (Boundary <= 10L): Invoice value = INR 9,99,500 must route to Reg 4(2) Quarterly Self-Declaration."""
    engine = ReconciliationEngine(
        shipping_bills=parsed_data["sbs"],
        bank_credits=parsed_data["bcs"],
        settlements=parsed_data["mps"]
    )
    result = engine.run()
    
    item = next((it for it in result.items if it.sb_number == "SB-1000101"), None)
    assert item is not None, "SB-1000101 not found in reconciliation results"
    assert item.fob_amount == 999500.0
    assert item.currency == "INR"
    assert item.inr_value == 999500.0
    assert item.fema_quarterly_eligible is True, "Boundary value <= 10L must be FEMA quarterly eligible"
    assert "Regulation 4(2)" in item.quarterly_self_declaration_note
    assert item.status == "Matched"
    assert item.edpms_status == "Self-Declaration Eligible (<= 10L)"


def test_case_b_boundary_gt_10_lakh(parsed_data):
    """Case B (Boundary > 10L): Invoice value = INR 10,00,500 must require full AD Bank EDPMS Closure Packet."""
    engine = ReconciliationEngine(
        shipping_bills=parsed_data["sbs"],
        bank_credits=parsed_data["bcs"],
        settlements=parsed_data["mps"]
    )
    result = engine.run()

    item = next((it for it in result.items if it.sb_number == "SB-1000102"), None)
    assert item is not None, "SB-1000102 not found in reconciliation results"
    assert item.fob_amount == 1000500.0
    assert item.currency == "INR"
    assert item.inr_value == 1000500.0
    assert item.fema_quarterly_eligible is False, "Boundary value > 10L must NOT be eligible for quarterly self-declaration"
    assert "Full AD Bank EDPMS Knock-Off Dossier required" in item.quarterly_self_declaration_note
    assert item.status == "Matched"
    assert item.edpms_status == "Ready for IRM Knock-Off"


def test_case_c_fx_deadline_overdue(parsed_data):
    """Case C (FX Deadline Test): USD invoice dated 9.5 months ago must flag 'Overdue'."""
    engine = ReconciliationEngine(
        shipping_bills=parsed_data["sbs"],
        bank_credits=parsed_data["bcs"],
        settlements=parsed_data["mps"]
    )
    result = engine.run()

    item = next((it for it in result.items if it.sb_number == "SB-1000103"), None)
    assert item is not None, "SB-1000103 not found"
    assert item.currency == "USD"
    assert item.days_outstanding > 270, f"Expected >270 days, got {item.days_outstanding}"
    assert item.deadline_status == "Overdue"
    assert "9-Month FEMA Statutory Limit Exceeded" in item.edpms_status
    assert item.status == "Action Required - Overdue"


def test_case_d_inr_settlement_12_month_rule(parsed_data):
    """Case D (INR Settlement Test): INR invoice dated 10.5 months ago must NOT flag Overdue (12-month limit under SRVA)."""
    engine = ReconciliationEngine(
        shipping_bills=parsed_data["sbs"],
        bank_credits=parsed_data["bcs"],
        settlements=parsed_data["mps"]
    )
    result = engine.run()

    item = next((it for it in result.items if it.sb_number == "SB-1000104"), None)
    assert item is not None, "SB-1000104 not found"
    assert item.currency == "INR"
    assert item.days_outstanding < 365, "Should not exceed 365 days"
    assert item.deadline_status != "Overdue", "INR invoice under 12 months must not be flagged Overdue"
    assert "12-Month Realization Limit" in item.deadline_rule


def test_case_e_amazon_pooled_payout(parsed_data):
    """Case E (Amazon Pooled Payout): 4 separate CSB-V bills totaling $4,000 matched against single Bank IRM of $3,180."""
    engine = ReconciliationEngine(
        shipping_bills=parsed_data["sbs"],
        bank_credits=parsed_data["bcs"],
        settlements=parsed_data["mps"]
    )
    result = engine.run()

    amz_sbs = [it for it in result.items if it.sb_number.startswith("CSB-AMZ-")]
    assert len(amz_sbs) == 4, f"Expected 4 Amazon CSB-V bills, got {len(amz_sbs)}"

    total_fob = sum(it.fob_amount for it in amz_sbs)
    total_credit = sum(it.matched_credit_fcy for it in amz_sbs)
    assert total_fob == 4000.0, f"Expected $4,000 total FOB, got {total_fob}"
    assert total_credit == 3180.0, f"Expected $3,180 net credit matched, got {total_credit}"

    for it in amz_sbs:
        assert it.status == "Partial / Fee Variance"
        assert it.matched_bank_ref == "IRM/HDFC/2026/AMZ-POOL"
        assert "Marketplace" in it.match_method
        assert it.marketplace_channel == "Amazon Global Selling (US)"
        assert it.allowable_deduction is True


def test_case_f_dirty_formatting_and_deduplication(parsed_data):
    """Case F (Dirty Formatting): Missing port code defaults to INNSA1, extra whitespace normalized, duplicates handled."""
    engine = ReconciliationEngine(
        shipping_bills=parsed_data["sbs"],
        bank_credits=parsed_data["bcs"],
        settlements=parsed_data["mps"]
    )
    result = engine.run()

    dirty_items = [it for it in result.items if it.sb_number == "SB-DIRTY-7788"]
    assert len(dirty_items) >= 1, "SB-DIRTY-7788 should be parsed"
    item = dirty_items[0]
    
    assert item.port_code == "INNSA1", f"Expected default 'INNSA1', got {item.port_code}"
    assert item.matched_bank_ref == "IRM/SBI/2026/0882"
    assert item.status == "Partial / Fee Variance"


# ============================================================================
# PHASE 1 & 2: Cases G, H, I (IDPMS Engine)
# ============================================================================

def test_case_g_idpms_goods_threshold(parsed_data):
    """Case G (Goods Import <= 10L vs > 10L): Proper Reg 4(2) classification."""
    engine = IDPMSReconciliationEngine(
        boes=parsed_data["boes"],
        orms=parsed_data["orms"]
    )
    result = engine.run()

    g1 = next((it for it in result.items if it.boe_number == "BOE-G1-SMALL-10L"), None)
    assert g1 is not None, "BOE-G1-SMALL-10L not found"
    assert g1.fema_quarterly_eligible is True
    assert g1.cif_inr <= 1000000.0
    assert g1.status == "Matched"

    g2 = next((it for it in result.items if it.boe_number == "BOE-G2-LARGE-10L"), None)
    assert g2 is not None, "BOE-G2-LARGE-10L not found"
    assert g2.fema_quarterly_eligible is False
    assert g2.cif_inr > 1000000.0
    assert g2.status == "Matched"


def test_case_h_service_import_nov2_amendment(parsed_data):
    """Case H (Service Import Nov 2, 2026 Rule): Pvt Ltd <= 10L exempt, Pvt Ltd > 10L tracked."""
    engine = IDPMSReconciliationEngine(
        boes=parsed_data["boes"],
        orms=parsed_data["orms"]
    )
    result = engine.run()

    h1 = next((it for it in result.items if it.boe_number == "BOE-H1-SRV-8L-EXEMPT"), None)
    assert h1 is not None, "BOE-H1-SRV-8L-EXEMPT not found"
    assert h1.is_service_exempt is True
    assert h1.status == "Exempt from IDPMS"
    assert "Nov 2, 2026 RBI Amendment" in h1.status_reason

    h2 = next((it for it in result.items if it.boe_number == "BOE-H2-SRV-12L-TRACKED"), None)
    assert h2 is not None, "BOE-H2-SRV-12L-TRACKED not found"
    assert h2.is_service_exempt is False
    assert h2.status == "Matched"
    assert h2.matched_orm_ref == "ORM/ICICI/2026/0912"


def test_case_i_advance_remittance_mismatch(parsed_data):
    """Case I (Advance Remittance): ORM paid 60 days prior with partial BoE arrival."""
    engine = IDPMSReconciliationEngine(
        boes=parsed_data["boes"],
        orms=parsed_data["orms"]
    )
    result = engine.run()

    item = next((it for it in result.items if it.boe_number == "BOE-I-ADV-PARTIAL"), None)
    assert item is not None, "BOE-I-ADV-PARTIAL not found"
    assert item.matched_orm_ref == "ORM/ADV/2026/009"
    assert "Advance Remittance" in item.match_method
    assert item.status == "Matched"
    assert item.idpms_status == "Partial BoE Knock-Off against Advance ORM"


# ============================================================================
# PHASE 1 & 2: Case J (DGFT e-BRC Audit Engine)
# ============================================================================

def test_case_j_ebrc_audit_and_discrepancy(parsed_data):
    """Case J (DGFT e-BRC Dump): 2 valid, 1 pending bank upload, 1 FOB value mismatch."""
    edpms_engine = ReconciliationEngine(
        shipping_bills=parsed_data["sbs"],
        bank_credits=parsed_data["bcs"],
        settlements=parsed_data["mps"]
    )
    edpms_res = edpms_engine.run()

    ebrc_engine = EbrcAuditEngine(
        edpms_items=edpms_res.items,
        ebrcs=parsed_data["ebrcs"]
    )
    result = ebrc_engine.run()

    it_valid1 = next((it for it in result.items if it.sb_number == "SB-1000101"), None)
    assert it_valid1 is not None
    assert it_valid1.ebrc_status == "e-BRC Generated"
    assert it_valid1.ebrc_number == "BRC2026HDFC00129"

    it_valid2 = next((it for it in result.items if it.sb_number == "CSB-AMZ-001"), None)
    assert it_valid2 is not None
    assert it_valid2.ebrc_status == "e-BRC Generated"
    assert it_valid2.ebrc_number == "BRC2026HDFC00130"

    it_pending = next((it for it in result.items if it.sb_number == "SB-1000102"), None)
    assert it_pending is not None
    assert it_pending.ebrc_status == "e-BRC Pending Bank Upload"
    assert "Incentives Blocked" in it_pending.incentive_impact

    it_mismatch = next((it for it in result.items if it.sb_number == "SB-DIRTY-7788"), None)
    assert it_mismatch is not None
    assert it_mismatch.ebrc_status == "e-BRC Value Mismatch / Discrepancy"
    assert "$3,000.00 Discrepancy" in it_mismatch.incentive_impact
    assert result.blocked_incentives_est_inr > 0.0


# ============================================================================
# API Validation & HTTP 400 Tests (Live Running Server)
# ============================================================================

def test_api_empty_file_returns_http_400():
    """Verify empty file uploads return HTTP 400."""
    with httpx.Client(base_url=BASE_URL) as client:
        res = client.post(
            "/api/upload/shipping-bills",
            files={"files": ("empty.csv", b"", "text/csv")}
        )
        assert res.status_code == 400
        assert "is empty" in res.json()["detail"]


def test_api_malformed_csv_returns_http_400():
    """Verify malformed CSV without recognizable columns returns HTTP 400."""
    with open(os.path.join(DATA_DIR, "malformed_corrupt.csv"), "rb") as f:
        bad_bytes = f.read()

    with httpx.Client(base_url=BASE_URL) as client:
        res = client.post(
            "/api/upload/shipping-bills",
            files={"files": ("malformed_corrupt.csv", bad_bytes, "text/csv")}
        )
        assert res.status_code == 400
        assert "No valid Shipping Bill records extracted" in res.json()["detail"]


def test_api_upload_flow_and_compliance_summary():
    """Verify end-to-end API upload and compliance summary aggregation."""
    with httpx.Client(base_url=BASE_URL) as client:
        # 1. Upload EDPMS files
    with open(os.path.join(DATA_DIR, "shipping_bills_stress.csv"), "rb") as f:
        res = client.post("/api/upload/shipping-bills", files={"files": ("sb.csv", f.read(), "text/csv")})
        assert res.status_code == 200
    with open(os.path.join(DATA_DIR, "bank_inward_stress.csv"), "rb") as f:
        res = client.post("/api/upload/bank-statements", files={"files": ("bank.csv", f.read(), "text/csv")})
        assert res.status_code == 200
    with open(os.path.join(DATA_DIR, "marketplace_stress.csv"), "rb") as f:
        res = client.post("/api/upload/settlements", files={"files": ("mp.csv", f.read(), "text/csv")})
        assert res.status_code == 200

    reconcile_res = client.post("/api/reconcile")
    assert reconcile_res.status_code == 200
    assert len(reconcile_res.json()["items"]) > 0

    # 2. Upload IDPMS files
    with open(os.path.join(DATA_DIR, "import_boe_stress.csv"), "rb") as f:
        res = client.post("/api/upload/import-boes", files={"files": ("boe.csv", f.read(), "text/csv")})
        assert res.status_code == 200
    with open(os.path.join(DATA_DIR, "bank_outward_stress.csv"), "rb") as f:
        res = client.post("/api/upload/outward-remittances", files={"files": ("orm.csv", f.read(), "text/csv")})
        assert res.status_code == 200

    idpms_res = client.post("/api/reconcile-idpms")
    assert idpms_res.status_code == 200

    # 3. Upload e-BRC file & audit
    with open(os.path.join(DATA_DIR, "dgft_ebrc_stress.csv"), "rb") as f:
        res = client.post("/api/upload/ebrc-dump", files={"files": ("ebrc.csv", f.read(), "text/csv")})
        assert res.status_code == 200

    ebrc_res = client.post("/api/audit-ebrc")
    assert ebrc_res.status_code == 200

    # 4. Check Compliance Summary
    comp_res = client.get("/api/compliance/summary")
    assert comp_res.status_code == 200
    comp = comp_res.json()
    assert comp["total_quarterly_eligible_entries"] >= 2
    assert comp["total_quarterly_eligible_inr"] > 0
    assert comp["ebrc_pending_count"] >= 1


# ============================================================================
# Document Generation & Integrity Programmatic Verification
# ============================================================================

def test_master_edpms_excel_generation_and_integrity():
    """Verify Master EDPMS Excel report is valid, has all 4 tabs, true numeric cells, live SUM formulas, and zero ### errors."""
    with httpx.Client(base_url=BASE_URL) as client:
        res = client.post("/api/export/excel", json={})
        assert res.status_code == 200
        assert "application/vnd.openxmlformats" in res.headers["content-type"]
        
        wb = load_workbook(io.BytesIO(res.content))
        # 1. Multi-Sheet Organization (All 4 logical tabs)
        expected_sheets = [
            "Executive Summary",
            "Reg 4(2) Waiver (<= ₹10L)",
            "AD Bank Closure (> ₹10L)",
            "Pending e-BRC Audit"
        ]
        for sheet_name in expected_sheets:
            assert sheet_name in wb.sheetnames, f"Expected sheet '{sheet_name}' in workbook, got {wb.sheetnames}"

        # 2. Inspect Tab 1: Executive Summary
        ws1 = wb["Executive Summary"]
        assert ws1.freeze_panes == "A6"
        assert ws1.page_setup.orientation == "landscape"
        for col_letter, dim in ws1.column_dimensions.items():
            assert dim.width >= 14, f"Column {col_letter} width ({dim.width}) less than minimum 14"

        # 3. Inspect Tab 2: Reg 4(2) Waiver (<= ₹10L)
        ws2 = wb["Reg 4(2) Waiver (<= ₹10L)"]
        assert ws2.freeze_panes == "A6"
        assert ws2.auto_filter.ref is not None
        assert ws2.max_row >= 7

        # Check data row cells are true numbers (not string currency)
        data_fob_cell = ws2.cell(row=6, column=8)
        assert isinstance(data_fob_cell.value, (int, float)), f"Expected numeric float for FOB, got {type(data_fob_cell.value)}"
        assert "$" in data_fob_cell.number_format

        data_inr_cell = ws2.cell(row=6, column=10)
        assert isinstance(data_inr_cell.value, (int, float)), f"Expected numeric float for INR, got {type(data_inr_cell.value)}"
        assert "4009" in data_inr_cell.number_format or "₹" in data_inr_cell.number_format

        # Check Total row has live =SUM(...) formula
        last_row2 = ws2.max_row
        sum_fob = ws2.cell(row=last_row2, column=8).value
        sum_inr = ws2.cell(row=last_row2, column=10).value
        assert str(sum_fob).startswith("=SUM("), f"Expected live SUM formula, got {sum_fob}"
        assert str(sum_inr).startswith("=SUM("), f"Expected live SUM formula, got {sum_inr}"

        # 4. Inspect Tab 3: AD Bank Closure (> ₹10L)
        ws3 = wb["AD Bank Closure (> ₹10L)"]
        assert ws3.freeze_panes == "A6"
        assert ws3.max_row >= 7
        last_row3 = ws3.max_row
        sum3_inr = ws3.cell(row=last_row3, column=9).value
        assert str(sum3_inr).startswith("=SUM("), f"Expected live SUM formula on Tab 3, got {sum3_inr}"

        # 5. Inspect Tab 4: Pending e-BRC Audit
        ws4 = wb["Pending e-BRC Audit"]
        assert ws4.freeze_panes == "A6"
        assert ws4.max_row >= 7
        last_row4 = ws4.max_row
        sum4_inr = ws4.cell(row=last_row4, column=8).value
        assert str(sum4_inr).startswith("=SUM("), f"Expected live SUM formula on Tab 4, got {sum4_inr}"


def test_bank_letter_docx_and_pdf_integrity():
    """Verify Bank Request Letter DOCX and PDF generation."""
    item_payload = {
        "id": "ITEM-001",
        "sb_number": "SB-1000102",
        "sb_date": "2026-08-15",
        "port_code": "INNSA1",
        "invoice_no": "INV-EXP-OVER-10L",
        "invoice_date": "2026-08-10",
        "buyer_name": "PACIFIC RIM IMPORTERS LLC",
        "fob_amount": 1000500.0,
        "currency": "INR",
        "inr_value": 1000500.0,
        "matched_bank_ref": "IRM/ICICI/2026/1042",
        "matched_credit_fcy": 1000500.0,
        "matched_credit_inr": 1000500.0,
        "exchange_rate": 1.0,
        "fee_variance_amount": 0.0,
        "fee_variance_pct": 0.0,
        "days_outstanding": 91,
        "deadline_limit_months": 12,
        "deadline_status": "Normal",
        "status": "Matched",
        "status_reason": "100% Export Proceeds Realized.",
        "edpms_status": "Ready for IRM Knock-Off",
        "allowable_deduction": True,
        "match_method": "Exact Invoice Match",
        "settlement_date": "2026-08-28",
        "fema_quarterly_eligible": False,
        "breakdown": {}
    }

    with httpx.Client(base_url=BASE_URL) as client:
        # DOCX test
        docx_res = client.post("/api/export/bank-letter/docx", json=item_payload)
        assert docx_res.status_code == 200
        doc = Document(io.BytesIO(docx_res.content))
        full_text = "\n".join(p.text for p in doc.paragraphs)
        assert "SB-1000102" in full_text
        assert "IRM/ICICI/2026/1042" in full_text
        assert "EDPMS" in full_text

        # PDF test
        pdf_res = client.post("/api/export/bank-letter/pdf", json=item_payload)
        assert pdf_res.status_code == 200
        assert pdf_res.content.startswith(b"%PDF-")
        assert len(pdf_res.content) > 1000


def test_quarterly_self_declaration_exports_integrity():
    """Verify Reg 4(2) Quarterly Self-Declaration (DOCX, PDF, XLSX)."""
    with httpx.Client(base_url=BASE_URL) as client:
        # DOCX
        docx_res = client.post("/api/export/quarterly-self-declaration/docx")
        assert docx_res.status_code == 200
        doc = Document(io.BytesIO(docx_res.content))
        doc_text = "\n".join(p.text for p in doc.paragraphs)
        assert "Regulation 4(2)" in doc_text
        assert "INR 10,00,000" in doc_text or "Ten Lakhs" in doc_text

        # PDF
        pdf_res = client.post("/api/export/quarterly-self-declaration/pdf")
        assert pdf_res.status_code == 200
        assert pdf_res.content.startswith(b"%PDF-")
        assert len(pdf_res.content) > 1000

        # Excel
        xlsx_res = client.post("/api/export/quarterly-self-declaration/excel")
        assert xlsx_res.status_code == 200
        wb = load_workbook(io.BytesIO(xlsx_res.content))
        assert "Exports Schedule (<= 10L)" in wb.sheetnames
        assert "Imports Schedule (<= 10L)" in wb.sheetnames
        ws = wb["Exports Schedule (<= 10L)"]
        assert ws.max_row >= 3


def test_idpms_dossier_and_missing_ebrc_excel_integrity():
    """Verify IDPMS BoE Closure Dossier and Missing e-BRC Escalation Sheet."""
    with httpx.Client(base_url=BASE_URL) as client:
        # IDPMS Dossier Excel
        idpms_res = client.post("/api/export/idpms/excel", json={})
        assert idpms_res.status_code == 200
        wb_idpms = load_workbook(io.BytesIO(idpms_res.content))
        assert "IDPMS Knock-Off Dossier" in wb_idpms.sheetnames
        ws_idpms = wb_idpms["IDPMS Knock-Off Dossier"]
        assert ws_idpms.max_row >= 4

        # Missing e-BRC Escalation Excel
        ebrc_res = client.post("/api/export/missing-ebrc/excel", json={})
        assert ebrc_res.status_code == 200
        wb_ebrc = load_workbook(io.BytesIO(ebrc_res.content))
        assert "Missing e-BRC Escalation" in wb_ebrc.sheetnames
        ws_ebrc = wb_ebrc["Missing e-BRC Escalation"]
        assert ws_ebrc.max_row >= 4


def test_ad_bank_outstanding_statement_parsing_and_column_mapping():
    """Verify that common Indian AD Bank open-bill dumps (HDFC, IndusInd, ICICI, SBI) auto-map all 7 columns."""
    from app.parsers.bank_outstanding_statement import parse_bank_outstanding_statement
    
    # 1. Test HDFC open bills dump
    with open("sample_data/hdfc_open_bills_dump.csv", "rb") as f:
        res_hdfc = parse_bank_outstanding_statement(f.read(), "hdfc_open_bills_dump.csv")
    assert res_hdfc["bank_name"] == "HDFC Bank Ltd"
    assert len(res_hdfc["shipping_bills"]) == 7
    mapped = res_hdfc["mapped_columns"]
    assert "sb_number" in mapped or "doc_number" in mapped
    assert "port_code" in mapped
    assert "currency" in mapped
    assert "pending_amount" in mapped
    assert "realization_due_date" in mapped

    # 2. Test IndusInd BoE open dump
    with open("sample_data/indusind_pending_bills_dump.csv", "rb") as f:
        res_ind = parse_bank_outstanding_statement(f.read(), "indusind_pending_bills_dump.csv")
    assert res_ind["bank_name"] == "IndusInd Bank"
    assert len(res_ind["import_boes"]) == 4

    # 3. Test Master Multi-statement
    with open("sample_data/ad_bank_outstanding_statement_sample.csv", "rb") as f:
        res_master = parse_bank_outstanding_statement(f.read(), "ad_bank_outstanding_statement_sample.csv")
    assert len(res_master["shipping_bills"]) == 7
    assert len(res_master["import_boes"]) == 3


def test_api_upload_bank_outstanding_statement():
    """Verify the FastAPI endpoint /api/upload/bank-outstanding-statement ingests bank dump."""
    from fastapi.testclient import TestClient
    from app.main import app
    client = TestClient(app)

    with open("sample_data/hdfc_open_bills_dump.csv", "rb") as f:
        response = client.post(
            "/api/upload/bank-outstanding-statement",
            files={"files": ("hdfc_open_bills_dump.csv", f, "text/csv")}
        )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["edpms_count"] == 7
    assert data["bank_name"] == "HDFC Bank Ltd"
    assert "SB No" in data["mapped_columns"].values()

    # Verify load sample endpoint
    res_sample = client.post("/api/load-bank-statement-sample")
    assert res_sample.status_code == 200
    assert res_sample.json()["success"] is True


def test_master_dashboard_overview_endpoint():
    """Verify Master Dashboard / Command Center overview endpoint."""
    with httpx.Client(base_url=BASE_URL) as client:
        res = client.get("/api/dashboard/overview")
        assert res.status_code == 200
        data = res.json()
        assert "executive_kpis" in data
        assert "accuracy_strip" in data
        assert "priority_queue" in data
        kpis = data["executive_kpis"]
        assert "overdue_count" in kpis
        assert "approaching_count" in kpis
        assert "quarterly_eligible_count" in kpis
        assert "ebrc_pending_count" in kpis
        acc = data["accuracy_strip"]
        assert acc["total_entries"] > 0
        assert acc["auto_match_accuracy_pct"] >= 0
        queue = data["priority_queue"]
        assert len(queue) > 0
        # Priority sort order check: P1 items must precede P2, which precede P3
        levels = [it["priority_level"] for it in queue]
        p1_indices = [i for i, l in enumerate(levels) if l == "P1"]
        p2_indices = [i for i, l in enumerate(levels) if l == "P2"]
        p3_indices = [i for i, l in enumerate(levels) if l == "P3"]
        if p1_indices and p2_indices:
            assert max(p1_indices) < min(p2_indices)
        if p2_indices and p3_indices:
            assert max(p2_indices) < min(p3_indices)


