import os
from dotenv import load_dotenv

load_dotenv()

from app.services.odoo_service import OdooService

print("Creating OdooService...")
service = OdooService()
client = service.client

if not client:
    print("ERROR: Client not initialized!")
    exit(1)

print(f"Client initialized. UID: {client.uid}")

print("\n=== Testing client.search_read ===")
try:
    records = client.search_read('blog.post', [], fields=['id', 'display_name'], limit=2)
    print(f"SUCCESS! Got {len(records)} records")
    if records:
        print(f"First record: {records[0]}")
except Exception as e:
    print(f"ERROR: {e}")
    import traceback
    traceback.print_exc()
