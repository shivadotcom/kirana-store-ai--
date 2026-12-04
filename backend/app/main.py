import os
import io
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, JSONResponse
from typing import List, Optional

from app.models import (
    ShippingBillRecord,
    BankCreditRecord,
    MarketplaceSettlementRecord,
    ReconciliationItem,
    ReconciliationSummary,
    ReconcileResponse,
    # IDPMS
    ImportBillOfEntryRecord,
    OutwardRemittanceRecord,
    IDPMSReconciliationItem,
    IDPMSSummary,
    IDPMSReconcileResponse,
    # e-BRC
    EbrcRecord,
    EbrcAuditItem,
    EbrcAuditResponse,
    # Master 2026 Compliance
    RBI2026ComplianceSummary,
    # Master Dashboard
    PriorityQueueItem,
    ExecutiveKpiStrip,
    ReconciliationAccuracyStrip,
    MasterDashboardResponse
)

from app.parsers.shipping_bill import parse_shipping_bills
from app.parsers.bank_statement import parse_bank_statements
from app.parsers.marketplace_invoice import parse_marketplace_settlements
from app.parsers.import_boe import parse_import_boes
from app.parsers.outward_remittance import parse_outward_remittances
from app.parsers.ebrc_parser import parse_ebrc_records
from app.parsers.bank_outstanding_statement import parse_bank_outstanding_statement

from app.reconciliation.engine import ReconciliationEngine
from app.reconciliation.idpms_engine import IDPMSReconciliationEngine
from app.reconciliation.ebrc_engine import EbrcAuditEngine

from app.reports.excel_generator import generate_reconciliation_excel
from app.reports.bank_letter import generate_bank_letter_docx, generate_bank_letter_pdf
from app.reports.compliance_exports import (
    generate_quarterly_self_declaration_docx,
    generate_quarterly_self_declaration_pdf,
    generate_quarterly_self_declaration_excel,
    generate_idpms_closure_excel,
    generate_missing_ebrc_escalation_excel
)

app = FastAPI(
    title="Export & Import Trade Reconciliation Platform (RBI FEMA 2026)",
    description="Enterprise EDPMS, IDPMS, and e-BRC Reconciliation System compliant with Oct 1, Sept 22, and Nov 2, 2026 RBI Regulations.",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Session Memory
session_state = {
    "shipping_bills": [],
    "bank_credits": [],
    "settlements": [],
    "last_edpms_result": None,
    "import_boes": [],
    "outward_remittances": [],
    "last_idpms_result": None,
    "ebrc_records": [],
    "last_ebrc_result": None
}

def get_sample_dir():
    possible_paths = [
        os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "sample_data"),
        os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "sample_data"),
        os.path.join(os.getcwd(), "sample_data"),
        os.path.join(os.path.dirname(os.getcwd()), "sample_data"),
        r"C:\Users\YOGENDRA KUMAR\Downloads\export-reconcile-mvp\sample_data"
    ]
    for p in possible_paths:
        if os.path.exists(p) and os.path.exists(os.path.join(p, "shipping_bills_sample.csv")):
            return p
    return os.path.join(os.getcwd(), "sample_data")

@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "app": "Export-Reconcile-MVP",
        "version": "2.0.0",
        "regulations": "RBI FEMA 2026 (Oct 1, Sept 22, Nov 2, 2026)"
    }

# ============================================================================
# EDPMS Endpoints with HTTP 400 File Validation
# ============================================================================

