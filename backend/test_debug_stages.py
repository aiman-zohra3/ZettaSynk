"""Debug stage counts"""
import sys, os, json
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, '.')

from app.services.odoo_service import get_odoo_service

client = get_odoo_service().client
print(f'UID: {client.uid}')

# Check stages
stages = client.search_read('crm.stage', [], fields=['name', 'sequence'])
print(f'\nStages: {json.dumps(stages, indent=2)}')

# Count per stage
for s in stages:
    count = client.search_count('crm.lead', [('stage_id', '=', s['id'])])
    print(f'  Stage {s["id"]} ({s["name"]}): {count} leads')

# Check total
total = client.search_count('crm.lead', [])
print(f'\nTotal leads: {total}')

# Check some leads to see stage_id format
sample = client.search_read('crm.lead', [], fields=['name', 'stage_id'], limit=5)
print('\nSample leads:')
for l in sample:
    print(f'  {l["id"]}: {l["name"]} -> stage: {l["stage_id"]}')
