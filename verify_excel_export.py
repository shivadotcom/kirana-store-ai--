import io
import urllib.request
import json
from openpyxl import load_workbook

BASE_URL = "http://127.0.0.1:8000"

print("=" * 80)
print("INSTITUTIONAL EXCEL (.XLSX) AUDIT & VERIFICATION")
print("=" * 80)

# 1. Populate session with full reconciliation data
print("\n1. Populating test dataset...")
req1 = urllib.request.Request(f"{BASE_URL}/api/load-sample-data", data=b'', method='POST')
with urllib.request.urlopen(req1) as r:
    edpms_res = json.loads(r.read())
print(f"   - EDPMS: {len(edpms_res['items'])} Shipping Bills loaded")

req2 = urllib.request.Request(f"{BASE_URL}/api/load-idpms-sample-data", data=b'', method='POST')
with urllib.request.urlopen(req2) as r:
    idpms_res = json.loads(r.read())
print(f"   - IDPMS: {len(idpms_res['items'])} Bills of Entry loaded")

req3 = urllib.request.Request(f"{BASE_URL}/api/load-ebrc-sample-data", data=b'', method='POST')
with urllib.request.urlopen(req3) as r:
    ebrc_res = json.loads(r.read())
print(f"   - e-BRC: {len(ebrc_res['items'])} e-BRC audit items loaded")

# 2. Download Master Excel
print("\n2. Downloading Master Excel via /api/export/excel...")
req_export = urllib.request.Request(
    f"{BASE_URL}/api/export/excel",
    data=json.dumps({"items": edpms_res["items"], "summary": edpms_res["summary"]}).encode('utf-8'),
    headers={"Content-Type": "application/json"},
    method='POST'
)
with urllib.request.urlopen(req_export) as r:
    excel_bytes = r.read()

print(f"   - Received {len(excel_bytes):,} bytes of .xlsx data")

# 3. Inspect Workbook with openpyxl
wb = load_workbook(io.BytesIO(excel_bytes))
print(f"\n3. Workbook Tabs Detected ({len(wb.sheetnames)} sheets):")
for s in wb.sheetnames:
    print(f"   * '{s}'")

expected_sheets = [
    "Executive Summary",
    "Reg 4(2) Waiver (<= ₹10L)",
    "AD Bank Closure (> ₹10L)",
    "Pending e-BRC Audit"
]
for exp in expected_sheets:
    assert exp in wb.sheetnames, f"Missing sheet: {exp}"
print("   -> All 4 institutional tabs present!")

# 4. Detailed Tab Inspections
print("\n4. Programmatic Cell-Level Auditing:")

# TAB 1: Executive Summary
ws1 = wb["Executive Summary"]
print(f"\n   [Tab 1: {ws1.title}]")
print(f"   - Freeze Panes: {ws1.freeze_panes}")
print(f"   - Page Orientation: {ws1.page_setup.orientation}")
assert ws1.freeze_panes == "A6"
assert ws1.page_setup.orientation == "landscape"
# Check monetary values
k4_inr = ws1.cell(row=9, column=6)  # K-04 Reg 4(2) INR
print(f"   - K-04 Reg 4(2) INR: Value={k4_inr.value} (Type={type(k4_inr.value).__name__}), Format='{k4_inr.number_format}'")
assert isinstance(k4_inr.value, (int, float)), "Must be a true numeric float"
assert "4009" in k4_inr.number_format or "₹" in k4_inr.number_format

# TAB 2: Reg 4(2) Waiver (<= ₹10L)
ws2 = wb["Reg 4(2) Waiver (<= ₹10L)"]
print(f"\n   [Tab 2: {ws2.title}]")
print(f"   - Freeze Panes: {ws2.freeze_panes}")
print(f"   - AutoFilter: {ws2.auto_filter.ref}")
assert ws2.freeze_panes == "A6"
assert ws2.auto_filter.ref is not None

# Inspect Row 6 (Data Row)
fob_val = ws2.cell(row=6, column=8)
inr_val = ws2.cell(row=6, column=10)
pct_val = ws2.cell(row=6, column=12)
print(f"   - Row 6 FOB USD: Value={fob_val.value} ({type(fob_val.value).__name__}), Format='{fob_val.number_format}'")
print(f"   - Row 6 INR Value: Value={inr_val.value} ({type(inr_val.value).__name__}), Format='{inr_val.number_format}'")
print(f"   - Row 6 Variance %: Value={pct_val.value} ({type(pct_val.value).__name__}), Format='{pct_val.number_format}'")
assert isinstance(fob_val.value, (int, float)), "FOB must be float"
assert isinstance(inr_val.value, (int, float)), "INR must be float"
assert isinstance(pct_val.value, (int, float)), "Variance must be float"
assert "$" in fob_val.number_format
assert "4009" in inr_val.number_format or "₹" in inr_val.number_format
assert "%" in pct_val.number_format

# Inspect Total Row
last_row2 = ws2.max_row
sum_fob = ws2.cell(row=last_row2, column=8).value
sum_inr = ws2.cell(row=last_row2, column=10).value
print(f"   - Total Row (Row {last_row2}):")
print(f"     * FOB Total: {sum_fob} (Format: '{ws2.cell(row=last_row2, column=8).number_format}')")
print(f"     * INR Total: {sum_inr} (Format: '{ws2.cell(row=last_row2, column=10).number_format}')")
assert str(sum_fob).startswith("=SUM("), "Must be live =SUM formula"
assert str(sum_inr).startswith("=SUM("), "Must be live =SUM formula"

# TAB 3: AD Bank Closure (> ₹10L)
ws3 = wb["AD Bank Closure (> ₹10L)"]
print(f"\n   [Tab 3: {ws3.title}]")
last_row3 = ws3.max_row
sum3_inr = ws3.cell(row=last_row3, column=9).value
print(f"   - Total Row (Row {last_row3}): INR Total={sum3_inr}")
assert str(sum3_inr).startswith("=SUM("), "Must be live =SUM formula"

# TAB 4: Pending e-BRC Audit
ws4 = wb["Pending e-BRC Audit"]
print(f"\n   [Tab 4: {ws4.title}]")
last_row4 = ws4.max_row
sum4_fob = ws4.cell(row=last_row4, column=6).value
sum4_inr = ws4.cell(row=last_row4, column=8).value
print(f"   - Total Row (Row {last_row4}): FOB Total={sum4_fob}, INR Total={sum4_inr}")
assert str(sum4_fob).startswith("=SUM("), "Must be live =SUM formula"
assert str(sum4_inr).startswith("=SUM("), "Must be live =SUM formula"

# Check Column Widths across all sheets
print("\n5. Column Widths Audit (Zero Truncation / Minimum 14):")
for ws in [ws1, ws2, ws3, ws4]:
    for col_letter, dim in ws.column_dimensions.items():
        assert dim.width >= 14, f"Sheet {ws.title} Column {col_letter} width {dim.width} < 14"
print("   -> All column widths >= 14 (auto-calculated with +5 padding, zero ### errors).")

print("\n" + "=" * 80)
print(">>> ALL INSTITUTIONAL EXCEL AUDIT CRITERIA PASSED 100%! <<<")
print("=" * 80)
