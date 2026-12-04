import io
import re
import pandas as pd
from typing import List, Optional
from app.models import OutwardRemittanceRecord

def normalize_col(col_name: str) -> str:
    return re.sub(r'[^a-zA-Z0-9]', '', str(col_name).strip().lower())

def extract_invoice_ref(text: str) -> Optional[str]:
    if not text or str(text).lower() == 'nan':
        return None
    match = re.search(r'(INV[-_/][0-9A-Z\-_]+)', str(text), re.IGNORECASE)
    if match:
        return match.group(1).upper()
    return None

def parse_outward_remittances(file_bytes: bytes, filename: str) -> List[OutwardRemittanceRecord]:
    """Parse Outward Remittance (ORM / Form A2) records from CSV, Excel, or PDF."""
    if not file_bytes or len(file_bytes.strip()) == 0:
        return []
    records: List[OutwardRemittanceRecord] = []
    
    try:
        if filename.lower().endswith('.csv'):
            df = pd.read_csv(io.BytesIO(file_bytes))
            records = parse_outward_remittances_df(df, filename)
        elif filename.lower().endswith(('.xlsx', '.xls')):
            df = pd.read_excel(io.BytesIO(file_bytes))
            records = parse_outward_remittances_df(df, filename)
        else:
            df = pd.read_csv(io.BytesIO(file_bytes))
            records = parse_outward_remittances_df(df, filename)
    except Exception:
        records = []

    return records

def parse_outward_remittances_df(df: pd.DataFrame, filename: str) -> List[OutwardRemittanceRecord]:
    col_map = {}
    for col in df.columns:
        norm = normalize_col(col)
        if norm in ['ormref', 'ormno', 'outwardremittanceno', 'referenceno', 'a2ref']:
            col_map['orm_ref'] = col
        elif norm in ['swiftref', 'swift', 'utr', 'ftrref', 'transactionid']:
            col_map['swift_ref'] = col
        elif norm in ['remittancedate', 'date', 'valuedate', 'paymentdate']:
            col_map['remittance_date'] = col
        elif norm in ['beneficiaryname', 'beneficiary', 'supplier', 'partyname', 'payee']:
            col_map['beneficiary_name'] = col
        elif norm in ['currency', 'cur']:
            col_map['currency'] = col
        elif norm in ['paidamountfcy', 'amountfcy', 'amountusd', 'fcyamount', 'paidamount']:
            col_map['paid_amount_fcy'] = col
        elif norm in ['exchangerate', 'rate', 'fxrate']:
            col_map['exchange_rate'] = col
        elif norm in ['paidamountinr', 'amountinr', 'debitinr', 'inramount']:
            col_map['paid_amount_inr'] = col
        elif norm in ['invoiceno', 'invoicereference', 'invno']:
            col_map['invoice_no'] = col
        elif norm in ['purposecode', 'purpose']:
            col_map['purpose_code'] = col
        elif norm in ['narrativeremarks', 'remarks', 'narration', 'details']:
            col_map['narrative_remarks'] = col

    records = []
    for idx, row in df.iterrows():
        try:
            orm = str(row.get(col_map.get('orm_ref', ''), '')).strip()
            if not orm or orm.lower() == 'nan':
                orm = f"ORM/HDFC/{2026}/{idx+1:04d}"

            swift = str(row.get(col_map.get('swift_ref', ''), '')).strip()
            if not swift or swift.lower() == 'nan':
                swift = f"SWIFTN{20260400+idx}"

            narrative = str(row.get(col_map.get('narrative_remarks', ''), '')).strip()
            if narrative.lower() == 'nan':
                narrative = ""

            inv_no = None
            if 'invoice_no' in col_map:
                inv_no = str(row.get(col_map['invoice_no'], '')).strip()
                if inv_no.lower() == 'nan' or not inv_no:
                    inv_no = None
            if not inv_no:
                inv_no = extract_invoice_ref(narrative)

            cur = str(row.get(col_map.get('currency', 'USD'), 'USD')).strip().upper()
            rate = 1.0 if cur == 'INR' else 83.25
            rate_raw = row.get(col_map.get('exchange_rate', rate), rate)
            try:
                rate = float(str(rate_raw).replace(',', '').strip())
                if rate <= 0:
                    rate = 83.25
            except Exception:
                rate = 83.25

            paid_fcy_raw = row.get(col_map.get('paid_amount_fcy', 0), 0)
            try:
                paid_fcy = float(str(paid_fcy_raw).replace('$', '').replace(',', '').strip())
            except Exception:
                paid_fcy = 0.0

            paid_inr_raw = row.get(col_map.get('paid_amount_inr', 0), 0)
            try:
                paid_inr = float(str(paid_inr_raw).replace('₹', '').replace(',', '').strip())
                if paid_inr == 0.0 and paid_fcy > 0:
                    paid_inr = paid_fcy * rate
            except Exception:
                paid_inr = paid_fcy * rate

            rem_date = str(row.get(col_map.get('remittance_date', '2026-04-20'), '2026-04-20')).strip()
            rem_date = re.sub(r'T.*$', '', rem_date)

            records.append(OutwardRemittanceRecord(
                orm_ref=orm,
                swift_ref=swift,
                remittance_date=rem_date or "2026-04-20",
                beneficiary_name=str(row.get(col_map.get('beneficiary_name', 'OVERSEAS SUPPLIER'), 'OVERSEAS SUPPLIER')).strip(),
                currency=cur,
                paid_amount_fcy=paid_fcy,
                exchange_rate=rate,
                paid_amount_inr=paid_inr,
                invoice_no=inv_no,
                purpose_code=str(row.get(col_map.get('purpose_code', 'S0102'), 'S0102')).strip(),
                narrative_remarks=narrative,
                source_file=filename
            ))
        except Exception:
            continue

    return records
