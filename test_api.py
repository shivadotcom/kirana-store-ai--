import urllib.request
import json
import uuid

def upload_file(url, filepath):
    boundary = uuid.uuid4().hex
    filename = filepath.replace('\\', '/').split('/')[-1]
    with open(filepath, 'rb') as f:
        file_bytes = f.read()

    body = (
        f'--{boundary}\r\n'
        f'Content-Disposition: form-data; name="files"; filename="{filename}"\r\n'
        f'Content-Type: application/octet-stream\r\n\r\n'
    ).encode('utf-8') + file_bytes + f'\r\n--{boundary}--\r\n'.encode('utf-8')

    req = urllib.request.Request(url, data=body, method='POST')
    req.add_header('Content-Type', f'multipart/form-data; boundary={boundary}')
    with urllib.request.urlopen(req) as r:
        return json.loads(r.read())

print("1. Uploading Shipping Bills...")
u1 = upload_file('http://127.0.0.1:8000/api/upload/shipping-bills', 'sample_data/shipping_bills_sample.csv')
print("SB upload result:", u1["count"], "records")

print("2. Uploading Bank Statements...")
u2 = upload_file('http://127.0.0.1:8000/api/upload/bank-statements', 'sample_data/bank_inward_remittances_sample.csv')
print("Bank upload result:", u2["count"], "records")

print("3. Uploading Marketplace Settlements...")
u3 = upload_file('http://127.0.0.1:8000/api/upload/settlements', 'sample_data/marketplace_settlement_sample.csv')
print("Settlement upload result:", u3["count"], "records")

print("4. Running Reconcile API...")
rec_req = urllib.request.Request('http://127.0.0.1:8000/api/reconcile', data=json.dumps({}).encode('utf-8'), method='POST')
rec_req.add_header('Content-Type', 'application/json')
with urllib.request.urlopen(rec_req) as r:
    rec_data = json.loads(r.read())

print("Reconciled Items:", len(rec_data['items']))
print("Summary:", rec_data['summary'])

print("5. Testing Excel Export...")
ex_req = urllib.request.Request('http://127.0.0.1:8000/api/export/excel', data=json.dumps(rec_data).encode('utf-8'), method='POST')
ex_req.add_header('Content-Type', 'application/json')
with urllib.request.urlopen(ex_req) as r:
    excel_bytes = r.read()
    print("Excel Export bytes:", len(excel_bytes))

print("6. Testing Bank Letter PDF...")
pdf_req = urllib.request.Request('http://127.0.0.1:8000/api/export/bank-letter/pdf', data=json.dumps(rec_data['items'][0]).encode('utf-8'), method='POST')
pdf_req.add_header('Content-Type', 'application/json')
with urllib.request.urlopen(pdf_req) as r:
    pdf_bytes = r.read()
    print("PDF Letter bytes:", len(pdf_bytes))

print("7. Testing Bank Letter DOCX...")
docx_req = urllib.request.Request('http://127.0.0.1:8000/api/export/bank-letter/docx', data=json.dumps(rec_data['items'][0]).encode('utf-8'), method='POST')
docx_req.add_header('Content-Type', 'application/json')
with urllib.request.urlopen(docx_req) as r:
    docx_bytes = r.read()
    print("DOCX Letter bytes:", len(docx_bytes))

print("\nALL 7 TESTS PASSED FLAWLESSLY!")
