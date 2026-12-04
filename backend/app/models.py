from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

# ============================================================================
# EDPMS (Export) Models
# ============================================================================

class ShippingBillRecord(BaseModel):
    sb_number: str
    sb_date: str
    port_code: str
    iec: Optional[str] = "0319482012"
    exporter_name: Optional[str] = "ACME EXPORTS INDIA PVT LTD"
    buyer_name: Optional[str] = "GLOBAL BUYER CORP"
    invoice_no: str
    invoice_date: Optional[str] = None
    currency: str = "USD"
    fob_amount: float
    total_freight: float = 0.0
    total_insurance: float = 0.0
    source_file: str = ""

class BankCreditRecord(BaseModel):
    irm_ref: str
    settlement_date: str
    remitter_name: str
    currency: str = "USD"
    credit_amount_fcy: float
    exchange_rate: float = 83.25
    credit_amount_inr: float
    bank_charges_fcy: float = 0.0
    purpose_code: str = "P0102"
    narrative_remarks: str = ""
    invoice_no: Optional[str] = None
    source_file: str = ""

class MarketplaceSettlementRecord(BaseModel):
    settlement_id: str
    invoice_no: str
    channel: str = "Direct/Marketplace"
    settlement_date: str
    gross_amount: float
    fee_deductions: float = 0.0
    net_disbursed: float
    currency: str = "USD"
    bank_ref: Optional[str] = None
    source_file: str = ""

class ReconciliationItem(BaseModel):
    id: str
    sb_number: str
    sb_date: str
    port_code: str
    invoice_no: str
    invoice_date: str
    buyer_name: str
    currency: str
    fob_amount: float
    matched_bank_ref: Optional[str] = None
    matched_settlement_id: Optional[str] = None
    settlement_date: Optional[str] = None
    matched_credit_fcy: Optional[float] = None
    matched_credit_inr: Optional[float] = None
    exchange_rate: Optional[float] = None
    fee_variance_amount: float = 0.0
    fee_variance_pct: float = 0.0
    match_method: str = "Unmatched"
    status: str  # "Matched" | "Partial / Fee Variance" | "Action Required - Overdue" | "Approaching Deadline"
    status_reason: str
    edpms_status: str
    allowable_deduction: bool = False
    days_outstanding: int = 0
    # RBI 2026 Regulations Fields:
    inr_value: float = 0.0
    fema_quarterly_eligible: bool = False
    quarterly_self_declaration_note: str = ""
    deadline_limit_months: int = 9  # 9 for FX, 12 for INR
    deadline_status: str = "Normal"  # "Normal" | "Approaching Deadline" | "Overdue"
    deadline_rule: str = ""
    marketplace_channel: Optional[str] = None
    breakdown: Dict[str, Any] = Field(default_factory=dict)

class ReconciliationSummary(BaseModel):
    total_shipping_bills: int = 0
    total_fob_usd: float = 0.0
    total_realized_usd: float = 0.0
    total_realized_inr: float = 0.0
    total_fee_variance_usd: float = 0.0
    matched_count: int = 0
    partial_count: int = 0
    overdue_count: int = 0
    approaching_count: int = 0
    quarterly_eligible_count: int = 0
    edpms_compliance_rate: float = 0.0

class ReconcileResponse(BaseModel):
    items: List[ReconciliationItem]
    summary: ReconciliationSummary
    unmapped_bank_credits: List[BankCreditRecord] = []
    unmapped_settlements: List[MarketplaceSettlementRecord] = []

# ============================================================================
# IDPMS (Import) Models
# ============================================================================

class ImportBillOfEntryRecord(BaseModel):
    boe_number: str
    boe_date: str
    port_code: str
    iec: Optional[str] = "0319482012"
    importer_name: Optional[str] = "ACME EXPORTS INDIA PVT LTD"
    supplier_name: Optional[str] = "GLOBAL SUPPLIER CORP"
    invoice_no: str
    invoice_date: Optional[str] = None
    currency: str = "USD"
    cif_value: float
    cif_inr: float = 0.0
    importer_type: str = "Company"  # "Company", "Individual", "LLP"
    import_type: str = "Goods"  # "Goods", "Services"
    source_file: str = ""

class OutwardRemittanceRecord(BaseModel):
    orm_ref: str
    swift_ref: str
    remittance_date: str
    beneficiary_name: str
    currency: str = "USD"
    paid_amount_fcy: float
    exchange_rate: float = 83.25
    paid_amount_inr: float
    invoice_no: Optional[str] = None
    purpose_code: str = "S0102"
    narrative_remarks: str = ""
    source_file: str = ""

class IDPMSReconciliationItem(BaseModel):
    id: str
    boe_number: str
    boe_date: str
    port_code: str
    invoice_no: str
    invoice_date: str
    supplier_name: str
    currency: str
    cif_value: float
    cif_inr: float
    importer_type: str
    import_type: str
    matched_orm_ref: Optional[str] = None
    matched_swift_ref: Optional[str] = None
    remittance_date: Optional[str] = None
    paid_amount_fcy: Optional[float] = None
    paid_amount_inr: Optional[float] = None
    exchange_rate: Optional[float] = None
    variance_amount: float = 0.0
    variance_pct: float = 0.0
    match_method: str = "Unmatched"
    status: str  # "Matched" | "Partial / Exchange Variance" | "Action Required - Overdue" | "Exempt from IDPMS"
    status_reason: str
    idpms_status: str  # "Ready for BoE Knock-Off" | "Self-Declaration Eligible (<= 10L)" | "Overdue ORM Outstanding" | "Exempt (Individual/Under 10L Service)"
    fema_quarterly_eligible: bool = False
    is_service_exempt: bool = False
    days_outstanding: int = 0
    breakdown: Dict[str, Any] = Field(default_factory=dict)

