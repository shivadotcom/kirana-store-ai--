import urllib.request
import json

base = "http://127.0.0.1:8000"

# 1. Health
print("Testing /api/health...")
with urllib.request.urlopen(f"{base}/api/health") as r:
    data = json.loads(r.read())
    print("Health:", data)

# 2. EDPMS Load & Reconcile
print("\nTesting /api/load-sample-data (EDPMS)...")
req = urllib.request.Request(f"{base}/api/load-sample-data", data=b'', method='POST')
with urllib.request.urlopen(req) as r:
    edpms = json.loads(r.read())
    print(f"EDPMS: {len(edpms['items'])} SBs, FOB: ${edpms['summary']['total_fob_usd']}, Approaching: {edpms['summary']['approaching_count']}, Overdue: {edpms['summary']['overdue_count']}, Quarterly Eligible: {edpms['summary']['quarterly_eligible_count']}")

# 3. IDPMS Load & Reconcile
print("\nTesting /api/load-idpms-sample-data (IDPMS)...")
req = urllib.request.Request(f"{base}/api/load-idpms-sample-data", data=b'', method='POST')
with urllib.request.urlopen(req) as r:
    idpms = json.loads(r.read())
    print(f"IDPMS: {len(idpms['items'])} BoEs, CIF: ${idpms['summary']['total_cif_usd']}, Matched: {idpms['summary']['matched_count']}, Service Exempt: {idpms['summary']['service_exempt_count']}, Quarterly Eligible: {idpms['summary']['quarterly_eligible_count']}")

# 4. e-BRC Load & Audit
print("\nTesting /api/load-ebrc-sample-data (e-BRC)...")
req = urllib.request.Request(f"{base}/api/load-ebrc-sample-data", data=b'', method='POST')
with urllib.request.urlopen(req) as r:
    ebrc = json.loads(r.read())
    print(f"e-BRC: Audited {ebrc['total_closed_sbs']} SBs, Generated: {ebrc['ebrc_generated_count']}, Pending: {ebrc['ebrc_pending_count']}, Blocked Incentives: INR {ebrc['blocked_incentives_est_inr']:,.2f}")

# 5. Master 2026 Compliance Summary
print("\nTesting /api/compliance/summary...")
with urllib.request.urlopen(f"{base}/api/compliance/summary") as r:
    comp = json.loads(r.read())
    print("2026 Compliance:", comp)

# 6. Test Downloads
print("\nTesting New Compliance Downloads...")
# Reg 4(2) PDF
with urllib.request.urlopen(urllib.request.Request(f"{base}/api/export/quarterly-self-declaration/pdf", data=b'', method='POST')) as r:
    pdf_bytes = r.read()
    print("Quarterly Self-Declaration PDF:", len(pdf_bytes), "bytes")

# Reg 4(2) Excel
with urllib.request.urlopen(urllib.request.Request(f"{base}/api/export/quarterly-self-declaration/excel", data=b'', method='POST')) as r:
    xlsx_bytes = r.read()
    print("Quarterly Self-Declaration Excel:", len(xlsx_bytes), "bytes")

# IDPMS Closure Dossier
with urllib.request.urlopen(urllib.request.Request(f"{base}/api/export/idpms/excel", data=json.dumps(idpms).encode('utf-8'), method='POST', headers={'Content-Type': 'application/json'})) as r:
    idpms_xlsx = r.read()
    print("IDPMS BoE Closure Excel:", len(idpms_xlsx), "bytes")

# Missing e-BRC Escalation Sheet
with urllib.request.urlopen(urllib.request.Request(f"{base}/api/export/missing-ebrc/excel", data=json.dumps(ebrc).encode('utf-8'), method='POST', headers={'Content-Type': 'application/json'})) as r:
    ebrc_xlsx = r.read()
    print("Missing e-BRC Escalation Excel:", len(ebrc_xlsx), "bytes")

print("\n>>> ALL 2026 BACKEND APIS PASSED PERFECTLY! <<<")
