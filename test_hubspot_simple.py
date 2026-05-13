#!/usr/bin/env python3
"""Test HubSpot API token directly without loading app config."""
import requests

token = "[REDACTED_HUBSPOT_TOKEN]"

print("=" * 60)
print("TEST 1: HubSpot Contacts API")
print("=" * 60)

try:
    resp = requests.get(
        "https://api.hubapi.com/crm/v3/objects/contacts",
        headers={"Authorization": f"Bearer {token}"},
        params={"limit": 5, "properties": "email,firstname,lastname"}
    )
    print(f"Status: {resp.status_code}")
    if resp.ok:
        data = resp.json()
        print(f"✓ Contacts: {len(data.get('results', []))} results, total={data.get('total', 'N/A')}")
        for c in data.get('results', [])[:3]:
            props = c.get('properties', {})
            print(f"  - {c['id']}: {props.get('email', 'no-email')} {props.get('firstname', '')} {props.get('lastname', '')}")
    else:
        print(f"✗ Error: {resp.text[:200]}")
except Exception as e:
    print(f"✗ Error: {e}")

print("\n" + "=" * 60)
print("TEST 2: HubSpot Orders API")
print("=" * 60)

try:
    resp = requests.get(
        "https://api.hubapi.com/crm/v3/objects/orders",
        headers={"Authorization": f"Bearer {token}"},
        params={"limit": 5}
    )
    print(f"Status: {resp.status_code}")
    if resp.ok:
        data = resp.json()
        print(f"✓ Orders: {len(data.get('results', []))} results, total={data.get('total', 'N/A')}")
        for o in data.get('results', [])[:3]:
            props = o.get('properties', {})
            print(f"  - {o['id']}: {props.get('hs_order_name', 'no-name')}")
    else:
        print(f"✗ Error: {resp.text[:200]}")
except Exception as e:
    print(f"✗ Error: {e}")

print("\n" + "=" * 60)
print("TEST 3: HubSpot Tickets API")
print("=" * 60)

try:
    resp = requests.get(
        "https://api.hubapi.com/crm/v3/objects/tickets",
        headers={"Authorization": f"Bearer {token}"},
        params={"limit": 5, "properties": "subject,hs_ticket_status"}
    )
    print(f"Status: {resp.status_code}")
    if resp.ok:
        data = resp.json()
        print(f"✓ Tickets: {len(data.get('results', []))} results, total={data.get('total', 'N/A')}")
        for t in data.get('results', [])[:3]:
            props = t.get('properties', {})
            print(f"  - {t['id']}: {props.get('subject', 'no-subject')} [{props.get('hs_ticket_status', 'no-status')}]")
    else:
        print(f"✗ Error: {resp.text[:200]}")
except Exception as e:
    print(f"✗ Error: {e}")

print("\n" + "=" * 60)
print("TEST 4: Supabase HubSpot Connections")
print("=" * 60)

supabase_url = "https://kqpwtrpihmziiswarllo.supabase.co"
supabase_key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtxcHd0cnBpaG16aWlzd2FybGxvIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NzgxODU1NiwiZXhwIjoyMDkzMzk0NTU2fQ.UH4DmwA4vFB_EdSTKkYwV2ENj4oCNqBVhEWHSSarcH8"

try:
    resp = requests.get(
        f"{supabase_url}/rest/v1/hubspot_connections?order=created_at.desc",
        headers={
            "apikey": supabase_key,
            "Authorization": f"Bearer {supabase_key}",
            "Content-Type": "application/json"
        }
    )
    print(f"Status: {resp.status_code}")
    if resp.ok:
        conns = resp.json()
        print(f"✓ Total connections: {len(conns)}")
        for c in conns:
            print(f"\n  ID: {c.get('id')}")
            print(f"  Name: {c.get('name')}")
            print(f"  Active: {c.get('is_active')}")
            print(f"  Has token: {bool(c.get('access_token'))}")
            if c.get('access_token'):
                print(f"  Token: {c['access_token'][:30]}...")
    else:
        print(f"✗ Error: {resp.text[:200]}")
except Exception as e:
    print(f"✗ Error: {e}")
