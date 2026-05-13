#!/usr/bin/env python3
"""Sample Data Seeding Script - Inventory Stock via XML-RPC"""
import sys, xmlrpc.client as xmlrpclib, logging, os
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

ODOO_URL = os.getenv('ODOO_URL', 'http://localhost:8069')
ODOO_DB = os.getenv('ODOO_DB', 'zettasynk')
ODOO_USER = os.getenv('ODOO_USER', 'admin')
ODOO_PASSWORD = os.getenv('ODOO_PASSWORD', 'admin')

def seed_inventory_stock():
    try:
        common = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/common')
        uid = common.authenticate(ODOO_DB, ODOO_USER, ODOO_PASSWORD, {})
        if not uid: raise Exception("Auth failed")
        
        models = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/object')
        logger.info("=" * 80)
        logger.info("SEEDING INVENTORY STOCK - SAMPLE DATA")
        logger.info("=" * 80)
        
        products = models.execute_kw(ODOO_DB, uid, ODOO_PASSWORD, 'product.product', 'search', [[('type', '=', 'product')]], {'limit': 5})
        
        if not products:
            logger.warning("⚠ No storable products found")
            return 0, 1
        
        created, failed = 0, 0
        for idx, prod_id in enumerate(products[:3]):
            try:
                quant_data = {'product_id': prod_id, 'location_id': 8, 'quantity': 100 + (idx * 50)}
                qid = models.execute_kw(ODOO_DB, uid, ODOO_PASSWORD, 'stock.quant', 'create', [quant_data])
                created += 1
                logger.info(f"✓ Adjusted stock for product {prod_id}: {quant_data['quantity']} units")
            except Exception as e:
                failed += 1
                logger.error(f"✗ Failed: {str(e)}")
        
        logger.info("=" * 80)
        logger.info(f"SUMMARY: {created} inventory adjustments created, {failed} failed")
        logger.info("=" * 80)
        return created, failed
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        return 0, 1

if __name__ == "__main__":
    created, failed = seed_inventory_stock()
    sys.exit(0 if failed == 0 else 1)
