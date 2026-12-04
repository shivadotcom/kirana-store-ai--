import json
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)
res = client.get('/api/dashboard/overview')
print('Status code:', res.status_code)
assert res.status_code == 200, f"Expected 200, got {res.status_code}"
data = res.json()
print('KPIs:', json.dumps(data['executive_kpis'], indent=2))
print('Accuracy Strip:', json.dumps(data['accuracy_strip'], indent=2))
print('Priority Queue Count:', len(data['priority_queue']))
print('Top 5 Priority Items:')
for it in data['priority_queue'][:5]:
    print(f" - [{it['priority']}] {it['module']} {it['doc_number']}: INR {it['amount_inr']:,.2f} -> {it['recommended_action']}")
print('ALL CHECKS PASSED!')
