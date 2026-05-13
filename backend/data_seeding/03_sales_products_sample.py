#!/usr/bin/env python3
"""Sample Data Seeding Script - Sales Products via XML-RPC"""
import sys, xmlrpc.client as xmlrpclib, logging, os
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

ODOO_URL = os.getenv('ODOO_URL', 'http://localhost:8069')
ODOO_DB = os.getenv('ODOO_DB', 'zettasynk')
ODOO_USER = os.getenv('ODOO_USER', 'admin')
ODOO_PASSWORD = os.getenv('ODOO_PASSWORD', 'admin')

SAMPLE_PRODUCTS = [
    {"name": "Enterprise Cloud Hosting (Annual)", "default_code": "CLOUD-ENTER-001", "type": "service", "list_price": 5000.00, "standard_price": 2500.00, "barcode": "EAN-CLOUD-001", "description_sale": "Annual enterprise cloud hosting with 99.99% uptime SLA.", "sale_ok": True, "purchase_ok": False},
    {"name": "SaaS Platform Subscription (Monthly)", "default_code": "SAAS-MONTHLY-001", "type": "service", "list_price": 2000.00, "standard_price": 800.00, "barcode": "EAN-SAAS-001", "description_sale": "Monthly SaaS subscription with API access.", "sale_ok": True, "purchase_ok": False},
    {"name": "Custom Development (Per Hour)", "default_code": "DEV-HOUR-001", "type": "service", "list_price": 150.00, "standard_price": 75.00, "barcode": "EAN-DEV-001", "description_sale": "Professional development at $150/hour.", "sale_ok": True, "purchase_ok": False},
    {"name": "Data Analytics Platform License", "default_code": "DATA-ANALY-001", "type": "product", "list_price": 10000.00, "standard_price": 5500.00, "barcode": "EAN-DATA-001", "description_sale": "Annual license for analytics platform.", "sale_ok": True, "purchase_ok": True},
    {"name": "Mobile App Development Consultation", "default_code": "MOBILE-CONSULT-001", "type": "service", "list_price": 5000.00, "standard_price": 2000.00, "barcode": "EAN-MOBILE-001", "description_sale": "Strategic mobile app consultation.", "sale_ok": True, "purchase_ok": False},
    {"name": "API Integration Package", "default_code": "API-INTEG-001", "type": "service", "list_price": 3500.00, "standard_price": 1500.00, "barcode": "EAN-API-001", "description_sale": "Complete API integration service.", "sale_ok": True, "purchase_ok": False},
    {"name": "Security Audit & Compliance Report", "default_code": "SEC-AUDIT-001", "type": "service", "list_price": 8000.00, "standard_price": 3500.00, "barcode": "EAN-SEC-001", "description_sale": "Comprehensive security audit.", "sale_ok": True, "purchase_ok": False},
    {"name": "Training Program (Per Participant)", "default_code": "TRAIN-PART-001", "type": "service", "list_price": 500.00, "standard_price": 200.00, "barcode": "EAN-TRAIN-001", "description_sale": "Professional training per participant.", "sale_ok": True, "purchase_ok": False},
    {"name": "Hardware License Bundle", "default_code": "HW-BUNDLE-001", "type": "product", "list_price": 15000.00, "standard_price": 9000.00, "barcode": "EAN-HW-001", "description_sale": "Enterprise hardware license bundle.", "sale_ok": True, "purchase_ok": True},
    {"name": "Support & Maintenance Contract", "default_code": "SUPPORT-CONT-001", "type": "service", "list_price": 3000.00, "standard_price": 1200.00, "barcode": "EAN-SUPPORT-001", "description_sale": "Annual support contract.", "sale_ok": True, "purchase_ok": False},
]

def seed_sales_products():
    try:
        common = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/common')
        uid = common.authenticate(ODOO_DB, ODOO_USER, ODOO_PASSWORD, {})
        if not uid: raise Exception("Auth failed")
        
        models = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/object')
        logger.info("=" * 80)
        logger.info("SEEDING SALES PRODUCTS - SAMPLE DATA")
        logger.info("=" * 80)
        
        created, failed = 0, 0
        for p in SAMPLE_PRODUCTS:
            try:
                pid = models.execute_kw(ODOO_DB, uid, ODOO_PASSWORD, 'product.product', 'create', [p])
                created += 1
                logger.info(f"✓ Created product: {p['name']} (ID: {pid})")
            except Exception as e:
                failed += 1
                logger.error(f"✗ Failed: {p['name']}: {str(e)}")
        
        logger.info("=" * 80)
        logger.info(f"SUMMARY: {created} products created, {failed} failed")
        logger.info("=" * 80)
        return created, failed
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        return 0, 1

if __name__ == "__main__":
    created, failed = seed_sales_products()
    sys.exit(0 if failed == 0 else 1)
