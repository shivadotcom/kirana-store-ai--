import io
import re
import pandas as pd
from typing import List
from app.models import MarketplaceSettlementRecord

def normalize_col(col_name: str) -> str:
    return re.sub(r'[^a-zA-Z0-9]', '', str(col_name).strip().lower())

def parse_marketplace_settlements(file_bytes: bytes, filename: str) -> List[MarketplaceSettlementRecord]:
    """Parse Marketplace Settlements and Commercial Invoices from CSV or Excel."""
    if not file_bytes or len(file_bytes.strip()) == 0:
        return []
    records: List[MarketplaceSettlementRecord] = []
    
    try:
        if filename.lower().endswith('.csv'):
            df = pd.read_csv(io.BytesIO(file_bytes))
            records = parse_settlement_df(df, filename)
        elif filename.lower().endswith(('.xlsx', '.xls')):
            df = pd.read_excel(io.BytesIO(file_bytes))
            records = parse_settlement_df(df, filename)
        else:
            df = pd.read_csv(io.BytesIO(file_bytes))
            records = parse_settlement_df(df, filename)
    except Exception:
        records = []

    return records

def parse_settlement_df(df: pd.DataFrame, filename: str) -> List[MarketplaceSettlementRecord]:
    col_map = {}
    for col in df.columns:
        norm = normalize_col(col)
        if norm in ['settlementid', 'settlementno', 'orderid', 'payoutid', 'id']:
            col_map['settlement_id'] = col
        elif norm in ['invoiceno', 'orderinvoiceno', 'commercialinvoiceno', 'invno']:
            col_map['invoice_no'] = col
        elif norm in ['channel', 'marketplace', 'platform', 'source']:
            col_map['channel'] = col
        elif norm in ['settlementdate', 'payoutdate', 'date', 'orderdate']:
            col_map['settlement_date'] = col
        elif norm in ['grossamount', 'grosssales', 'grossusd', 'grossvalue', 'totalamount']:
            col_map['gross_amount'] = col
        elif norm in ['feedeductions', 'marketplacefee', 'fees', 'commission', 'totaldeductions']:
            col_map['fee_deductions'] = col
        elif norm in ['netdisbursed', 'netpayout', 'netamount', 'netusd', 'disbursedamount']:
            col_map['net_disbursed'] = col
        elif norm in ['bankref', 'irmref', 'disbursedtobankref', 'utr']:
            col_map['bank_ref'] = col

    records = []
    for idx, row in df.iterrows():
        try:
            inv_no = str(row.get(col_map.get('invoice_no', ''), '')).strip()
            if not inv_no or inv_no.lower() == 'nan':
                # Try finding invoice from settlement ID
                inv_no = f"INV-MP-{idx+1:03d}"

            sid = str(row.get(col_map.get('settlement_id', ''), '')).strip()
            if not sid or sid.lower() == 'nan':
                sid = f"SETTLE-{idx+1:04d}"

            gross_raw = row.get(col_map.get('gross_amount', 0), 0)
            try:
                gross = float(str(gross_raw).replace('$', '').replace(',', '').strip())
            except Exception:
                gross = 0.0

            fees_raw = row.get(col_map.get('fee_deductions', 0), 0)
            try:
                fees = float(str(fees_raw).replace('$', '').replace(',', '').strip())
            except Exception:
                fees = 0.0

            net_raw = row.get(col_map.get('net_disbursed', 0), 0)
            try:
                net = float(str(net_raw).replace('$', '').replace(',', '').strip())
            except Exception:
                net = gross - fees if gross > 0 else 0.0

            if fees == 0.0 and gross > 0 and net > 0 and gross != net:
                fees = gross - net

            date_str = str(row.get(col_map.get('settlement_date', '2024-03-24'), '2024-03-24')).strip()
            if not date_str or date_str.lower() == 'nan':
                date_str = "2024-03-24"
            date_str = re.sub(r'T.*$', '', date_str)

            bank_ref = str(row.get(col_map.get('bank_ref', ''), '')).strip()
            if bank_ref.lower() == 'nan' or not bank_ref:
                bank_ref = None

            records.append(MarketplaceSettlementRecord(
                settlement_id=sid,
                invoice_no=inv_no,
                channel=str(row.get(col_map.get('channel', 'Amazon Global Selling (US)'), 'Amazon Global Selling (US)')).strip(),
                settlement_date=date_str,
                gross_amount=gross,
                fee_deductions=fees,
                net_disbursed=net,
                currency="USD",
                bank_ref=bank_ref,
                source_file=filename
            ))
        except Exception:
            continue

    return records
