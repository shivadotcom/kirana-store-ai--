import io
import re
import datetime
from typing import List, Dict, Any, Tuple, Optional
import pandas as pd
from app.models import ShippingBillRecord, ImportBillOfEntryRecord

def normalize_col(col_name: str) -> str:
    """Normalize column header for fuzzy dictionary matching."""
    return re.sub(r'[^a-zA-Z0-9]', '', str(col_name).strip().lower())

def clean_amount(val: Any) -> float:
    """Extract clean float from currency strings with commas, symbols, or negative signs."""
    if val is None or pd.isna(val):
        return 0.0
    s = str(val).strip()
    s = re.sub(r'[$₹€£,\s]', '', s)
    try:
        return float(s)
    except Exception:
        return 0.0

def parse_date_value(val: Any) -> str:
    """Normalize varied date inputs (Excel timestamps, DD/MM/YYYY, YYYY-MM-DD, etc.) to YYYY-MM-DD."""
    if val is None or pd.isna(val):
        return datetime.date.today().strftime('%Y-%m-%d')
    
    if isinstance(val, (datetime.date, datetime.datetime, pd.Timestamp)):
        return val.strftime('%Y-%m-%d')
    
    s = str(val).strip()
    s = re.sub(r'T.*$', '', s)  # strip time portion
    
    for fmt in ('%Y-%m-%d', '%d/%m/%Y', '%d-%m-%Y', '%d-%b-%Y', '%d/%m/%y', '%d-%m-%y', '%Y/%m/%d'):
        try:
            return datetime.datetime.strptime(s, fmt).strftime('%Y-%m-%d')
        except Exception:
            continue
    
    # If date is like 20260810
    if re.match(r'^\d{8}$', s):
        try:
            return f"{s[:4]}-{s[4:6]}-{s[6:8]}"
        except Exception:
            pass
            
    return datetime.date.today().strftime('%Y-%m-%d')

def detect_bank_institution(df: pd.DataFrame, filename: str) -> str:
    """Detect whether the statement originated from HDFC, IndusInd, ICICI, SBI or generic AD Bank."""
    fn_lower = filename.lower()
    if 'hdfc' in fn_lower:
        return 'HDFC Bank Ltd'
    if 'indusind' in fn_lower:
        return 'IndusInd Bank'
    if 'icici' in fn_lower:
        return 'ICICI Bank Ltd'
    if 'sbi' in fn_lower or 'state bank' in fn_lower:
        return 'State Bank of India'
    
    # Search dataframe content
    for col in df.columns:
        if any(term in str(col).lower() for term in ['bank', 'institution']):
            first_val = str(df[col].dropna().iloc[0] if len(df[col].dropna()) > 0 else '').lower()
            if 'hdfc' in first_val:
                return 'HDFC Bank Ltd'
            if 'indusind' in first_val:
                return 'IndusInd Bank'
            if 'icici' in first_val:
                return 'ICICI Bank Ltd'
            if 'sbi' in first_val:
                return 'State Bank of India'
                
    return 'Authorized Dealer Category-I Bank'

