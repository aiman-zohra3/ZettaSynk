#!/usr/bin/env python3
"""Test HubSpot API token and Supabase connections."""
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))

# Load env
from dotenv import load_dotenv
load_dotenv('backend/.env')

# Test 1: Direct HubSpot API call
print("=" * 60)
print("TEST 1: Direct HubSpot API call with token")
print("=" * 60)

token = "[REDACTED_HUBSPOT_TOKEN]"

try:
    from hubspot import HubSpot
    client = HubSpot(access_token=token)
    
    # Test contacts
    print("\nFetching contacts...")
    contacts = client.crm.contacts.basic_api.get_page(limit=5)
    print(f"✓ Contacts: {len(contacts.results)} results, total={getattr(contacts, 'total', 'N/A')}")
    for c in contacts.results[:3]:
        print(f"  - {c.id}: {c.properties.get('email', 'no-email')} {c.properties.get('firstname', '')} {c.properties.get('lastname', '')}")
    
    # Test orders
    print("\nFetching orders...")
    orders = client.crm.orders.basic_api.get_page(limit=5)
    print(f"✓ Orders: {len(orders.results)} results, total={getattr(orders, 'total', 'N/A')}")
    for o in orders.results[:3]:
        print(f"  - {o.id}: {o.properties.get('hs_order_name', 'no-name')}")
    
    # Test tickets
    print("\nFetching tickets...")
    tickets = client.crm.tickets.basic_api.get_page(limit=5)
    print(f"✓ Tickets: {len(tickets.results)} results, total={getattr(tickets, 'total', 'N/A')}")
    for t in tickets.results[:3]:
        print(f"  - {t.id}: {t.properties.get('subject', 'no-subject')}")
    
    print("\n✓ HubSpot token is VALID!")
    
except Exception as e:
    print(f"✗ HubSpot API error: {e}")

# Test 2: Check Supabase connections
print("\n" + "=" * 60)
print("TEST 2: Supabase HubSpot connections")
print("=" * 60)

try:
    from app.services.hubspot_connections import list_connections, get_active_tokens
    
    conns = list_connections()
    print(f"\nTotal connections in Supabase: {len(conns)}")
    
    for c in conns:
        print(f"\n  ID: {c.get('id')}")
        print(f"  Name: {c.get('name')}")
        print(f"  Active: {c.get('is_active')}")
        print(f"  Has token: {bool(c.get('access_token'))}")
        if c.get('access_token'):
            print(f"  Token preview: {c['access_token'][:20]}...")
    
    tokens = get_active_tokens()
    print(f"\nActive tokens: {len(tokens)}")
    
except Exception as e:
    print(f"✗ Supabase error: {e}")

# Test 3: Check service pool
print("\n" + "=" * 60)
print("TEST 3: HubSpot service connection pool")
print("=" * 60)

try:
    from app.services.hubspot_service import get_hubspot_clients, force_refresh_pool
    
    force_refresh_pool()
    clients = get_hubspot_clients()
    print(f"\nAvailable clients: {len(clients)}")
    for client, label in clients:
        print(f"  - {label}")
    
except Exception as e:
    print(f"✗ Service error: {e}")
