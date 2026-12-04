from typing import List, Dict, Optional
from app.models import (
    ReconciliationItem,
    EbrcRecord,
    EbrcAuditItem,
    EbrcAuditResponse
)

class EbrcAuditEngine:
    def __init__(self, edpms_items: List[ReconciliationItem], ebrcs: List[EbrcRecord]):
        self.edpms_items = edpms_items
        self.ebrcs = ebrcs

    def run(self) -> EbrcAuditResponse:
        ebrc_map: Dict[str, EbrcRecord] = {}
        for r in self.ebrcs:
            if r.sb_number:
                ebrc_map[str(r.sb_number).strip()] = r

        audit_items: List[EbrcAuditItem] = []
        total_blocked_incentive_inr = 0.0

        for sb in self.edpms_items:
            is_settled = (sb.status in ["Matched", "Partial / Fee Variance"])
            sb_no = str(sb.sb_number).strip()

            matched_ebrc: Optional[EbrcRecord] = ebrc_map.get(sb_no)
            fob_inr = sb.inr_value or (sb.fob_amount * 83.25)

            if matched_ebrc and matched_ebrc.ebrc_number:
                # Check for FOB value mismatch (Case J)
                val_diff = abs(matched_ebrc.realized_amount_fcy - sb.fob_amount)
                # If mismatch > $100 and > 2% variance
                if val_diff > 100 and (val_diff / (sb.fob_amount or 1.0)) > 0.02:
                    ebrc_status = "e-BRC Value Mismatch / Discrepancy"
                    ebrc_num = matched_ebrc.ebrc_number
                    ebrc_dt = matched_ebrc.ebrc_date
                    bank = matched_ebrc.bank_name
                    impact = f"Incentive Blocked on Shortfall (${val_diff:,.2f} Discrepancy)"
                    # Blocked incentive on the differential shortfall
                    diff_inr = val_diff * (matched_ebrc.realized_amount_inr / (matched_ebrc.realized_amount_fcy or 1.0))
                    total_blocked_incentive_inr += (diff_inr * 0.04)
                else:
                    ebrc_status = "e-BRC Generated"
                    ebrc_num = matched_ebrc.ebrc_number
                    ebrc_dt = matched_ebrc.ebrc_date
                    bank = matched_ebrc.bank_name
                    impact = "RoDTEP & Duty Drawback Claimable"
            else:
                ebrc_status = "e-BRC Pending Bank Upload"
                ebrc_num = None
                ebrc_dt = None
                bank = sb.matched_bank_ref.split('/')[1] if (sb.matched_bank_ref and '/' in sb.matched_bank_ref) else "AD Bank Desk"
                
                if is_settled:
                    impact = "Incentives Blocked - Bank Escalation Required"
                    total_blocked_incentive_inr += (fob_inr * 0.04)
                else:
                    impact = "Awaiting Inward Proceeds Realization"

            audit_items.append(EbrcAuditItem(
                sb_number=sb.sb_number,
                sb_date=sb.sb_date,
                port_code=sb.port_code,
                invoice_no=sb.invoice_no,
                buyer_name=sb.buyer_name,
                fob_amount=sb.fob_amount,
                matched_credit_fcy=sb.matched_credit_fcy,
                edpms_status=sb.edpms_status,
                ebrc_status=ebrc_status,
                ebrc_number=ebrc_num,
                ebrc_date=ebrc_dt,
                bank_name=bank,
                incentive_impact=impact,
                days_since_realization=sb.days_outstanding
            ))

        generated_count = sum(1 for it in audit_items if it.ebrc_status == "e-BRC Generated")
        pending_count = sum(1 for it in audit_items if it.ebrc_status in ["e-BRC Pending Bank Upload", "e-BRC Value Mismatch / Discrepancy"] and it.matched_credit_fcy)

        return EbrcAuditResponse(
            items=audit_items,
            total_closed_sbs=len(audit_items),
            ebrc_generated_count=generated_count,
            ebrc_pending_count=pending_count,
            blocked_incentives_est_inr=round(total_blocked_incentive_inr, 2)
        )
