import datetime
import uuid
import re
from typing import List, Dict, Optional
from app.models import (
    ImportBillOfEntryRecord,
    OutwardRemittanceRecord,
    IDPMSReconciliationItem,
    IDPMSSummary,
    IDPMSReconcileResponse
)

def clean_inv_key(inv: Optional[str]) -> str:
    if not inv:
        return ""
    return re.sub(r'[^a-zA-Z0-9]', '', str(inv)).strip().upper()

def parse_date(date_str: str) -> Optional[datetime.date]:
    if not date_str:
        return None
    for fmt in ('%Y-%m-%d', '%d-%m-%Y', '%d/%m/%Y', '%Y/%m/%d', '%d-%b-%Y'):
        try:
            return datetime.datetime.strptime(str(date_str).strip()[:10], fmt).date()
        except Exception:
            continue
    return None

class IDPMSReconciliationEngine:
    def __init__(
        self,
        boes: List[ImportBillOfEntryRecord],
        orms: List[OutwardRemittanceRecord]
    ):
        self.boes = boes
        self.orms = orms
        self.ref_date = datetime.date(2026, 11, 14)

    def run(self) -> IDPMSReconcileResponse:
        matched_items: List[IDPMSReconciliationItem] = []
        used_orm_refs = set()

        # Step 1: Index ORMs by normalized invoice_no
        orm_by_inv: Dict[str, OutwardRemittanceRecord] = {}
        for orm in self.orms:
            if orm.invoice_no:
                orm_by_inv[clean_inv_key(orm.invoice_no)] = orm

        for boe in self.boes:
            boe_date = parse_date(boe.boe_date) or datetime.date(2026, 4, 1)
            days_outstanding = max(0, (self.ref_date - boe_date).days)
            inv_norm = clean_inv_key(boe.invoice_no)
            boe_clean = str(boe.boe_number).strip()
            cif_val = round(boe.cif_value, 2)
            cif_inr = round(boe.cif_inr or (cif_val * (1.0 if boe.currency == 'INR' else 83.25)), 2)

            is_service = (boe.import_type.strip().lower() == "services")
            is_individual = (boe.importer_type.strip().lower() == "individual")

            # Check Nov 2, 2026 Amendment for Service Imports:
            # Only flag Service Imports when importer_type != 'Individual' and value > 10,00,000
            # If value <= 10L, EVEN FOR A PVT LTD / COMPANY, it is exempt from mandatory IDPMS tracking!
            is_service_exempt = False
            if is_service and (is_individual or cif_inr <= 1000000.0):
                is_service_exempt = True

            # Regulation 4(2) Consolidated Quarterly Self-Declaration Eligibility (<= 10L)
            fema_quarterly_eligible = (cif_inr <= 1000000.0)

            matched_orm: Optional[OutwardRemittanceRecord] = None
            match_method = "Unmatched"

            # 1. Match by Normalized Invoice Number
            if not is_service_exempt and inv_norm in orm_by_inv:
                candidate = orm_by_inv[inv_norm]
                if candidate.orm_ref not in used_orm_refs:
                    matched_orm = candidate
                    match_method = "Exact Invoice Reference"

            # 2. Match by BoE Number in narrative
            if not is_service_exempt and not matched_orm:
                for orm in self.orms:
                    if orm.orm_ref in used_orm_refs:
                        continue
                    if boe_clean in (orm.narrative_remarks or "") or clean_inv_key(boe_clean) in clean_inv_key(orm.narrative_remarks or ""):
                        matched_orm = orm
                        match_method = "BoE Number in Remittance Remarks"
                        break

            # 3. Advance Remittance & Proximity Match
            # Under RBI Master Direction on Imports, Advance Remittance is permitted up to 180 days prior (-180 to +180 days)
            if not is_service_exempt and not matched_orm:
                best_candidate = None
                best_score = float('inf')
                for orm in self.orms:
                    if orm.orm_ref in used_orm_refs:
                        continue
                    orm_date = parse_date(orm.remittance_date) or boe_date
                    delta_days = (orm_date - boe_date).days
                    # Accept advance payments up to 180 days prior to BoE or payments up to 180 days after BoE
                    if -180 <= delta_days <= 180:
                        pct_diff = abs(cif_val - orm.paid_amount_fcy) / (cif_val or 1.0)
                        # Also allow partial BoE arrival against larger advance remittance (e.g. $12k BoE vs $20k advance)
                        is_partial_advance = (orm.paid_amount_fcy >= cif_val and delta_days < 0)
                        if pct_diff <= 0.05 or is_partial_advance:
                            score = pct_diff * 100 + abs(delta_days) * 0.05
                            if score < best_score:
                                best_score = score
                                best_candidate = orm

                if best_candidate:
                    matched_orm = best_candidate
                    if (parse_date(best_candidate.remittance_date) or boe_date) < boe_date:
                        match_method = "Advance Remittance (Paid Prior to Customs Arrival)"
                    else:
                        match_method = "Date & CIF Value Proximity"

            # Check if matched ORM was an Advance Remittance (paid prior to BoE date or purpose code S0101)
            is_advance = False
            if matched_orm:
                orm_date = parse_date(matched_orm.remittance_date) or boe_date
                if orm_date < boe_date or matched_orm.purpose_code == "S0101":
                    is_advance = True
                    if match_method == "Exact Invoice Reference":
                        match_method = "Advance Remittance (Exact Invoice Reference)"
                    elif match_method == "BoE Number in Remittance Remarks":
                        match_method = "Advance Remittance (BoE Reference)"
                    elif match_method == "Unmatched":
                        match_method = "Advance Remittance (Paid Prior to Customs Arrival)"

            if matched_orm:
                used_orm_refs.add(matched_orm.orm_ref)

            # Calculate figures
            if matched_orm:
                paid_fcy = round(matched_orm.paid_amount_fcy, 2)
                rate = matched_orm.exchange_rate or (1.0 if boe.currency == 'INR' else 83.25)
                paid_inr = round(matched_orm.paid_amount_inr or (paid_fcy * rate), 2)
                var_amt = round(paid_fcy - cif_val, 2)
                var_pct = round((var_amt / cif_val) * 100, 2) if cif_val > 0 else 0.0
                orm_ref = matched_orm.orm_ref
                swift_ref = matched_orm.swift_ref
                rem_date = matched_orm.remittance_date
            else:
                paid_fcy = None
                rate = None
                paid_inr = None
                var_amt = -cif_val
                var_pct = -100.0
                orm_ref = None
                swift_ref = None
                rem_date = None

            # Status Assignment
            if is_service_exempt:
                status = "Exempt from IDPMS"
                status_reason = f"Service Import exempt under Nov 2, 2026 RBI Amendment ({boe.importer_type} importer, CIF INR {cif_inr:,.0f} <= 10L)."
                idpms_status = "Exempt from IDPMS Tracking"
            elif matched_orm:
                if is_advance and paid_fcy >= cif_val:
                    status = "Matched"
                    unutilized_bal = round(paid_fcy - cif_val, 2)
                    status_reason = f"Advance Remittance matched. Partial BoE shipment cleared; advance balance remaining: ${unutilized_bal:,.2f}."
                    idpms_status = "Partial BoE Knock-Off against Advance ORM"
                elif abs(var_pct) <= 0.05:
                    status = "Matched"
                    status_reason = "Full outward remittance verified against BoE CIF value."
                    idpms_status = "Self-Declaration Eligible (<= 10L)" if fema_quarterly_eligible else "Ready for BoE Knock-Off"
                elif match_method.startswith("Advance Remittance") and paid_fcy > cif_val:
                    status = "Matched"
                    unutilized_bal = paid_fcy - cif_val
                    status_reason = f"Advance Remittance matched. Partial BoE shipment cleared; advance balance remaining: ${unutilized_bal:,.2f}."
                    idpms_status = "Partial BoE Knock-Off against Advance ORM"
                elif abs(var_pct) <= 5.0:
                    status = "Partial / Exchange Variance"
                    status_reason = f"Minor exchange rate or bank commission variance of ${abs(var_amt):,.2f} ({abs(var_pct):.2f}%)."
                    idpms_status = "Self-Declaration Eligible (<= 10L)" if fema_quarterly_eligible else "Ready for BoE Knock-Off with FX Variance Note"
                else:
                    status = "Action Required - Overdue"
                    status_reason = f"Variance of ${abs(var_amt):,.2f} exceeds allowable 5% threshold."
                    idpms_status = "Action Required - Payment Discrepancy"
            else:
                if days_outstanding > 90:
                    status = "Action Required - Overdue"
                    status_reason = f"No outward payment linked to BoE after {days_outstanding} days. Risk of IDPMS default warning."
                    idpms_status = "Overdue ORM Outstanding (>90 Days)"
                else:
                    status = "Action Required - Overdue"
                    status_reason = "Pending Outward Remittance (Form A2 / ORM) linkage."
                    idpms_status = "Awaiting Outward Remittance"

            port_display = boe.port_code.strip() if (boe.port_code and boe.port_code.strip().lower() != 'nan') else "INNSA1"

            breakdown = {
                "boe_number": boe.boe_number,
                "port_code": port_display,
                "iec": boe.iec,
                "importer_name": boe.importer_name,
                "supplier_name": boe.supplier_name,
                "cif_value_fcy": cif_val,
                "cif_inr": cif_inr,
                "paid_amount_fcy": paid_fcy,
                "paid_amount_inr": paid_inr,
                "variance_amount": var_amt,
                "variance_pct": var_pct,
                "match_method": match_method,
                "orm_ref": orm_ref,
                "swift_ref": swift_ref,
                "importer_type": boe.importer_type,
                "import_type": boe.import_type,
                "is_service_exempt": is_service_exempt,
                "fema_quarterly_eligible": fema_quarterly_eligible,
                "rbi_note": "FEMA IDPMS Master Direction & Nov 2, 2026 Amendment: Service imports by individuals or <= INR 10 Lakh exempt from IDPMS monitoring." if is_service_exempt else "Regulation 4(2): Entries <= INR 10 Lakh eligible for Consolidated Quarterly Self-Declaration."
            }

            matched_items.append(IDPMSReconciliationItem(
                id=f"IDPMS-{boe.boe_number}-{uuid.uuid4().hex[:6]}",
                boe_number=str(boe.boe_number).strip(),
                boe_date=boe.boe_date,
                port_code=port_display,
                invoice_no=str(boe.invoice_no).strip(),
                invoice_date=boe.invoice_date or boe.boe_date,
                supplier_name=boe.supplier_name,
                currency=boe.currency,
                cif_value=cif_val,
                cif_inr=cif_inr,
                importer_type=boe.importer_type,
                import_type=boe.import_type,
                matched_orm_ref=orm_ref,
                matched_swift_ref=swift_ref,
                remittance_date=rem_date,
                paid_amount_fcy=paid_fcy,
                paid_amount_inr=paid_inr,
                exchange_rate=rate,
                variance_amount=var_amt,
                variance_pct=var_pct,
                match_method=match_method,
                status=status,
                status_reason=status_reason,
                idpms_status=idpms_status,
                fema_quarterly_eligible=fema_quarterly_eligible,
                is_service_exempt=is_service_exempt,
                days_outstanding=days_outstanding,
                breakdown=breakdown
            ))

        unmapped_orms = [orm for orm in self.orms if orm.orm_ref not in used_orm_refs]

        total_boes = len(matched_items)
        total_cif_usd = round(sum(i.cif_value for i in matched_items), 2)
        total_cif_inr = round(sum(i.cif_inr for i in matched_items), 2)
        total_paid_usd = round(sum(i.paid_amount_fcy or 0.0 for i in matched_items), 2)
        total_paid_inr = round(sum(i.paid_amount_inr or 0.0 for i in matched_items), 2)

        matched_count = sum(1 for i in matched_items if i.status == "Matched")
        partial_count = sum(1 for i in matched_items if i.status == "Partial / Exchange Variance")
        overdue_count = sum(1 for i in matched_items if i.status == "Action Required - Overdue")
        quarterly_count = sum(1 for i in matched_items if i.fema_quarterly_eligible and not i.is_service_exempt)
        service_exempt_count = sum(1 for i in matched_items if i.is_service_exempt)

        eligible_and_exempt = matched_count + partial_count + service_exempt_count
        compliance_rate = round((eligible_and_exempt / total_boes * 100), 1) if total_boes > 0 else 0.0

        summary = IDPMSSummary(
            total_boes=total_boes,
            total_cif_usd=total_cif_usd,
            total_cif_inr=total_cif_inr,
            total_paid_usd=total_paid_usd,
            total_paid_inr=total_paid_inr,
            matched_count=matched_count,
            partial_count=partial_count,
            overdue_count=overdue_count,
            quarterly_eligible_count=quarterly_count,
            service_exempt_count=service_exempt_count,
            idpms_compliance_rate=compliance_rate
        )

        return IDPMSReconcileResponse(
            items=matched_items,
            summary=summary,
            unmapped_orms=unmapped_orms
        )
