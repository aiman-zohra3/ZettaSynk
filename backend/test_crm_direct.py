"""Direct Odoo CRM test - bypass FastAPI to debug XML-RPC performance"""
import sys, os, time, json
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, '.')

from app.services.odoo_service import get_odoo_service

odoo = get_odoo_service()
client = odoo.client
print(f"Connected to Odoo. UID: {client.uid}")

# Test 1: Contacts
print("\n=== TEST 1: Contacts (limit=3) ===")
t0 = time.time()
contacts = client.search_read('res.partner', [], fields=['name', 'email', 'phone'], limit=3)
print(f"⏱️  {time.time()-t0:.1f}s - {len(contacts)} contacts")
print(json.dumps(contacts, indent=2, default=str)[:500])

# Test 2: Contact count
print("\n=== TEST 2: Contact count ===")
t0 = time.time()
count = client.search_count('res.partner', [])
print(f"⏱️  {time.time()-t0:.1f}s - {count} contacts")

# Test 3: Leads (limit=3)
print("\n=== TEST 3: Leads (limit=3) ===")
t0 = time.time()
leads = client.search_read('crm.lead', [], fields=['name', 'contact_name', 'stage_id', 'expected_revenue'], limit=3)
print(f"⏱️  {time.time()-t0:.1f}s - {len(leads)} leads")
print(json.dumps(leads, indent=2, default=str)[:500])

# Test 4: Lead count
print("\n=== TEST 4: Lead count ===")
t0 = time.time()
count = client.search_count('crm.lead', [])
print(f"⏱️  {time.time()-t0:.1f}s - {count} leads")

# Test 5: Stages
print("\n=== TEST 5: Stages ===")
t0 = time.time()
stages = client.search_read('crm.stage', [], fields=['name', 'sequence'])
print(f"⏱️  {time.time()-t0:.1f}s - {len(stages)} stages")
print(json.dumps(stages, indent=2, default=str)[:500])

# Test 6: read_group
print("\n=== TEST 6: read_group ===")
t0 = time.time()
try:
    grouped = client._execute('crm.lead', 'read_group', [], ['stage_id', 'expected_revenue'], ['stage_id'])
    print(f"⏱️  {time.time()-t0:.1f}s")
    print(json.dumps(grouped, indent=2, default=str)[:800])
except Exception as e:
    print(f"⏱️  {time.time()-t0:.1f}s - ERROR: {e}")

print("\n\n✅ All direct tests completed!")
