#!/usr/bin/env python3
"""Sample Data Seeding Script - HubSpot Contacts"""
import sys, logging, os, requests
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

HUBSPOT_API_KEY = os.getenv('HUBSPOT_API_KEY', '')
HUBSPOT_API_URL = 'https://api.hubapi.com/crm/v3/objects/contacts'

def seed_hubspot_contacts():
    if not HUBSPOT_API_KEY:
        logger.warning("⚠ HUBSPOT_API_KEY not set. Skipping HubSpot seeding.")
        return 0, 1
    
    logger.info("=" * 80)
    logger.info("SEEDING HUBSPOT CONTACTS - SAMPLE DATA")
    logger.info("=" * 80)
    
    headers = {'Authorization': f'Bearer {HUBSPOT_API_KEY}', 'Content-Type': 'application/json'}
    contacts = [
        {'firstname': 'John', 'lastname': 'Smith', 'email': 'john.smith@techcorp.com', 'phone': '+1-555-0201'},
        {'firstname': 'Sarah', 'lastname': 'Johnson', 'email': 'sarah.j@digitalinnovations.com', 'phone': '+1-555-0202'},
        {'firstname': 'Michael', 'lastname': 'Chen', 'email': 'michael@startupventures.io', 'phone': '+1-555-0203'},
    ]
    
    created, failed = 0, 0
    for contact in contacts:
        try:
            data = {'properties': contact}
            response = requests.post(HUBSPOT_API_URL, json=data, headers=headers, timeout=10)
            if response.status_code in [200, 201]:
                created += 1
                logger.info(f"✓ Created HubSpot contact: {contact['firstname']} {contact['lastname']}")
            else:
                failed += 1
                logger.error(f"✗ Failed: {response.status_code} - {response.text[:100]}")
        except Exception as e:
            failed += 1
            logger.error(f"✗ Failed: {str(e)}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created} contacts created, {failed} failed")
    logger.info("=" * 80)
    return created, failed

if __name__ == "__main__":
    created, failed = seed_hubspot_contacts()
    sys.exit(0 if failed == 0 else 1)
