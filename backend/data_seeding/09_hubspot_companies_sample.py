#!/usr/bin/env python3
"""Sample Data Seeding Script - HubSpot Companies"""
import sys, os, logging
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SAMPLE_COMPANIES = [
    {"name": "TechCorp Industries", "domain": "techcorp.com", "city": "San Francisco", "state": "CA"},
    {"name": "Digital Innovations", "domain": "digitalinnovations.com", "city": "Austin", "state": "TX"},
    {"name": "StartUp Ventures", "domain": "startupventures.io", "city": "New York", "state": "NY"},
    {"name": "Financial Solutions Group", "domain": "finsolutions.com", "city": "Chicago", "state": "IL"},
    {"name": "Retail Solutions Co", "domain": "retailsolutions.com", "city": "Seattle", "state": "WA"},
]

def seed_hubspot_companies():
    logger.info("=" * 80)
    logger.info("SEEDING HUBSPOT COMPANIES - SAMPLE DATA")
    logger.info("=" * 80)
    
    try:
        from app.services.hubspot_service import get_hubspot_clients, create_company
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
    for company in SAMPLE_COMPANIES:
        try:
            result = create_company(client, company)
            if result.get("success"):
                created += 1
                logger.info(f"✓ Created company: {company['name']}")
            else:
                failed += 1
                logger.error(f"✗ Failed: {result.get('error', 'Unknown error')}")
        except Exception as e:
            failed += 1
            logger.error(f"✗ Failed: {str(e)}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created} companies created, {failed} failed")
    logger.info("=" * 80)
    return created, failed

if __name__ == "__main__":
    try:
        c, f = seed_hubspot_companies()
        sys.exit(2 if c == 0 and f == 0 else (0 if f == 0 else 1))
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
