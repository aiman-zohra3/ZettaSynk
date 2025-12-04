#!/usr/bin/env python3
import xmlrpc.client
import os
from dotenv import load_dotenv

load_dotenv()

# Odoo credentials
url = os.getenv("ODOO_URL", "https://zettasynk1.odoo.com")
db = os.getenv("ODOO_DB", "zettasynk1")
username = os.getenv("ODOO_USERNAME", "abdulr.mehmood786@gmail.com")
password = os.getenv("ODOO_PASSWORD")  # API key

# Create connections
common = xmlrpc.client.ServerProxy(f'{url}/xmlrpc/2/common')
models = xmlrpc.client.ServerProxy(f'{url}/xmlrpc/2/object')

# Authenticate
uid = common.authenticate(db, username, password, {})
print(f"Authenticated with UID: {uid}")

# Test 1: Search for IDs
print("\n=== Test 1: Search for blog post IDs ===")
try:
    ids = models.execute_kw(db, uid, password, 'blog.post', 'search', [[]], {'limit': 3})
    print(f"Found IDs: {ids}")
except Exception as e:
    print(f"Error: {e}")

# Test 2: Read those IDs
if 'ids' in locals() and ids:
    print("\n=== Test 2: Read blog posts ===")
    try:
        records = models.execute_kw(db, uid, password, 'blog.post', 'read', [ids], {'fields': ['id', 'name', 'display_name']})
        print(f"Records: {records}")
    except Exception as e:
        print(f"Error: {e}")

# Test 3: search_read
print("\n=== Test 3: search_read blog posts ===")
try:
    records = models.execute_kw(db, uid, password, 'blog.post', 'search_read', [[]], {'fields': ['id', 'name', 'display_name'], 'limit': 3})
    print(f"Records count: {len(records)}")
    if records:
        print(f"First record: {records[0]}")
except Exception as e:
    print(f"Error: {e}")
