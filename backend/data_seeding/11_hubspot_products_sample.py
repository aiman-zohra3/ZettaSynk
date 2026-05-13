#!/usr/bin/env python3
"""Sample Data Seeding Script - HubSpot Products"""
import sys, logging, os, requests
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

HUBSPOT_API_KEY = os.getenv('HUBSPOT_API_KEY', '')
HUBSPOT_API_URL = 'https://api.hubapi.com/crm/v3/objects/products'

def seed_hubspot_products():
    if not HUBSPOT_API_KEY:
        logger.warning("⚠ HUBSPOT_API_KEY not set. Skipping HubSpot seeding.")
        return 0, 1
    
    logger.info("=" * 80)
    logger.info("SEEDING HUBSPOT PRODUCTS - SAMPLE DATA")
    logger.info("=" * 80)
    
    headers = {'Authorization': f'Bearer {HUBSPOT_API_KEY}', 'Content-Type': 'application/json'}
    products = [
        {'name': 'Enterprise Cloud Hosting', 'price': '5000'},
        {'name': 'SaaS Platform Subscription', 'price': '2000'},
        {'name': 'Data Analytics Platform', 'price': '10000'},
        {'name': 'Custom Development', 'price': '150'},
        {'name': 'API Integration Package', 'price': '3500'},
    ]
    
    created, failed = 0, 0
    for product in products:
        try:
            data = {'properties': product}
            response = requests.post(HUBSPOT_API_URL, json=data, headers=headers, timeout=10)
            if response.status_code in [200, 201]:
                created += 1
                logger.info(f"✓ Created HubSpot product: {product['name']} (${product['price']})")
            else:
                failed += 1
                logger.error(f"✗ Failed: {response.status_code}")
        except Exception as e:
            failed += 1
            logger.error(f"✗ Failed: {str(e)}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created} products created, {failed} failed")
    logger.info("=" * 80)
    return created, failed

if __name__ == "__main__":
    created, failed = seed_hubspot_products()
    sys.exit(0 if failed == 0 else 1)
