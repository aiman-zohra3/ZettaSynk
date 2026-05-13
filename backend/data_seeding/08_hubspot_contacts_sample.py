#!/usr/bin/env python3
"""Sample Data Seeding Script - HubSpot Contacts"""
import sys, os, logging
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SAMPLE_CONTACTS = [
    {"email": "john.smith@techcorp.com", "firstname": "John", "lastname": "Smith", "phone": "+1-555-0201"},
    {"email": "sarah.j@digitalinnovations.com", "firstname": "Sarah", "lastname": "Johnson", "phone": "+1-555-0202"},
    {"email": "michael@startupventures.io", "firstname": "Michael", "lastname": "Chen", "phone": "+1-555-0203"},
    {"email": "emma@finsolutions.com", "firstname": "Emma", "lastname": "Wilson", "phone": "+1-555-0204"},
    {"email": "david@retailsolutions.com", "firstname": "David", "lastname": "Rodriguez", "phone": "+1-555-0205"},
]

def seed_hubspot_contacts():
    logger.info("=" * 80)
    logger.info("SEEDING HUBSPOT CONTACTS - SAMPLE DATA")
    logger.info("=" * 80)
    
    try:
        from app.services.hubspot_service import get_hubspot_clients, create_contact
    except ImportError:
        logger.warning("⚠ HubSpot service not available. Skipping.")
        return 0, 0
    
    clients = get_hubspot_clients()
    if not clients:
        logger.warning("⚠ No HubSpot connections available. Skipping.")
        return 0, 0
    
    client, label = clients[0]
    logger.info(f"Connected to HubSpot: {label}\n")
    
    created, failed = 0, 0
    for contact in SAMPLE_CONTACTS:
        try:
            result = create_contact(client, contact)
            if result.get("success"):
                created += 1
                logger.info(f"✓ Created contact: {contact['firstname']} {contact['lastname']}")
            else:
                failed += 1
                logger.error(f"✗ Failed: {result.get('error', 'Unknown error')}")
        except Exception as e:
            failed += 1
            logger.error(f"✗ Failed: {str(e)}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created} contacts created, {failed} failed")
    logger.info("=" * 80)
    return created, failed

if __name__ == "__main__":
    try:
        c, f = seed_hubspot_contacts()
        sys.exit(2 if c == 0 and f == 0 else (0 if f == 0 else 1))
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
