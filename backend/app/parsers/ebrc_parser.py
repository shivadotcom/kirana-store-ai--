import io
import re
import pandas as pd
from typing import List
from app.models import EbrcRecord

def normalize_col(col_name: str) -> str:
    return re.sub(r'[^a-zA-Z0-9]', '', str(col_name).strip().lower())

def parse_ebrc_records(file_bytes: bytes, filename: str) -> List[EbrcRecord]:
    """Parse DGFT e-BRC records from CSV or Excel."""
    if not file_bytes or len(file_bytes.strip()) == 0:
        return []
    records: List[EbrcRecord] = []
    
    try:
        if filename.lower().endswith('.csv'):
            df = pd.read_csv(io.BytesIO(file_bytes))
            records = parse_ebrc_df(df)
        elif filename.lower().endswith(('.xlsx', '.xls')):
            df = pd.read_excel(io.BytesIO(file_bytes))
            records = parse_ebrc_df(df)
        else:
            df = pd.read_csv(io.BytesIO(file_bytes))
            records = parse_ebrc_df(df)
    except Exception:
        records = []

    return records

def parse_ebrc_df(df: pd.DataFrame) -> List[EbrcRecord]:
    col_map = {}
    for col in df.columns:
        norm = normalize_col(col)
        if norm in ['shippingbillno', 'sbnumber', 'sbno', 'shippingbill']:
            col_map['sb_number'] = col
        elif norm in ['sbdate', 'date', 'shippingbilldate']:
            col_map['sb_date'] = col
        elif norm in ['portcode', 'port', 'customsport']:
            col_map['port_code'] = col
        elif norm in ['invoiceno', 'invoicenumber', 'invno']:
            col_map['invoice_no'] = col
        elif norm in ['ebrcnumber', 'ebrcno', 'brcnumber', 'brcno', 'certificateno']:
            col_map['ebrc_number'] = col
        elif norm in ['ebrcdate', 'brcdate', 'issuedate', 'certificatedate']:
            col_map['ebrc_date'] = col
        elif norm in ['bankname', 'adbank', 'bank']:
            col_map['bank_name'] = col
        elif norm in ['ifsccode', 'ifsc', 'adcode']:
            col_map['ifsc_code'] = col
        elif norm in ['realizedcurrency', 'currency', 'cur']:
            col_map['currency'] = col
        elif norm in ['realizedamountfcy', 'amountfcy', 'fcyamount', 'realizedfcy']:
            col_map['realized_amount_fcy'] = col
        elif norm in ['realizedamountinr', 'amountinr', 'inramount', 'realizedinr']:
            col_map['realized_amount_inr'] = col
        elif norm in ['status', 'ebrcstatus']:
            col_map['status'] = col

    records = []
    for _, row in df.iterrows():
        try:
            sb_no = str(row.get(col_map.get('sb_number', ''), '')).strip()
            if not sb_no or sb_no.lower() == 'nan':
                continue

            ebrc_no = str(row.get(col_map.get('ebrc_number', ''), '')).strip()
            if not ebrc_no or ebrc_no.lower() == 'nan':
                ebrc_no = ""

            amt_fcy_raw = row.get(col_map.get('realized_amount_fcy', 0), 0)
            try:
                amt_fcy = float(str(amt_fcy_raw).replace('$', '').replace(',', '').strip())
            except Exception:
                amt_fcy = 0.0

            amt_inr_raw = row.get(col_map.get('realized_amount_inr', 0), 0)
            try:
                amt_inr = float(str(amt_inr_raw).replace('₹', '').replace(',', '').strip())
                if amt_inr == 0.0 and amt_fcy > 0:
                    amt_inr = amt_fcy * 83.25
            except Exception:
                amt_inr = amt_fcy * 83.25

            sb_date = str(row.get(col_map.get('sb_date', '2026-03-01'), '2026-03-01')).strip()
            sb_date = re.sub(r'T.*$', '', sb_date)

            ebrc_date = str(row.get(col_map.get('ebrc_date', ''), '')).strip()
            ebrc_date = re.sub(r'T.*$', '', ebrc_date)

            records.append(EbrcRecord(
                sb_number=sb_no,
                sb_date=sb_date,
                port_code=str(row.get(col_map.get('port_code', 'INNSA1'), 'INNSA1')).strip(),
                invoice_no=str(row.get(col_map.get('invoice_no', ''), '')).strip() or None,
                ebrc_number=ebrc_no,
                ebrc_date=ebrc_date,
                bank_name=str(row.get(col_map.get('bank_name', 'HDFC Bank Ltd'), 'HDFC Bank Ltd')).strip(),
                ifsc_code=str(row.get(col_map.get('ifsc_code', 'HDFC0000060'), 'HDFC0000060')).strip(),
                realized_currency=str(row.get(col_map.get('currency', 'USD'), 'USD')).strip().upper(),
                realized_amount_fcy=amt_fcy,
                realized_amount_inr=amt_inr,
                status=str(row.get(col_map.get('status', 'Active'), 'Active')).strip()
            ))
        except Exception:
            continue

    return records
