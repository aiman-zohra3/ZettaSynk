#!/usr/bin/env python3
"""Sample Data Seeding Script - HubSpot Products"""
import sys, os, logging
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SAMPLE_PRODUCTS = [
    {"name": "Enterprise Cloud Hosting", "price": "5000", "description": "Enterprise-grade cloud hosting solution"},
    {"name": "SaaS Platform Subscription", "price": "2000", "description": "Annual SaaS platform subscription"},
    {"name": "Data Analytics Platform", "price": "10000", "description": "Advanced data analytics and BI platform"},
    {"name": "Custom Development", "price": "150", "description": "Per-hour custom development services"},
    {"name": "API Integration Package", "price": "3500", "description": "Third-party API integration package"},
]

def seed_hubspot_products():
    logger.info("=" * 80)
    logger.info("SEEDING HUBSPOT PRODUCTS - SAMPLE DATA")
    logger.info("=" * 80)
    
    try:
        from app.services.hubspot_service import get_hubspot_clients, create_product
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
    for product in SAMPLE_PRODUCTS:
        try:
            result = create_product(client, product)
            if result.get("success"):
                created += 1
                logger.info(f"✓ Created product: {product['name']} (${product['price']})")
            else:
                failed += 1
                logger.error(f"✗ Failed: {result.get('error', 'Unknown error')}")
        except Exception as e:
            failed += 1
            logger.error(f"✗ Failed: {str(e)}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created} products created, {failed} failed")
    logger.info("=" * 80)
    return created, failed

if __name__ == "__main__":
    try:
        c, f = seed_hubspot_products()
        sys.exit(2 if c == 0 and f == 0 else (0 if f == 0 else 1))
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