class IDPMSSummary(BaseModel):
    total_boes: int = 0
    total_cif_usd: float = 0.0
    total_cif_inr: float = 0.0
    total_paid_usd: float = 0.0
    total_paid_inr: float = 0.0
    matched_count: int = 0
    partial_count: int = 0
    overdue_count: int = 0
    quarterly_eligible_count: int = 0
    service_exempt_count: int = 0
    idpms_compliance_rate: float = 0.0

class IDPMSReconcileResponse(BaseModel):
    items: List[IDPMSReconciliationItem]
    summary: IDPMSSummary
    unmapped_orms: List[OutwardRemittanceRecord] = []

# ============================================================================
# DGFT e-BRC Models
# ============================================================================

class EbrcRecord(BaseModel):
    sb_number: str
    sb_date: str
    port_code: str
    invoice_no: Optional[str] = None
    ebrc_number: str
    ebrc_date: str
    bank_name: str
    ifsc_code: str
    realized_currency: str = "USD"
    realized_amount_fcy: float
    realized_amount_inr: float
    status: str = "Active"

class EbrcAuditItem(BaseModel):
    sb_number: str
    sb_date: str
    port_code: str
    invoice_no: str
    buyer_name: str
    fob_amount: float
    matched_credit_fcy: Optional[float] = None
    edpms_status: str
    ebrc_status: str  # "e-BRC Generated" | "e-BRC Pending Bank Upload"
    ebrc_number: Optional[str] = None
    ebrc_date: Optional[str] = None
    bank_name: Optional[str] = None
    incentive_impact: str  # "RoDTEP & Duty Drawback Claimable" | "Incentives Blocked - Bank Escalation Required"
    days_since_realization: int = 0

class EbrcAuditResponse(BaseModel):
    items: List[EbrcAuditItem]
    total_closed_sbs: int = 0
    ebrc_generated_count: int = 0
    ebrc_pending_count: int = 0
    blocked_incentives_est_inr: float = 0.0

# ============================================================================
# Master RBI 2026 Compliance Summary
# ============================================================================

class RBI2026ComplianceSummary(BaseModel):
    total_quarterly_eligible_entries: int = 0
    total_quarterly_eligible_inr: float = 0.0
    export_quarterly_eligible_count: int = 0
    import_quarterly_eligible_count: int = 0
    approaching_deadline_count: int = 0
    overdue_bills_count: int = 0
    ebrc_pending_count: int = 0
    ebrc_blocked_incentives_est_inr: float = 0.0
    active_regulations: List[str] = [
        "FEMA (Export & Import of Goods & Services) Regulations, 2026 (Oct 1, 2026)",
        "RBI Master Direction 16/2015-16 Amendments (Sept 22, 2026 & Nov 2, 2026)",
        "Reg 4(2): Consolidated Quarterly Self-Declaration up to ₹10 Lakhs",
        "Rule 9: Realization Timeline 9 Months (FCY) / 12 Months (INR)",
        "Nov 2, 2026 Amendment: Service Import IDPMS Exemption for Individuals & <= ₹10L"
    ]

# ============================================================================
# Master Dashboard / Command Center Models
# ============================================================================

class PriorityQueueItem(BaseModel):
    id: str
    priority: str  # "P1 • Critical", "P2 • High", "P3 • Batch Ready"
    priority_level: str  # "P1", "P2", "P3"
    module: str  # "EDPMS", "IDPMS", "e-BRC"
    doc_number: str
    doc_date: str
    counterparty: str
    port_code: str
    amount_fcy: float
    currency: str
    amount_inr: float
    deadline_desc: str
    recommended_action: str
    action_type: str  # "bank_letter", "idpms_dossier", "ebrc_escalation", "quarterly_declaration"
    raw_id: Optional[str] = None

class ExecutiveKpiStrip(BaseModel):
    overdue_count: int = 0
    overdue_inr: float = 0.0
    approaching_count: int = 0
    approaching_inr: float = 0.0
    quarterly_eligible_count: int = 0
    quarterly_eligible_inr: float = 0.0
    ebrc_pending_count: int = 0
    ebrc_pending_inr: float = 0.0

class ReconciliationAccuracyStrip(BaseModel):
    total_entries: int = 0
    matched_entries: int = 0
    auto_match_accuracy_pct: float = 0.0
    total_volume_inr: float = 0.0
    edpms_count: int = 0
    edpms_matched: int = 0
    edpms_overdue: int = 0
    idpms_count: int = 0
    idpms_matched: int = 0
    idpms_overdue: int = 0
    ebrc_count: int = 0
    ebrc_pending: int = 0

class MasterDashboardResponse(BaseModel):
    executive_kpis: ExecutiveKpiStrip
    accuracy_strip: ReconciliationAccuracyStrip
    priority_queue: List[PriorityQueueItem]