@app.post("/api/upload/bank-outstanding-statement")
async def upload_bank_outstanding_statement(files: List[UploadFile] = File(...)):
    """
    Ingest AD Bank Outstanding EDPMS/IDPMS monthly statement (Excel/CSV) from HDFC, IndusInd, ICICI, SBI.
    Auto-maps common bank columns (SB/BoE No, Date, AD Code, Port Code, Pending Amount, Currency, Due Date)
    directly into our reconciliation engine.
    """
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")
    
    total_parsed_sbs: List[ShippingBillRecord] = []
    total_parsed_boes: List[ImportBillOfEntryRecord] = []
    detected_banks: List[str] = []
    all_mapped_columns = {}
    
    for file in files:
        contents = await file.read()
        if not contents or len(contents) == 0:
            raise HTTPException(status_code=400, detail=f"File '{file.filename}' is empty.")
        try:
            result = parse_bank_outstanding_statement(contents, file.filename)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse AD Bank statement '{file.filename}': {str(e)}")
            
        sbs = result.get("shipping_bills", [])
        boes = result.get("import_boes", [])
        bank_name = result.get("bank_name", "AD Bank")
        mapped_cols = result.get("mapped_columns", {})
        
        if not sbs and not boes:
            raise HTTPException(
                status_code=400,
                detail=f"No valid open EDPMS Shipping Bills or IDPMS Bills of Entry could be extracted from '{file.filename}'. Ensure columns match bank format (SB No / BoE No, Due Date, Pending Amount, etc.)."
            )
            
        total_parsed_sbs.extend(sbs)
        total_parsed_boes.extend(boes)
        detected_banks.append(bank_name)
        all_mapped_columns.update(mapped_cols)
        
    # Append/populate session_state so user doesn't need to manually download individual bills from ICEGATE!
    if total_parsed_sbs:
        session_state["shipping_bills"] = total_parsed_sbs
    if total_parsed_boes:
        session_state["import_boes"] = total_parsed_boes
        
    bank_display = ", ".join(list(dict.fromkeys(detected_banks)))
    
    return {
        "success": True,
        "message": f"Successfully mapped and ingested {len(total_parsed_sbs)} EDPMS Shipping Bills and {len(total_parsed_boes)} IDPMS Bills of Entry from {bank_display}.",
        "bank_name": bank_display,
        "edpms_count": len(total_parsed_sbs),
        "idpms_count": len(total_parsed_boes),
        "total_shipping_bills": len(session_state["shipping_bills"]),
        "total_import_boes": len(session_state["import_boes"]),
        "mapped_columns": all_mapped_columns,
        "sample_records": [s.model_dump() for s in total_parsed_sbs[:5]]
    }

@app.post("/api/load-bank-statement-sample")
def load_bank_statement_sample():
    """Load mock monthly AD Bank Outstanding Statement (HDFC Bank open bills dump)."""
    sample_dir = get_sample_dir()
    candidate_files = [
        "ad_bank_outstanding_statement_sample.csv",
        "hdfc_open_bills_dump.csv"
    ]
    file_path = None
    for cf in candidate_files:
        p = os.path.join(sample_dir, cf)
        if os.path.exists(p):
            file_path = p
            break
            
    if not file_path:
        raise HTTPException(status_code=404, detail="Sample AD Bank statement file not found on server.")
        
    with open(file_path, "rb") as f:
        contents = f.read()
        
    res = parse_bank_outstanding_statement(contents, os.path.basename(file_path))
    sbs = res.get("shipping_bills", [])
    boes = res.get("import_boes", [])
    
    if sbs:
        session_state["shipping_bills"] = sbs
    if boes:
        session_state["import_boes"] = boes
        
    # Also ensure bank inward remittances are loaded if empty so auto-reconciliation can run immediately
    if not session_state.get("bank_credits"):
        irm_path = os.path.join(sample_dir, "bank_inward_remittances_sample.csv")
        if os.path.exists(irm_path):
            with open(irm_path, "rb") as f:
                session_state["bank_credits"] = parse_bank_statements(f.read(), "bank_inward_remittances_sample.csv")
                
    if not session_state.get("settlements"):
        mp_path = os.path.join(sample_dir, "marketplace_settlement_sample.csv")
        if os.path.exists(mp_path):
            with open(mp_path, "rb") as f:
                session_state["settlements"] = parse_marketplace_settlements(f.read(), "marketplace_settlement_sample.csv")

    return {
        "success": True,
        "message": f"Loaded {len(sbs)} open EDPMS bills and {len(boes)} open IDPMS bills from {res.get('bank_name', 'HDFC Bank')}.",
        "bank_name": res.get("bank_name", "HDFC Bank Ltd"),
        "edpms_count": len(sbs),
        "idpms_count": len(boes),
        "mapped_columns": res.get("mapped_columns", {}),
        "total_shipping_bills": len(session_state["shipping_bills"]),
        "total_import_boes": len(session_state["import_boes"])
    }

@app.post("/api/upload/shipping-bills")
async def upload_shipping_bills(files: List[UploadFile] = File(...)):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")
    parsed_all: List[ShippingBillRecord] = []
    for file in files:
        contents = await file.read()
        if not contents or len(contents) == 0:
            raise HTTPException(status_code=400, detail=f"File '{file.filename}' is empty.")
        try:
            records = parse_shipping_bills(contents, file.filename)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse '{file.filename}': {str(e)}")
        if not records:
            raise HTTPException(status_code=400, detail=f"No valid Shipping Bill records extracted from '{file.filename}'.")
        parsed_all.extend(records)
    session_state["shipping_bills"] = parsed_all
    return {"success": True, "count": len(parsed_all), "data": [r.model_dump() for r in parsed_all]}

