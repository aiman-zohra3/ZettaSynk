#!/usr/bin/env python3
"""Sample Data Seeding Script - HubSpot Companies"""
import sys, logging, os, requests
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

HUBSPOT_API_KEY = os.getenv('HUBSPOT_API_KEY', '')
HUBSPOT_API_URL = 'https://api.hubapi.com/crm/v3/objects/companies'

def seed_hubspot_companies():
    if not HUBSPOT_API_KEY:
        logger.warning("⚠ HUBSPOT_API_KEY not set. Skipping HubSpot seeding.")
        return 0, 1
    
    logger.info("=" * 80)
    logger.info("SEEDING HUBSPOT COMPANIES - SAMPLE DATA")
    logger.info("=" * 80)
    
    headers = {'Authorization': f'Bearer {HUBSPOT_API_KEY}', 'Content-Type': 'application/json'}
    companies = [
        {'name': 'TechCorp Industries', 'website': 'techcorp.com', 'city': 'San Francisco'},
        {'name': 'Digital Innovations', 'website': 'digitalinnovations.com', 'city': 'Austin'},
        {'name': 'StartUp Ventures', 'website': 'startupventures.io', 'city': 'New York'},
    ]
    
    created, failed = 0, 0
    for company in companies:
        try:
            data = {'properties': company}
            response = requests.post(HUBSPOT_API_URL, json=data, headers=headers, timeout=10)
            if response.status_code in [200, 201]:
                created += 1
                logger.info(f"✓ Created HubSpot company: {company['name']}")
            else:
                failed += 1
                logger.error(f"✗ Failed: {response.status_code}")
        except Exception as e:
            failed += 1
            logger.error(f"✗ Failed: {str(e)}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created} companies created, {failed} failed")
    logger.info("=" * 80)
    return created, failed

if __name__ == "__main__":
    created, failed = seed_hubspot_companies()
    sys.exit(0 if failed == 0 else 1)
