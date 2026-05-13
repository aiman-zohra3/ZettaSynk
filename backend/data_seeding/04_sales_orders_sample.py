#!/usr/bin/env python3
"""Sample Data Seeding Script - Sales Orders via XML-RPC"""
import sys, xmlrpc.client as xmlrpclib, logging, os
from datetime import datetime, timedelta
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

ODOO_URL = os.getenv('ODOO_URL', 'http://localhost:8069')
ODOO_DB = os.getenv('ODOO_DB', 'zettasynk')
ODOO_USER = os.getenv('ODOO_USER', 'admin')
ODOO_PASSWORD = os.getenv('ODOO_PASSWORD', 'admin')

def seed_sales_orders():
    try:
        common = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/common')
        uid = common.authenticate(ODOO_DB, ODOO_USER, ODOO_PASSWORD, {})
        if not uid: raise Exception("Auth failed")
        
        models = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/object')
        logger.info("=" * 80)
        logger.info("SEEDING SALES ORDERS - SAMPLE DATA")
        logger.info("=" * 80)
        
        # Get partners and products
        partners = models.execute_kw(ODOO_DB, uid, ODOO_PASSWORD, 'res.partner', 'search', [[('is_company', '=', True)]], {'limit': 5})
        products = models.execute_kw(ODOO_DB, uid, ODOO_PASSWORD, 'product.product', 'search', [[('sale_ok', '=', True)]], {'limit': 5})
        
        if not partners or not products:
            logger.warning("⚠ Missing partners or products")
            return 0, 1
        
        created, failed = 0, 0
        notes = ["Enterprise Cloud Hosting", "SaaS Subscription", "Development Team", "Analytics License", "Bundle: Integration+Support"]
        
        for idx in range(min(5, len(partners))):
            try:
                order_data = {
                    'partner_id': partners[idx],
                    'date_order': (datetime.now() - timedelta(days=idx*5)).isoformat(),
                    'note': notes[idx],
                    'order_line': [(0, 0, {'product_id': products[idx % len(products)], 'product_uom_qty': 1, 'price_unit': 5000.00 - (idx*500)})]
                }
                oid = models.execute_kw(ODOO_DB, uid, ODOO_PASSWORD, 'sale.order', 'create', [order_data])
                created += 1
                logger.info(f"✓ Created order: {notes[idx]} (ID: {oid})")
            except Exception as e:
                failed += 1
                logger.error(f"✗ Failed: {str(e)}")
        
        logger.info("=" * 80)
        logger.info(f"SUMMARY: {created} orders created, {failed} failed")
        logger.info("=" * 80)
        return created, failed
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        return 0, 1

if __name__ == "__main__":
    created, failed = seed_sales_orders()
    sys.exit(0 if failed == 0 else 1)