@app.post("/api/upload/bank-statements")
async def upload_bank_statements(files: List[UploadFile] = File(...)):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")
    parsed_all: List[BankCreditRecord] = []
    for file in files:
        contents = await file.read()
        if not contents or len(contents) == 0:
            raise HTTPException(status_code=400, detail=f"File '{file.filename}' is empty.")
        try:
            records = parse_bank_statements(contents, file.filename)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse '{file.filename}': {str(e)}")
        if not records:
            raise HTTPException(status_code=400, detail=f"No valid Bank Inward Remittance records extracted from '{file.filename}'.")
        parsed_all.extend(records)
    session_state["bank_credits"] = parsed_all
    return {"success": True, "count": len(parsed_all), "data": [r.model_dump() for r in parsed_all]}

@app.post("/api/upload/settlements")
async def upload_settlements(files: List[UploadFile] = File(...)):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")
    parsed_all: List[MarketplaceSettlementRecord] = []
    for file in files:
        contents = await file.read()
        if not contents or len(contents) == 0:
            raise HTTPException(status_code=400, detail=f"File '{file.filename}' is empty.")
        try:
            records = parse_marketplace_settlements(contents, file.filename)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse '{file.filename}': {str(e)}")
        if not records:
            raise HTTPException(status_code=400, detail=f"No valid Marketplace Settlement records extracted from '{file.filename}'.")
        parsed_all.extend(records)
    session_state["settlements"] = parsed_all
    return {"success": True, "count": len(parsed_all), "data": [r.model_dump() for r in parsed_all]}

@app.post("/api/reconcile", response_model=ReconcileResponse)
def run_reconciliation(
    shipping_bills: Optional[List[ShippingBillRecord]] = None,
    bank_credits: Optional[List[BankCreditRecord]] = None,
    settlements: Optional[List[MarketplaceSettlementRecord]] = None
):
    sbs = shipping_bills if shipping_bills is not None else session_state["shipping_bills"]
    bcs = bank_credits if bank_credits is not None else session_state["bank_credits"]
    mps = settlements if settlements is not None else session_state["settlements"]

    engine = ReconciliationEngine(shipping_bills=sbs, bank_credits=bcs, settlements=mps)
    result = engine.run()
    session_state["last_edpms_result"] = result
    return result

@app.post("/api/load-sample-data", response_model=ReconcileResponse)
def load_sample_data():
    sample_dir = get_sample_dir()
    sb_file = os.path.join(sample_dir, "shipping_bills_sample.csv")
    bank_file = os.path.join(sample_dir, "bank_inward_remittances_sample.csv")
    settle_file = os.path.join(sample_dir, "marketplace_settlement_sample.csv")

    sbs, bcs, mps = [], [], []
    if os.path.exists(sb_file):
        with open(sb_file, "rb") as f:
            sbs = parse_shipping_bills(f.read(), "shipping_bills_sample.csv")
    if os.path.exists(bank_file):
        with open(bank_file, "rb") as f:
            bcs = parse_bank_statements(f.read(), "bank_inward_remittances_sample.csv")
    if os.path.exists(settle_file):
        with open(settle_file, "rb") as f:
            mps = parse_marketplace_settlements(f.read(), "marketplace_settlement_sample.csv")

    session_state["shipping_bills"] = sbs
    session_state["bank_credits"] = bcs
    session_state["settlements"] = mps

    engine = ReconciliationEngine(shipping_bills=sbs, bank_credits=bcs, settlements=mps)
    result = engine.run()
    session_state["last_edpms_result"] = result
    return result

@app.post("/api/export/excel")
def export_excel(payload: dict):
    try:
        items = [ReconciliationItem(**it) for it in payload.get("items", [])]
        summary = ReconciliationSummary(**payload.get("summary", {}))
    except Exception:
        if session_state.get("last_edpms_result"):
            items = session_state["last_edpms_result"].items
            summary = session_state["last_edpms_result"].summary
        else:
            raise HTTPException(status_code=400, detail="No reconciliation data available")

    idpms_items = session_state["last_idpms_result"].items if session_state.get("last_idpms_result") else []
    ebrc_items = session_state["last_ebrc_result"].items if session_state.get("last_ebrc_result") else []
    excel_bytes = generate_reconciliation_excel(items, summary, idpms_items=idpms_items, ebrc_items=ebrc_items)
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=Export_Reconciliation_Report.xlsx"}
    )

