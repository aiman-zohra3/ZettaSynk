#!/usr/bin/env python3
"""Sample Data Seeding Script - HR Employees via XML-RPC"""
import sys, xmlrpc.client as xmlrpclib, logging, os
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

ODOO_URL = os.getenv('ODOO_URL', 'http://localhost:8069')
ODOO_DB = os.getenv('ODOO_DB', 'zettasynk')
ODOO_USER = os.getenv('ODOO_USER', 'admin')
ODOO_PASSWORD = os.getenv('ODOO_PASSWORD', 'admin')

NAMES = ["Alice Johnson", "Bob Martinez", "Carol Smith", "Daniel Brown", "Elena Garcia", "Frank Wilson", "Grace Lee", "Henry Thompson"]

def seed_hr_employees():
    try:
        common = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/common')
        uid = common.authenticate(ODOO_DB, ODOO_USER, ODOO_PASSWORD, {})
        if not uid: raise Exception("Auth failed")
        
        models = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/object')
        logger.info("=" * 80)
        logger.info("SEEDING HR EMPLOYEES - SAMPLE DATA")
        logger.info("=" * 80)
        
        created, failed = 0, 0
        for name in NAMES:
            try:
                emp_data = {'name': name, 'work_email': f'{name.lower().replace(" ", ".")}@company.com'}
                eid = models.execute_kw(ODOO_DB, uid, ODOO_PASSWORD, 'hr.employee', 'create', [emp_data])
                created += 1
                logger.info(f"✓ Created employee: {name} (ID: {eid})")
            except Exception as e:
                failed += 1
                logger.error(f"✗ Failed: {str(e)}")
        
        logger.info("=" * 80)
        logger.info(f"SUMMARY: {created} employees created, {failed} failed")
        logger.info("=" * 80)
        return created, failed
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        return 0, 1

if __name__ == "__main__":
    created, failed = seed_hr_employees()
    sys.exit(0 if failed == 0 else 1)
