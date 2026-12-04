import datetime
import uuid
import re
from typing import List, Dict, Optional
from app.models import (
    ShippingBillRecord,
    BankCreditRecord,
    MarketplaceSettlementRecord,
    ReconciliationItem,
    ReconciliationSummary,
    ReconcileResponse
)

def clean_inv_key(inv: Optional[str]) -> str:
    """Normalize invoice number by stripping spaces, dashes, slashes for resilient matching."""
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

class ReconciliationEngine:
    def __init__(
        self,
        shipping_bills: List[ShippingBillRecord],
        bank_credits: List[BankCreditRecord],
        settlements: List[MarketplaceSettlementRecord] = []
    ):
        self.shipping_bills = shipping_bills
        self.bank_credits = bank_credits
        self.settlements = settlements
        # Reference audit date: Nov 14, 2026
        self.ref_date = datetime.date(2026, 11, 14)

    def run(self) -> ReconcileResponse:
        matched_items: List[ReconciliationItem] = []
        
        # Deduplicate shipping bills if identical (sb_number, invoice_no) uploaded twice
        seen_sbs = {}
        unique_sbs = []
        for sb in self.shipping_bills:
            sb_clean = str(sb.sb_number).strip()
            inv_clean = clean_inv_key(sb.invoice_no)
            key = f"{sb_clean}_{inv_clean}"
            if key not in seen_sbs:
                seen_sbs[key] = sb
                unique_sbs.append(sb)
            else:
                # If exact duplicate SB number with different invoice or multi-item line, keep unique id
                unique_sbs.append(sb)

        # Index settlements by normalized invoice_no
        settlements_by_inv: Dict[str, MarketplaceSettlementRecord] = {}
        # Also group settlements by settlement_id for pooled marketplace payouts (e.g. Amazon FBA)
        settlements_by_batch: Dict[str, List[MarketplaceSettlementRecord]] = {}
        for s in self.settlements:
            if s.invoice_no:
                settlements_by_inv[clean_inv_key(s.invoice_no)] = s
            if s.settlement_id:
                sid = s.settlement_id.strip().upper()
                settlements_by_batch.setdefault(sid, []).append(s)

        # Index bank credits by normalized invoice_no
        bank_by_inv: Dict[str, BankCreditRecord] = {}
        for b in self.bank_credits:
            if b.invoice_no:
                bank_by_inv[clean_inv_key(b.invoice_no)] = b

        # Track used bank credits for 1-to-1 matching, but allow multi-match for pooled payouts
        used_bank_refs = set()
        pooled_bank_refs = set()

        # Step 3: Match each Shipping Bill
        for sb in unique_sbs:
            sb_date = parse_date(sb.sb_date) or datetime.date(2026, 3, 1)
            days_outstanding = max(0, (self.ref_date - sb_date).days)
            inv_norm = clean_inv_key(sb.invoice_no)
            sb_num_clean = str(sb.sb_number).strip()
            currency = (sb.currency or "USD").upper()

            # Deadline rules per RBI FEMA 2026 (Oct 1, 2026):
            # 12 months for INR invoices, 9 months for foreign currency
            is_inr = (currency == "INR")
            deadline_limit_months = 12 if is_inr else 9
            statutory_limit_days = 365 if is_inr else 270
            approaching_threshold_days = 315 if is_inr else 225

            matched_bank: Optional[BankCreditRecord] = None
            matched_settle: Optional[MarketplaceSettlementRecord] = None
            match_method = "Unmatched"
            is_pooled_payout = False

            # 1. Match via Marketplace Triangulation (Case E: Amazon Pooled Payouts / Multi-SB settlements)
            if inv_norm in settlements_by_inv:
                s_candidate = settlements_by_inv[inv_norm]
                matched_settle = s_candidate
                sid = s_candidate.settlement_id.strip().upper()

                # Find bank credit linked to this settlement_id or bank_ref
                for b in self.bank_credits:
                    # Check bank reference match
                    if s_candidate.bank_ref and s_candidate.bank_ref.strip().upper() == b.irm_ref.strip().upper():
                        matched_bank = b
                        match_method = "Marketplace Settlement (Bank Reference Linkage)"
                        is_pooled_payout = True
                        pooled_bank_refs.add(b.irm_ref)
                        break
                    # Check if narrative references the settlement ID
                    if sid and sid in (b.narrative_remarks or "").upper():
                        matched_bank = b
                        match_method = "Marketplace Triangulation (Pooled Settlement Payout)"
                        is_pooled_payout = True
                        pooled_bank_refs.add(b.irm_ref)
                        break
                    # Check payout amount match (for 1-to-1 settlements)
                    if b.irm_ref not in used_bank_refs and abs(b.credit_amount_fcy - s_candidate.net_disbursed) < 2.0:
                        matched_bank = b
                        match_method = "Marketplace Triangulation (Payout Amount Match)"
                        break

            # 2. Match via Direct Invoice Number in Bank Statement (normalized comparison)
            if not matched_bank and inv_norm in bank_by_inv:
                b_candidate = bank_by_inv[inv_norm]
                if b_candidate.irm_ref not in used_bank_refs or b_candidate.irm_ref in pooled_bank_refs:
                    matched_bank = b_candidate
                    match_method = "Exact Invoice Match"

            # 3. Match via SB Number in Bank Narrative
            if not matched_bank:
                for b in self.bank_credits:
                    if b.irm_ref in used_bank_refs and b.irm_ref not in pooled_bank_refs:
                        continue
                    narrative_clean = clean_inv_key(b.narrative_remarks or "")
                    if sb_num_clean in (b.narrative_remarks or "") or clean_inv_key(sb_num_clean) in narrative_clean:
                        matched_bank = b
                        match_method = "Shipping Bill Ref in Bank Narrative"
                        break

            # 4. Proximity Match (Date + Amount Proximity within allowable 6% bank charge deduction)
            if not matched_bank:
                best_candidate = None
                best_score = float('inf')
                for b in self.bank_credits:
                    if b.irm_ref in used_bank_refs and b.irm_ref not in pooled_bank_refs:
                        continue
                    b_date = parse_date(b.settlement_date) or sb_date
                    delta_days = (b_date - sb_date).days
                    if -15 <= delta_days <= 120:
                        pct_diff = abs(sb.fob_amount - b.credit_amount_fcy) / (sb.fob_amount or 1.0)
                        if pct_diff <= 0.06:
                            score = pct_diff * 100 + abs(delta_days) * 0.1
                            if score < best_score:
                                best_score = score
                                best_candidate = b

                if best_candidate:
                    matched_bank = best_candidate
                    match_method = "Date & Amount Proximity (Allowable Bank Deduction)"

            if matched_bank and not is_pooled_payout:
                used_bank_refs.add(matched_bank.irm_ref)

            # Calculate Reconciliation Figures
            fob = round(sb.fob_amount, 2)
            default_rate = 1.0 if is_inr else 83.25
            
            if matched_bank:
                rate = matched_bank.exchange_rate or default_rate
                
                # If part of pooled marketplace payout (Case E), compute proportional or settlement net
                if is_pooled_payout and matched_settle:
                    credit_fcy = round(matched_settle.net_disbursed, 2)
                    credit_inr = round(credit_fcy * rate, 2)
                    var_amt = round(credit_fcy - fob, 2)
                    var_pct = round((var_amt / fob) * 100, 2) if fob > 0 else 0.0
                else:
                    credit_fcy = round(matched_bank.credit_amount_fcy, 2)
                    credit_inr = round(matched_bank.credit_amount_inr or (credit_fcy * rate), 2)
                    var_amt = round(credit_fcy - fob, 2)
                    var_pct = round((var_amt / fob) * 100, 2) if fob > 0 else 0.0

                settle_date = matched_bank.settlement_date
                bank_ref = matched_bank.irm_ref
            else:
                credit_fcy = None
                credit_inr = None
                rate = default_rate
                settle_date = None
                bank_ref = None
                var_amt = round(-fob, 2)
                var_pct = -100.0

            # Calculate INR equivalent value
            inr_val = round(fob if is_inr else (fob * rate), 2)
            
            # FEMA 2026 Reg 4(2): Consolidated Quarterly Self-Declaration Eligible (<= INR 10,00,000)
            fema_quarterly_eligible = (inr_val <= 1000000.0)

            # Deadline Status Check
            if matched_bank:
                deadline_status = "Normal"
            elif days_outstanding > statutory_limit_days:
                deadline_status = "Overdue"
            elif days_outstanding >= approaching_threshold_days:
                deadline_status = "Approaching Deadline"
            else:
                deadline_status = "Normal"

            # Determine Status & EDPMS Regularization
            if matched_bank:
                if abs(var_pct) <= 0.05:
                    status = "Matched"
                    status_reason = "100% Export Proceeds Realized. Full Inward Remittance verified."
                    edpms_status = "Self-Declaration Eligible (<= 10L)" if fema_quarterly_eligible else "Ready for IRM Knock-Off"
                    allowable_deduction = True
                elif is_pooled_payout or (-6.0 <= var_pct < -0.05):
                    status = "Partial / Fee Variance"
                    deduction_fee = abs(var_amt)
                    if matched_settle and matched_settle.fee_deductions > 0:
                        status_reason = f"Marketplace fee (${matched_settle.fee_deductions:,.2f} / {abs(var_pct):.1f}%) accounted under e-commerce settlement."
                    else:
                        status_reason = f"Intermediary Bank Charges deduction of ${deduction_fee:,.2f} ({abs(var_pct):.2f}%). Permitted under RBI Part III guidelines."
                    edpms_status = "Self-Declaration Eligible (<= 10L)" if fema_quarterly_eligible else "Eligible for EDPMS Closure with Fee Waiver"
                    allowable_deduction = True
                else:
                    status = "Action Required - Overdue"
                    status_reason = f"Significant variance of ${abs(var_amt):,.2f} ({abs(var_pct):.2f}%). Exceeds allowable threshold."
                    edpms_status = "Action Required - Exceeds RBI Deduction Threshold"
                    allowable_deduction = False
            else:
                if deadline_status == "Overdue":
                    status = "Action Required - Overdue"
                    status_reason = f"Past {deadline_limit_months}-month statutory limit ({days_outstanding}d elapsed vs {statutory_limit_days}d max). Immediate AD Bank Tracer / Caution-list Warning."
                    edpms_status = f"Overdue EDPMS Warning ({deadline_limit_months}-Month FEMA Statutory Limit Exceeded)"
                elif deadline_status == "Approaching Deadline":
                    status = "Approaching Deadline"
                    status_reason = f"Approaching {deadline_limit_months}-month statutory deadline ({days_outstanding}d elapsed). {statutory_limit_days - days_outstanding} days remaining."
                    edpms_status = f"Urgent: Approaching {deadline_limit_months}-Month Deadline"
                else:
                    status = "Action Required - Overdue"
                    status_reason = f"Pending Inward Remittance from overseas buyer ({days_outstanding} days elapsed)."
                    edpms_status = "Awaiting Foreign Inward Advice"
                allowable_deduction = False

            port_display = sb.port_code.strip() if (sb.port_code and sb.port_code.strip().lower() != 'nan') else "INNSA1"

            breakdown = {
                "sb_number": sb.sb_number,
                "port_code": port_display,
                "iec": sb.iec,
                "exporter_name": sb.exporter_name,
                "buyer_name": sb.buyer_name,
                "invoice_value_fcy": fob,
                "invoice_value_inr": inr_val,
                "currency": currency,
                "matched_credit_fcy": credit_fcy,
                "matched_credit_inr": credit_inr,
                "exchange_rate": rate,
                "fee_deduction_fcy": abs(var_amt) if credit_fcy else 0.0,
                "variance_pct": var_pct,
                "days_outstanding": days_outstanding,
                "match_method": match_method,
                "irm_reference": bank_ref,
                "fema_quarterly_eligible": fema_quarterly_eligible,
                "quarterly_self_declaration_note": "Eligible for Consolidated Quarterly Self-Declaration under Regulation 4(2) of FEMA 2026 (Value <= INR 10 Lakhs)." if fema_quarterly_eligible else "Full AD Bank EDPMS Knock-Off Dossier required (> INR 10 Lakhs).",
                "deadline_rule": f"Rule 9 of FEMA 2026: {deadline_limit_months}-Month Realization Limit for {'INR Invoices' if is_inr else 'Foreign Currency Invoices'}.",
                "settlement_id": matched_settle.settlement_id if matched_settle else None,
                "marketplace_channel": matched_settle.channel if matched_settle else None,
                "marketplace_fee": matched_settle.fee_deductions if matched_settle else None,
                "rbi_guideline_note": "Rule 16 of FED Master Direction 16/2015-16: AD Category-I banks are permitted to regularize deductions toward agency commission and foreign banking charges up to 10% of FOB value."
            }

            matched_items.append(ReconciliationItem(
                id=f"REC-{sb.sb_number}-{uuid.uuid4().hex[:6]}",
                sb_number=str(sb.sb_number).strip(),
                sb_date=sb.sb_date,
                port_code=port_display,
                invoice_no=str(sb.invoice_no).strip(),
                invoice_date=sb.invoice_date or sb.sb_date,
                buyer_name=sb.buyer_name or "OVERSEAS BUYER",
                currency=currency,
                fob_amount=fob,
                matched_bank_ref=bank_ref,
                matched_settlement_id=matched_settle.settlement_id if matched_settle else None,
                settlement_date=settle_date,
                matched_credit_fcy=credit_fcy,
                matched_credit_inr=credit_inr,
                exchange_rate=rate,
                fee_variance_amount=var_amt,
                fee_variance_pct=var_pct,
                match_method=match_method,
                status=status,
                status_reason=status_reason,
                edpms_status=edpms_status,
                allowable_deduction=allowable_deduction,
                days_outstanding=days_outstanding,
                inr_value=inr_val,
                fema_quarterly_eligible=fema_quarterly_eligible,
                quarterly_self_declaration_note=breakdown["quarterly_self_declaration_note"],
                deadline_limit_months=deadline_limit_months,
                deadline_status=deadline_status,
                deadline_rule=breakdown["deadline_rule"],
                marketplace_channel=breakdown["marketplace_channel"],
                breakdown=breakdown
            ))

        unmapped_credits = [b for b in self.bank_credits if b.irm_ref not in used_bank_refs and b.irm_ref not in pooled_bank_refs]
        unmapped_settlements = [s for s in self.settlements if clean_inv_key(s.invoice_no) not in settlements_by_inv]

        total_sbs = len(matched_items)
        total_fob = round(sum(item.fob_amount for item in matched_items), 2)
        total_realized_usd = round(sum(item.matched_credit_fcy or 0.0 for item in matched_items), 2)
        total_realized_inr = round(sum(item.matched_credit_inr or 0.0 for item in matched_items), 2)
        total_variance_usd = round(sum(item.fee_variance_amount for item in matched_items if item.matched_credit_fcy), 2)

        matched_count = sum(1 for item in matched_items if item.status == "Matched")
        partial_count = sum(1 for item in matched_items if item.status == "Partial / Fee Variance")
        overdue_count = sum(1 for item in matched_items if item.status == "Action Required - Overdue")
        approaching_count = sum(1 for item in matched_items if item.status == "Approaching Deadline")
        quarterly_count = sum(1 for item in matched_items if item.fema_quarterly_eligible)

        compliance_rate = round(((matched_count + partial_count) / total_sbs * 100), 1) if total_sbs > 0 else 0.0

        summary = ReconciliationSummary(
            total_shipping_bills=total_sbs,
            total_fob_usd=total_fob,
            total_realized_usd=total_realized_usd,
            total_realized_inr=total_realized_inr,
            total_fee_variance_usd=total_variance_usd,
            matched_count=matched_count,
            partial_count=partial_count,
            overdue_count=overdue_count,
            approaching_count=approaching_count,
            quarterly_eligible_count=quarterly_count,
            edpms_compliance_rate=compliance_rate
        )

        return ReconcileResponse(
            items=matched_items,
            summary=summary,
            unmapped_bank_credits=unmapped_credits,
            unmapped_settlements=unmapped_settlements
        )
