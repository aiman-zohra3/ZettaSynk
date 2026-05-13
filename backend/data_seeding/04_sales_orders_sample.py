#!/usr/bin/env python3
"""Sample Data Seeding Script - Sales Orders"""
import sys, os, logging
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SAMPLE_ORDERS = [
    {"partner_id": 1, "order_line": [(0, 0, {"product_id": 1, "product_uom_qty": 1, "price_unit": 5000})]},
    {"partner_id": 1, "order_line": [(0, 0, {"product_id": 1, "product_uom_qty": 2, "price_unit": 2000})]},
]

def get_sales_client():
    try:
        from app.services.odoo_connections import get_client_for_model
        client = get_client_for_model('sale.order')
        if client: return client
    except Exception as e:
        logger.warning(f"Could not get sales client: {e}")
    return None

def seed_sales_orders():
    logger.info("=" * 80)
    logger.info("SEEDING SALES ORDERS - SAMPLE DATA")
    logger.info("=" * 80)
    
    client = get_sales_client()
    if not client:
        logger.warning("⚠ No Odoo connection with Sales module available. Skipping.")
        return 0, 0
    
    logger.info(f"Connected to: {client.url}\n")
    
    created, failed = 0, 0
    for order in SAMPLE_ORDERS:
        try:
            oid = client.execute_method('sale.order', 'create', [order])
            created += 1
            logger.info(f"✓ Created order ID: {oid}")
        except Exception as e:
            failed += 1
            logger.error(f"✗ Failed to create order: {e}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created} orders created, {failed} failed")
    logger.info("=" * 80)
    return created, failed

if __name__ == "__main__":
    try:
        c, f = seed_sales_orders()
        sys.exit(2 if c == 0 and f == 0 else (0 if f == 0 else 1))
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
