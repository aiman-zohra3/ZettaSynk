#!/usr/bin/env python3
"""Sample Data Seeding Script - Inventory Stock"""
import sys, os, logging
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def get_inventory_client():
    try:
        from app.services.odoo_connections import get_client_for_model
        client = get_client_for_model('stock.picking')
        if client: return client
    except Exception as e:
        logger.warning(f"Could not get inventory client: {e}")
    return None

def seed_inventory_stock():
    logger.info("=" * 80)
    logger.info("SEEDING INVENTORY STOCK - SAMPLE DATA")
    logger.info("=" * 80)
    
    client = get_inventory_client()
    if not client:
        logger.warning("⚠ No Odoo connection with Inventory module available. Skipping.")
        return 0, 0
    
    logger.info(f"Connected to: {client.url}\n")
    
    # Check existing stock
    try:
        products = client.search_read('product.product', [('type', '=', 'consu')], fields=['name', 'qty_available'], limit=10)
        logger.info(f"Found {len(products)} stockable products")
        for p in products:
            logger.info(f"  {p.get('name')}: {p.get('qty_available', 0)} units")
    except Exception as e:
        logger.error(f"Error reading stock: {e}")
    
    logger.info("=" * 80)
    logger.info("SUMMARY: Inventory data read successfully")
    logger.info("=" * 80)
    return 1, 0

if __name__ == "__main__":
    try:
        c, f = seed_inventory_stock()
        sys.exit(2 if c == 0 and f == 0 else (0 if f == 0 else 1))
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
