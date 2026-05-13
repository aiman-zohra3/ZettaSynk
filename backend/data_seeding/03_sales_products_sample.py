#!/usr/bin/env python3
"""Sample Data Seeding Script - Sales Products"""
import sys, os, logging
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SAMPLE_PRODUCTS = [
    {"name": "Enterprise Cloud Hosting", "default_code": "CLD-ENT", "list_price": 5000, "standard_price": 2000, "type": "service"},
    {"name": "SaaS Platform Subscription", "default_code": "SaaS-PRO", "list_price": 2000, "standard_price": 500, "type": "service"},
    {"name": "Data Analytics Platform", "default_code": "DATA-ANL", "list_price": 10000, "standard_price": 3000, "type": "service"},
    {"name": "Custom Development", "default_code": "DEV-CUST", "list_price": 150, "standard_price": 75, "type": "service"},
    {"name": "API Integration Package", "default_code": "API-INT", "list_price": 3500, "standard_price": 1000, "type": "service"},
    {"name": "Security Audit Service", "default_code": "SEC-AUD", "list_price": 8000, "standard_price": 2500, "type": "service"},
    {"name": "Training & Consulting", "default_code": "TRN-CNS", "list_price": 500, "standard_price": 200, "type": "service"},
]

def get_sales_client():
    try:
        from app.services.odoo_connections import get_client_for_model
        client = get_client_for_model('product.template')
        if client: return client
    except Exception as e:
        logger.warning(f"Could not get sales client: {e}")
    return None

def seed_sales_products():
    logger.info("=" * 80)
    logger.info("SEEDING SALES PRODUCTS - SAMPLE DATA")
    logger.info("=" * 80)
    
    client = get_sales_client()
    if not client:
        logger.warning("⚠ No Odoo connection with Sales module available. Skipping.")
        return 0, 0
    
    logger.info(f"Connected to: {client.url}\n")
    
    created, failed = 0, 0
    for prod in SAMPLE_PRODUCTS:
        try:
            pid = client.execute_method('product.template', 'create', [prod])
            created += 1
            logger.info(f"✓ Created product: {prod['name']} (ID: {pid})")
        except Exception as e:
            failed += 1
            logger.error(f"✗ Failed: {prod['name']}: {e}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created} products created, {failed} failed")
    logger.info("=" * 80)
    return created, failed

if __name__ == "__main__":
    try:
        c, f = seed_sales_products()
        sys.exit(2 if c == 0 and f == 0 else (0 if f == 0 else 1))
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
