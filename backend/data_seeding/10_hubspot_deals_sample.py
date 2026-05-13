#!/usr/bin/env python3
"""Sample Data Seeding Script - HubSpot Deals"""
import sys, logging, os, requests
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

HUBSPOT_API_KEY = os.getenv('HUBSPOT_API_KEY', '')
HUBSPOT_API_URL = 'https://api.hubapi.com/crm/v3/objects/deals'

def seed_hubspot_deals():
    if not HUBSPOT_API_KEY:
        logger.warning("⚠ HUBSPOT_API_KEY not set. Skipping HubSpot seeding.")
        return 0, 1
    
    logger.info("=" * 80)
    logger.info("SEEDING HUBSPOT DEALS - SAMPLE DATA")
    logger.info("=" * 80)
    
    headers = {'Authorization': f'Bearer {HUBSPOT_API_KEY}', 'Content-Type': 'application/json'}
    deals = [
        {'dealname': 'Enterprise Cloud Solution', 'dealstage': 'negotiation', 'amount': '50000'},
        {'dealname': 'SaaS Platform Integration', 'dealstage': 'proposal', 'amount': '75000'},
        {'dealname': 'Digital Transformation Project', 'dealstage': 'closedwon', 'amount': '100000'},
    ]
    
    created, failed = 0, 0
    for deal in deals:
        try:
            data = {'properties': deal}
            response = requests.post(HUBSPOT_API_URL, json=data, headers=headers, timeout=10)
            if response.status_code in [200, 201]:
                created += 1
                logger.info(f"✓ Created HubSpot deal: {deal['dealname']} (${deal['amount']})")
            else:
                failed += 1
                logger.error(f"✗ Failed: {response.status_code}")
        except Exception as e:
            failed += 1
            logger.error(f"✗ Failed: {str(e)}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created} deals created, {failed} failed")
    logger.info("=" * 80)
    return created, failed

if __name__ == "__main__":
    created, failed = seed_hubspot_deals()
    sys.exit(0 if failed == 0 else 1)