def map_bank_columns(columns: List[str]) -> Dict[str, str]:
    """
    Intelligently map common AD bank column headers (HDFC, IndusInd, ICICI, SBI)
    to standardized internal schema attributes.
    """
    col_map: Dict[str, str] = {}
    
    for col in columns:
        norm = normalize_col(col)
        
        # 1. Document Number (SB No / BoE No)
        if norm in [
            'sbno', 'sbnumber', 'shippingbillno', 'shippingbillnumber', 'sbnum',
            'sbnoe', 'sb', 'exportbillno', 'shippingbill'
        ]:
            col_map['sb_number'] = col
        elif norm in [
            'boeno', 'boenumber', 'billofentryno', 'billofentrynumber', 'boenum',
            'boe', 'importbillno', 'billofentry'
        ]:
            col_map['boe_number'] = col
        elif norm in [
            'sbboeno', 'sbboenumber', 'sbboe', 'docno', 'docnumber', 'documentno',
            'documentnumber', 'billno', 'billnumber', 'docref', 'referenceno'
        ]:
            col_map['doc_number'] = col
            
        # 2. Document Date (SB Date / BoE Date)
        if norm in ['sbdate', 'shippingbilldate', 'leodate', 'letexportdate', 'sbfilingdate']:
            col_map['sb_date'] = col
        elif norm in ['boedate', 'billofentrydate', 'oocdate', 'outofchargedate', 'boefilingdate']:
            col_map['boe_date'] = col
        elif norm in ['sbboedate', 'docdate', 'documentdate', 'filingdate', 'billdate', 'date']:
            col_map['doc_date'] = col
            
        # 3. AD Code
        if norm in [
            'adcode', 'ad_code', 'bankadcode', 'bankcode', 'authorizeddealercode',
            'adbranchcode', 'adbranch', 'adcd', 'adnumber', 'bankad'
        ]:
            col_map['ad_code'] = col
            
        # 4. Port Code
        if norm in [
            'portcode', 'port_code', 'port', 'customsport', 'customsportcode',
            'portofloading', 'portofdischarge', 'portofexport', 'portofimport', 'portname'
        ]:
            col_map['port_code'] = col
            
        # 5. Pending Amount
        if norm in [
            'pendingamount', 'outstandingamount', 'pendingbalance', 'balanceamount',
            'billamount', 'fobamount', 'cifamount', 'cifvalue', 'fobvalue',
            'invoiceamount', 'invoicevalue', 'amountpending', 'openamount',
            'outstandingfcy', 'unrealizedamount', 'unadjustedamount', 'pendingfcy',
            'pendingvalue', 'amount', 'balance', 'openbalance'
        ]:
            col_map['pending_amount'] = col
            
        # 6. Currency
        if norm in [
            'currency', 'curr', 'cur', 'ccy', 'fcy', 'billcurrency',
            'invoicecurrency', 'currcd', 'currcode'
        ]:
            col_map['currency'] = col
            
        # 7. Realization Due Date
        if norm in [
            'realizationduedate', 'duedate', 'targetdate', 'maturitydate',
            'paymentduedate', 'rbiduedate', 'realisationduedate',
            'duedateofrealization', 'statutoryduedate', 'cutoffdate',
            'due_date', 'realizationdate', 'settlementduedate'
        ]:
            col_map['realization_due_date'] = col
            
        # 8. Document Type / Module (Optional)
        if norm in ['doctype', 'documenttype', 'module', 'type', 'tradetype', 'transactiontype', 'category', 'flow']:
            col_map['doc_type'] = col
            
        # 9. Invoice No (Optional)
        if norm in ['invoiceno', 'invoicenumber', 'invno', 'commercialinvoiceno', 'invoiceref']:
            col_map['invoice_no'] = col
            
        # 10. Customer / Party Name (Optional)
        if norm in ['customername', 'partyname', 'exportername', 'importername', 'clientname', 'entityname', 'buyername', 'suppliername']:
            col_map['party_name'] = col
            
        # 11. IEC (Optional)
        if norm in ['iec', 'ieccode', 'iecno']:
            col_map['iec'] = col

    return col_map