@app.post("/api/export/bank-letter/docx")
def export_bank_letter_docx(item_data: dict):
    try:
        item = ReconciliationItem(**item_data)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid item data: {str(e)}")
    docx_bytes = generate_bank_letter_docx(item)
    return Response(
        content=docx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f"attachment; filename=Bank_Letter_SB_{item.sb_number}.docx"}
    )

@app.post("/api/export/bank-letter/pdf")
def export_bank_letter_pdf(item_data: dict):
    try:
        item = ReconciliationItem(**item_data)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid item data: {str(e)}")
    pdf_bytes = generate_bank_letter_pdf(item)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=Bank_Letter_SB_{item.sb_number}.pdf"}
    )

# ============================================================================
# IDPMS (Imports) Endpoints with HTTP 400 File Validation
# ============================================================================

@app.post("/api/upload/import-boes")
async def upload_import_boes(files: List[UploadFile] = File(...)):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")
    parsed_all: List[ImportBillOfEntryRecord] = []
    for file in files:
        contents = await file.read()
        if not contents or len(contents) == 0:
            raise HTTPException(status_code=400, detail=f"File '{file.filename}' is empty.")
        try:
            records = parse_import_boes(contents, file.filename)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse '{file.filename}': {str(e)}")
        if not records:
            raise HTTPException(status_code=400, detail=f"No valid Import BoE records extracted from '{file.filename}'.")
        parsed_all.extend(records)
    session_state["import_boes"] = parsed_all
    return {"success": True, "count": len(parsed_all), "data": [r.model_dump() for r in parsed_all]}

@app.post("/api/upload/outward-remittances")
async def upload_outward_remittances(files: List[UploadFile] = File(...)):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")
    parsed_all: List[OutwardRemittanceRecord] = []
    for file in files:
        contents = await file.read()
        if not contents or len(contents) == 0:
            raise HTTPException(status_code=400, detail=f"File '{file.filename}' is empty.")
        try:
            records = parse_outward_remittances(contents, file.filename)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse '{file.filename}': {str(e)}")
        if not records:
            raise HTTPException(status_code=400, detail=f"No valid Outward Remittance records extracted from '{file.filename}'.")
        parsed_all.extend(records)
    session_state["outward_remittances"] = parsed_all
    return {"success": True, "count": len(parsed_all), "data": [r.model_dump() for r in parsed_all]}

@app.post("/api/reconcile-idpms", response_model=IDPMSReconcileResponse)
def run_idpms_reconciliation(
    boes: Optional[List[ImportBillOfEntryRecord]] = None,
    orms: Optional[List[OutwardRemittanceRecord]] = None
):
    boe_list = boes if boes is not None else session_state["import_boes"]
    orm_list = orms if orms is not None else session_state["outward_remittances"]

    engine = IDPMSReconciliationEngine(boes=boe_list, orms=orm_list)
    result = engine.run()
    session_state["last_idpms_result"] = result
    return result

@app.post("/api/load-idpms-sample-data", response_model=IDPMSReconcileResponse)
def load_idpms_sample_data():
    sample_dir = get_sample_dir()
    boe_file = os.path.join(sample_dir, "import_bills_of_entry_sample.csv")
    orm_file = os.path.join(sample_dir, "bank_outward_remittances_sample.csv")

    boes, orms = [], []
    if os.path.exists(boe_file):
        with open(boe_file, "rb") as f:
            boes = parse_import_boes(f.read(), "import_bills_of_entry_sample.csv")
    if os.path.exists(orm_file):
        with open(orm_file, "rb") as f:
            orms = parse_outward_remittances(f.read(), "bank_outward_remittances_sample.csv")

    session_state["import_boes"] = boes
    session_state["outward_remittances"] = orms

    engine = IDPMSReconciliationEngine(boes=boes, orms=orms)
    result = engine.run()
    session_state["last_idpms_result"] = result
    return result

@app.post("/api/export/idpms/excel")
def export_idpms_excel(payload: dict):
    try:
        items = [IDPMSReconciliationItem(**it) for it in payload.get("items", [])]
    except Exception:
        if session_state.get("last_idpms_result"):
            items = session_state["last_idpms_result"].items
        else:
            raise HTTPException(status_code=400, detail="No IDPMS data available")

    excel_bytes = generate_idpms_closure_excel(items)
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=IDPMS_BoE_Closure_Dossier.xlsx"}
    )

# ============================================================================
# e-BRC Endpoints with HTTP 400 File Validation
# ============================================================================

