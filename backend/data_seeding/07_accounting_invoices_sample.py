#!/usr/bin/env python3
"""Sample Data Seeding Script - Accounting Invoices via XML-RPC"""
import sys, xmlrpc.client as xmlrpclib, logging, os
from datetime import datetime, timedelta
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

ODOO_URL = os.getenv('ODOO_URL', 'http://localhost:8069')
ODOO_DB = os.getenv('ODOO_DB', 'zettasynk')
ODOO_USER = os.getenv('ODOO_USER', 'admin')
ODOO_PASSWORD = os.getenv('ODOO_PASSWORD', 'admin')

def seed_accounting_invoices():
    try:
        common = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/common')
        uid = common.authenticate(ODOO_DB, ODOO_USER, ODOO_PASSWORD, {})
        if not uid: raise Exception("Auth failed")
        
        models = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/object')
        logger.info("=" * 80)
        logger.info("SEEDING ACCOUNTING INVOICES - SAMPLE DATA")
        logger.info("=" * 80)
        
        partners = models.execute_kw(ODOO_DB, uid, ODOO_PASSWORD, 'res.partner', 'search', [[('is_company', '=', True)]], {'limit': 5})
        products = models.execute_kw(ODOO_DB, uid, ODOO_PASSWORD, 'product.product', 'search', [[('sale_ok', '=', True)]], {'limit': 3})
        
        if not partners or not products: return 0, 1
        
        created, failed = 0, 0
        for idx in range(3):
            try:
                inv_data = {'partner_id': partners[idx % len(partners)], 'move_type': 'out_invoice', 'invoice_date': datetime.now().date().isoformat(), 'invoice_line_ids': [(0, 0, {'product_id': products[idx % len(products)], 'quantity': 1, 'price_unit': 5000.0})]}
                iid = models.execute_kw(ODOO_DB, uid, ODOO_PASSWORD, 'account.move', 'create', [inv_data])
                created += 1
                logger.info(f"✓ Created invoice (ID: {iid})")
            except Exception as e:
                failed += 1
                logger.error(f"✗ Failed: {str(e)}")
        
        logger.info("=" * 80)
        logger.info(f"SUMMARY: {created} invoices created, {failed} failed")
        logger.info("=" * 80)
        return created, failed
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        return 0, 1

if __name__ == "__main__":
    created, failed = seed_accounting_invoices()
    sys.exit(0 if failed == 0 else 1)