def parse_bank_outstanding_statement(
    file_bytes: bytes,
    filename: str
) -> Dict[str, Any]:
    """
    Parses monthly AD Bank outstanding EDPMS / IDPMS statement (Excel/CSV)
    and maps common bank column headers to EDPMS ShippingBills and IDPMS Bills of Entry.
    """
    if not file_bytes or len(file_bytes.strip()) == 0:
        return {
            "shipping_bills": [],
            "import_boes": [],
            "bank_name": "AD Bank",
            "mapped_columns": {},
            "raw_rows_count": 0
        }
    
    # Load DataFrame
    try:
        if filename.lower().endswith(('.xlsx', '.xls')):
            df = pd.read_excel(io.BytesIO(file_bytes))
        else:
            try:
                df = pd.read_csv(io.BytesIO(file_bytes), encoding='utf-8')
            except UnicodeDecodeError:
                df = pd.read_csv(io.BytesIO(file_bytes), encoding='latin-1')
    except Exception as e:
        raise ValueError(f"Could not read bank statement file '{filename}': {str(e)}")
        
    if df.empty:
        return {
            "shipping_bills": [],
            "import_boes": [],
            "bank_name": "AD Bank",
            "mapped_columns": {},
            "raw_rows_count": 0
        }

    detected_bank = detect_bank_institution(df, filename)
    col_map = map_bank_columns([str(c) for c in df.columns])
    
    shipping_bills: List[ShippingBillRecord] = []
    import_boes: List[ImportBillOfEntryRecord] = []
    
    for _, row in df.iterrows():
        # Determine whether row is EDPMS (Export) or IDPMS (Import)
        doc_type_val = str(row.get(col_map.get('doc_type', ''), '')).strip().upper()
        
        # Check specific columns first
        has_boe_col = 'boe_number' in col_map
        has_sb_col = 'sb_number' in col_map
        
        is_import = False
        if 'IDPMS' in doc_type_val or 'IMPORT' in doc_type_val or 'BOE' in doc_type_val:
            is_import = True
        elif has_boe_col and not has_sb_col:
            is_import = True
        elif 'import' in filename.lower() or 'idpms' in filename.lower():
            is_import = True
            
        # Document identifier
        doc_num = ""
        if is_import and has_boe_col:
            doc_num = str(row.get(col_map['boe_number'], '')).strip()
        elif not is_import and has_sb_col:
            doc_num = str(row.get(col_map['sb_number'], '')).strip()
            
        if not doc_num or doc_num.lower() == 'nan':
            # Try generic doc number
            if 'doc_number' in col_map:
                doc_num = str(row.get(col_map['doc_number'], '')).strip()
            elif 'sb_number' in col_map:
                doc_num = str(row.get(col_map['sb_number'], '')).strip()
            elif 'boe_number' in col_map:
                doc_num = str(row.get(col_map['boe_number'], '')).strip()
                
        if not doc_num or doc_num.lower() == 'nan':
            continue

        # Clean document number (remove decimal points if pandas read integer as float)
        doc_num = re.sub(r'\.0$', '', doc_num)

        # Dates
        doc_date = ""
        if is_import and 'boe_date' in col_map:
            doc_date = parse_date_value(row.get(col_map['boe_date']))
        elif not is_import and 'sb_date' in col_map:
            doc_date = parse_date_value(row.get(col_map['sb_date']))
        elif 'doc_date' in col_map:
            doc_date = parse_date_value(row.get(col_map['doc_date']))
        else:
            doc_date = datetime.date.today().strftime('%Y-%m-%d')

        due_date = ""
        if 'realization_due_date' in col_map:
            due_date = parse_date_value(row.get(col_map['realization_due_date']))
            
        # AD Code & Port Code
        ad_code = str(row.get(col_map.get('ad_code', ''), '0510008')).strip()
        if not ad_code or ad_code.lower() == 'nan':
            ad_code = "0510008"
        ad_code = re.sub(r'\.0$', '', ad_code)

        port_code = str(row.get(col_map.get('port_code', ''), 'INNSA1')).strip().upper()
        if not port_code or port_code.lower() == 'nan':
            port_code = "INNSA1"
            
        # Pending Amount
        raw_amount = row.get(col_map.get('pending_amount', 0), 0)
        pending_amount = clean_amount(raw_amount)
        if pending_amount <= 0:
            continue

        # Currency
        currency = str(row.get(col_map.get('currency', 'USD'), 'USD')).strip().upper()
        if not currency or currency.lower() == 'nan':
            currency = 'USD'
            
        # Invoice No
        inv_no = str(row.get(col_map.get('invoice_no', ''), '')).strip()
        if not inv_no or inv_no.lower() == 'nan':
            prefix = "INV-BOE" if is_import else "INV-SB"
            inv_no = f"{prefix}-{doc_num}"

        # Party / Customer name
        party_name = str(row.get(col_map.get('party_name', ''), '')).strip()
        if not party_name or party_name.lower() == 'nan':
            party_name = "GLOBAL OVERSEAS PARTNER" if not is_import else "OVERSEAS SUPPLIER CORP"

        # IEC
        iec = str(row.get(col_map.get('iec', '0319482012'), '0319482012')).strip()
        if not iec or iec.lower() == 'nan':
            iec = "0319482012"

        # Exchange rate estimation
        rate = 1.0 if currency == 'INR' else 83.30
        inr_val = pending_amount * rate

        if is_import:
            import_boes.append(ImportBillOfEntryRecord(
                boe_number=doc_num,
                boe_date=doc_date,
                port_code=port_code,
                iec=iec,
                importer_name="ACME EXPORTS INDIA PVT LTD",
                supplier_name=party_name,
                invoice_no=inv_no,
                invoice_date=doc_date,
                currency=currency,
                cif_value=pending_amount,
                cif_inr=inr_val,
                importer_type="Company",
                import_type="Goods",
                source_file=f"{detected_bank} Dump: {filename}"
            ))
        else:
            shipping_bills.append(ShippingBillRecord(
                sb_number=doc_num,
                sb_date=doc_date,
                port_code=port_code,
                iec=iec,
                exporter_name="ACME EXPORTS INDIA PVT LTD",
                buyer_name=party_name,
                invoice_no=inv_no,
                invoice_date=doc_date,
                currency=currency,
                fob_amount=pending_amount,
                source_file=f"{detected_bank} Dump: {filename}"
            ))

    return {
        "shipping_bills": shipping_bills,
        "import_boes": import_boes,
        "bank_name": detected_bank,
        "mapped_columns": col_map,
        "raw_rows_count": len(df)
    }