@app.post("/api/upload/ebrc-dump")
async def upload_ebrc_dump(files: List[UploadFile] = File(...)):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")
    parsed_all: List[EbrcRecord] = []
    for file in files:
        contents = await file.read()
        if not contents or len(contents) == 0:
            raise HTTPException(status_code=400, detail=f"File '{file.filename}' is empty.")
        try:
            records = parse_ebrc_records(contents, file.filename)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse '{file.filename}': {str(e)}")
        if not records:
            raise HTTPException(status_code=400, detail=f"No valid e-BRC records extracted from '{file.filename}'.")
        parsed_all.extend(records)
    session_state["ebrc_records"] = parsed_all
    return {"success": True, "count": len(parsed_all), "data": [r.model_dump() for r in parsed_all]}

@app.post("/api/audit-ebrc", response_model=EbrcAuditResponse)
def audit_ebrc(
    edpms_items: Optional[List[ReconciliationItem]] = None,
    ebrcs: Optional[List[EbrcRecord]] = None
):
    items = edpms_items if edpms_items is not None else (session_state["last_edpms_result"].items if session_state.get("last_edpms_result") else [])
    records = ebrcs if ebrcs is not None else session_state["ebrc_records"]

    engine = EbrcAuditEngine(edpms_items=items, ebrcs=records)
    result = engine.run()
    session_state["last_ebrc_result"] = result
    return result

@app.post("/api/load-ebrc-sample-data", response_model=EbrcAuditResponse)
def load_ebrc_sample_data():
    sample_dir = get_sample_dir()
    ebrc_file = os.path.join(sample_dir, "dgft_ebrc_status_sample.csv")

    if not session_state.get("last_edpms_result"):
        load_sample_data()

    ebrcs = []
    if os.path.exists(ebrc_file):
        with open(ebrc_file, "rb") as f:
            ebrcs = parse_ebrc_records(f.read(), "dgft_ebrc_status_sample.csv")
    session_state["ebrc_records"] = ebrcs

    engine = EbrcAuditEngine(
        edpms_items=session_state["last_edpms_result"].items,
        ebrcs=ebrcs
    )
    result = engine.run()
    session_state["last_ebrc_result"] = result
    return result

@app.post("/api/export/missing-ebrc/excel")
def export_missing_ebrc_excel(payload: dict):
    try:
        items = [EbrcAuditItem(**it) for it in payload.get("items", [])]
    except Exception:
        if session_state.get("last_ebrc_result"):
            items = session_state["last_ebrc_result"].items
        else:
            raise HTTPException(status_code=400, detail="No e-BRC audit data available")

    pending_items = [it for it in items if it.ebrc_status in ["e-BRC Pending Bank Upload", "e-BRC Value Mismatch / Discrepancy"]]
    excel_bytes = generate_missing_ebrc_escalation_excel(pending_items if pending_items else items)
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=Missing_eBRC_Bank_Escalation.xlsx"}
    )

# ============================================================================
# Master RBI 2026 Compliance Summary & Exports
# ============================================================================

@app.get("/api/compliance/summary", response_model=RBI2026ComplianceSummary)
def get_compliance_summary():
    edpms_items = session_state["last_edpms_result"].items if session_state.get("last_edpms_result") else []
    idpms_items = session_state["last_idpms_result"].items if session_state.get("last_idpms_result") else []
    ebrc_items = session_state["last_ebrc_result"].items if session_state.get("last_ebrc_result") else []

    exp_quarterly = [it for it in edpms_items if it.fema_quarterly_eligible]
    imp_quarterly = [it for it in idpms_items if it.fema_quarterly_eligible and not it.is_service_exempt]

    tot_quarterly_inr = sum(it.inr_value for it in exp_quarterly) + sum(it.cif_inr for it in imp_quarterly)

    approaching_count = sum(1 for it in edpms_items if it.deadline_status == "Approaching Deadline")
    overdue_count = sum(1 for it in edpms_items if it.deadline_status == "Overdue")

    ebrc_pending = sum(1 for it in ebrc_items if it.ebrc_status in ["e-BRC Pending Bank Upload", "e-BRC Value Mismatch / Discrepancy"] and it.matched_credit_fcy)
    blocked_incentives = session_state["last_ebrc_result"].blocked_incentives_est_inr if session_state.get("last_ebrc_result") else 0.0

    return RBI2026ComplianceSummary(
        total_quarterly_eligible_entries=len(exp_quarterly) + len(imp_quarterly),
        total_quarterly_eligible_inr=round(tot_quarterly_inr, 2),
        export_quarterly_eligible_count=len(exp_quarterly),
        import_quarterly_eligible_count=len(imp_quarterly),
        approaching_deadline_count=approaching_count,
        overdue_bills_count=overdue_count,
        ebrc_pending_count=ebrc_pending,
        ebrc_blocked_incentives_est_inr=blocked_incentives
    )

