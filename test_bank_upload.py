import urllib.request
import uuid
import json

boundary = f"----WebKitFormBoundary{uuid.uuid4().hex}"
with open("sample_data/hdfc_open_bills_dump.csv", "rb") as f:
    file_bytes = f.read()

body = (
    f"--{boundary}\r\n"
    f'Content-Disposition: form-data; name="files"; filename="hdfc_open_bills_dump.csv"\r\n'
    f"Content-Type: text/csv\r\n\r\n"
).encode() + file_bytes + f"\r\n--{boundary}--\r\n".encode()

req = urllib.request.Request(
    "http://127.0.0.1:8000/api/upload/bank-outstanding-statement",
    data=body,
    headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
    method="POST"
)

with urllib.request.urlopen(req) as r:
    data = json.loads(r.read().decode())
    print("Upload response:", json.dumps(data, indent=2))
    assert data["success"] is True
    assert data["edpms_count"] == 7
    print("VERIFICATION SUCCESS: Endpoint mapped HDFC dump correctly!")