@app.post("/api/export/quarterly-self-declaration/docx")
def export_quarterly_docx():
    edpms_items = session_state["last_edpms_result"].items if session_state.get("last_edpms_result") else []
    idpms_items = session_state["last_idpms_result"].items if session_state.get("last_idpms_result") else []
    exp_quarterly = [it for it in edpms_items if it.fema_quarterly_eligible]
    imp_quarterly = [it for it in idpms_items if it.fema_quarterly_eligible and not it.is_service_exempt]

    b = generate_quarterly_self_declaration_docx(exp_quarterly, imp_quarterly)
    return Response(
        content=b,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": "attachment; filename=RBI_Reg4_2_Quarterly_Self_Declaration.docx"}
    )

@app.post("/api/export/quarterly-self-declaration/pdf")
def export_quarterly_pdf():
    edpms_items = session_state["last_edpms_result"].items if session_state.get("last_edpms_result") else []
    idpms_items = session_state["last_idpms_result"].items if session_state.get("last_idpms_result") else []
    exp_quarterly = [it for it in edpms_items if it.fema_quarterly_eligible]
    imp_quarterly = [it for it in idpms_items if it.fema_quarterly_eligible and not it.is_service_exempt]

    b = generate_quarterly_self_declaration_pdf(exp_quarterly, imp_quarterly)
    return Response(
        content=b,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=RBI_Reg4_2_Quarterly_Self_Declaration.pdf"}
    )

@app.post("/api/export/quarterly-self-declaration/excel")
def export_quarterly_excel():
    edpms_items = session_state["last_edpms_result"].items if session_state.get("last_edpms_result") else []
    idpms_items = session_state["last_idpms_result"].items if session_state.get("last_idpms_result") else []
    exp_quarterly = [it for it in edpms_items if it.fema_quarterly_eligible]
    imp_quarterly = [it for it in idpms_items if it.fema_quarterly_eligible and not it.is_service_exempt]

    b = generate_quarterly_self_declaration_excel(exp_quarterly, imp_quarterly)
    return Response(
        content=b,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=RBI_Reg4_2_Quarterly_Schedule.xlsx"}
    )


# ============================================================================
# Master Dashboard / Command Center Endpoints
# ============================================================================

@app.get("/api/dashboard/overview", response_model=MasterDashboardResponse)
def get_dashboard_overview():
    """
    Returns unified executive risk KPIs, cash-flow strip, priority action queue,
    and cross-module reconciliation accuracy across EDPMS, IDPMS, and e-BRC.
    """
    # Ensure sample datasets exist if fresh startup
    if not session_state.get("last_edpms_result"):
        load_sample_data()
    if not session_state.get("last_idpms_result"):
        load_idpms_sample_data()
    if not session_state.get("last_ebrc_result"):
        load_ebrc_sample_data()

    edpms_items = session_state["last_edpms_result"].items if session_state.get("last_edpms_result") else []
    idpms_items = session_state["last_idpms_result"].items if session_state.get("last_idpms_result") else []
    ebrc_items = session_state["last_ebrc_result"].items if session_state.get("last_ebrc_result") else []

    # 1. Executive Risk & Cash-Flow Strip
    overdue_edpms = [it for it in edpms_items if it.deadline_status == "Overdue" or it.status == "Action Required - Overdue"]
    overdue_idpms = [it for it in idpms_items if it.status == "Action Required - Overdue"]
    tot_overdue_count = len(overdue_edpms) + len(overdue_idpms)
    tot_overdue_inr = sum(it.inr_value for it in overdue_edpms) + sum(it.cif_inr for it in overdue_idpms)

    approaching_edpms = [it for it in edpms_items if it.deadline_status == "Approaching Deadline"]
    approaching_idpms = [it for it in idpms_items if it.days_outstanding > 150 and it.status != "Matched" and not it.is_service_exempt]
    tot_approaching_count = len(approaching_edpms) + len(approaching_idpms)
    tot_approaching_inr = sum(it.inr_value for it in approaching_edpms) + sum(it.cif_inr for it in approaching_idpms)

    exp_quarterly = [it for it in edpms_items if it.fema_quarterly_eligible]
    imp_quarterly = [it for it in idpms_items if it.fema_quarterly_eligible and not it.is_service_exempt]
    tot_quarterly_count = len(exp_quarterly) + len(imp_quarterly)
    tot_quarterly_inr = sum(it.inr_value for it in exp_quarterly) + sum(it.cif_inr for it in imp_quarterly)

    ebrc_pending = [it for it in ebrc_items if it.ebrc_status in ["e-BRC Pending Bank Upload", "e-BRC Value Mismatch / Discrepancy"] and it.matched_credit_fcy]
    blocked_incentives = session_state["last_ebrc_result"].blocked_incentives_est_inr if session_state.get("last_ebrc_result") else 0.0

    kpis = ExecutiveKpiStrip(
        overdue_count=tot_overdue_count,
        overdue_inr=round(tot_overdue_inr, 2),
        approaching_count=tot_approaching_count,
        approaching_inr=round(tot_approaching_inr, 2),
        quarterly_eligible_count=tot_quarterly_count,
        quarterly_eligible_inr=round(tot_quarterly_inr, 2),
        ebrc_pending_count=len(ebrc_pending),
        ebrc_pending_inr=round(blocked_incentives, 2)
    )

    # 2. Reconciliation Accuracy & Module Health
    total_entries = len(edpms_items) + len(idpms_items) + len(ebrc_items)
    matched_edpms = sum(1 for it in edpms_items if it.status == "Matched")
    matched_idpms = sum(1 for it in idpms_items if it.status == "Matched" or it.is_service_exempt)
    generated_ebrc = sum(1 for it in ebrc_items if it.ebrc_status == "e-BRC Generated")
    total_matched = matched_edpms + matched_idpms + generated_ebrc

    accuracy_pct = round((total_matched / max(1, total_entries)) * 100, 1)
    total_vol_inr = sum(it.inr_value for it in edpms_items) + sum(it.cif_inr for it in idpms_items)

    accuracy_strip = ReconciliationAccuracyStrip(
        total_entries=total_entries,
        matched_entries=total_matched,
        auto_match_accuracy_pct=accuracy_pct,
        total_volume_inr=round(total_vol_inr, 2),
        edpms_count=len(edpms_items),
        edpms_matched=matched_edpms,
        edpms_overdue=len(overdue_edpms),
        idpms_count=len(idpms_items),
        idpms_matched=matched_idpms,
        idpms_overdue=len(overdue_idpms),
        ebrc_count=len(ebrc_items),
        ebrc_pending=len(ebrc_pending)
    )

    # 3. Unified Priority Action Queue
    queue: List[PriorityQueueItem] = []

    # P1: Overdue items
    for it in overdue_edpms:
        queue.append(PriorityQueueItem(
            id=f"EDPMS-P1-{it.sb_number}",
            priority="P1 • Critical",
            priority_level="P1",
            module="EDPMS",
            doc_number=f"SB {it.sb_number}",
            doc_date=it.sb_date,
            counterparty=f"{it.buyer_name}",
            port_code=it.port_code,
            amount_fcy=it.fob_amount,
            currency=it.currency,
            amount_inr=it.inr_value,
            deadline_desc=f"Overdue ({it.days_outstanding}d outstanding)",
            recommended_action="File AD Extension & Regularization Dossier",
            action_type="bank_letter",
            raw_id=it.sb_number
        ))

    for it in overdue_idpms:
        queue.append(PriorityQueueItem(
            id=f"IDPMS-P1-{it.boe_number}",
            priority="P1 • Critical",
            priority_level="P1",
            module="IDPMS",
            doc_number=f"BoE {it.boe_number}",
            doc_date=it.boe_date,
            counterparty=f"{it.supplier_name}",
            port_code=it.port_code,
            amount_fcy=it.cif_value,
            currency=it.currency,
            amount_inr=it.cif_inr,
            deadline_desc=f"Overdue ({it.days_outstanding}d outstanding)",
            recommended_action="Immediate AD Bank ORM Knock-Off",
            action_type="idpms_dossier",
            raw_id=it.boe_number
        ))

    # P2: High items (Approaching deadline or variance)
    for it in approaching_edpms:
        queue.append(PriorityQueueItem(
            id=f"EDPMS-P2-APP-{it.sb_number}",
            priority="P2 • High",
            priority_level="P2",
            module="EDPMS",
            doc_number=f"SB {it.sb_number}",
            doc_date=it.sb_date,
            counterparty=f"{it.buyer_name}",
            port_code=it.port_code,
            amount_fcy=it.fob_amount,
            currency=it.currency,
            amount_inr=it.inr_value,
            deadline_desc=f"Due in < 30 days ({it.days_outstanding}d elapsed)",
            recommended_action="Expedite Buyer Remittance & Bank IRM Trace",
            action_type="bank_letter",
            raw_id=it.sb_number
        ))

    for it in approaching_idpms:
        queue.append(PriorityQueueItem(
            id=f"IDPMS-P2-APP-{it.boe_number}",
            priority="P2 • High",
            priority_level="P2",
            module="IDPMS",
            doc_number=f"BoE {it.boe_number}",
            doc_date=it.boe_date,
            counterparty=f"{it.supplier_name}",
            port_code=it.port_code,
            amount_fcy=it.cif_value,
            currency=it.currency,
            amount_inr=it.cif_inr,
            deadline_desc=f"Due in < 30 days ({it.days_outstanding}d elapsed)",
            recommended_action="Issue Form A2 Outward Remittance Request",
            action_type="idpms_dossier",
            raw_id=it.boe_number
        ))

    var_edpms = [it for it in edpms_items if it.status == "Partial / Fee Variance" and abs(it.fee_variance_pct) > 0.05 and it not in overdue_edpms and it not in approaching_edpms]
    for it in var_edpms:
        queue.append(PriorityQueueItem(
            id=f"EDPMS-P2-VAR-{it.sb_number}",
            priority="P2 • High",
            priority_level="P2",
            module="EDPMS",
            doc_number=f"SB {it.sb_number}",
            doc_date=it.sb_date,
            counterparty=f"{it.buyer_name}",
            port_code=it.port_code,
            amount_fcy=it.fob_amount,
            currency=it.currency,
            amount_inr=it.inr_value,
            deadline_desc=f"Fee Variance {abs(it.fee_variance_pct):.2f}% (${abs(it.fee_variance_amount):,.2f})",
            recommended_action="Verify Marketplace Invoice & Bank Charges",
            action_type="bank_letter",
            raw_id=it.sb_number
        ))

    # P3: Batch Ready items (Reg 4(2) Waiver pool or Pending e-BRCs)
    for it in exp_quarterly:
        if it not in overdue_edpms and it not in approaching_edpms:
            queue.append(PriorityQueueItem(
                id=f"EDPMS-P3-REG4-{it.sb_number}",
                priority="P3 • Batch Ready",
                priority_level="P3",
                module="EDPMS",
                doc_number=f"SB {it.sb_number}",
                doc_date=it.sb_date,
                counterparty=f"{it.buyer_name}",
                port_code=it.port_code,
                amount_fcy=it.fob_amount,
                currency=it.currency,
                amount_inr=it.inr_value,
                deadline_desc="FEMA Reg 4(2) Eligible (<= ₹10L)",
                recommended_action="Batch into Quarterly Self-Declaration",
                action_type="quarterly_declaration",
                raw_id=it.sb_number
            ))

    for it in imp_quarterly:
        if it not in overdue_idpms and it not in approaching_idpms:
            queue.append(PriorityQueueItem(
                id=f"IDPMS-P3-REG4-{it.boe_number}",
                priority="P3 • Batch Ready",
                priority_level="P3",
                module="IDPMS",
                doc_number=f"BoE {it.boe_number}",
                doc_date=it.boe_date,
                counterparty=f"{it.supplier_name}",
                port_code=it.port_code,
                amount_fcy=it.cif_value,
                currency=it.currency,
                amount_inr=it.cif_inr,
                deadline_desc="FEMA Reg 4(2) Eligible (<= ₹10L)",
                recommended_action="Include in Consolidated Quarterly Schedule",
                action_type="quarterly_declaration",
                raw_id=it.boe_number
            ))

    for it in ebrc_pending:
        queue.append(PriorityQueueItem(
            id=f"EBRC-P3-HOLD-{it.sb_number}",
            priority="P3 • Batch Ready",
            priority_level="P3",
            module="e-BRC",
            doc_number=f"SB {it.sb_number}",
            doc_date=it.sb_date,
            counterparty=f"{it.buyer_name}",
            port_code=it.port_code,
            amount_fcy=it.fob_amount,
            currency="USD",
            amount_inr=it.fob_amount * 83.30,
            deadline_desc=f"{it.days_since_realization}d since realization",
            recommended_action="Generate DGFT Bank Escalation Packet",
            action_type="ebrc_escalation",
            raw_id=it.sb_number
        ))

    # Priority sorting: P1 first, then P2, then P3, sorted by descending INR amount
    priority_order = {"P1": 1, "P2": 2, "P3": 3}
    queue.sort(key=lambda x: (priority_order.get(x.priority_level, 99), -x.amount_inr))

    return MasterDashboardResponse(
        executive_kpis=kpis,
        accuracy_strip=accuracy_strip,
        priority_queue=queue
    )
