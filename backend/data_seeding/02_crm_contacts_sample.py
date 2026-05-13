#!/usr/bin/env python3
"""
Sample Data Seeding Script - CRM Contacts
Insert sample contacts into Odoo CRM using XML-RPC
"""
import sys
import xmlrpc.client as xmlrpclib
import logging
import os

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Odoo Configuration
ODOO_URL = os.getenv('ODOO_URL', 'http://localhost:8069')
ODOO_DB = os.getenv('ODOO_DB', 'zettasynk')
ODOO_USER = os.getenv('ODOO_USER', 'admin')
ODOO_PASSWORD = os.getenv('ODOO_PASSWORD', 'admin')

# Sample contacts/partners data
SAMPLE_CONTACTS = [
    {"name": "TechCorp Industries", "email": "contact@techcorp.com", "phone": "+1-555-0101", "website": "https://www.techcorp.com", "city": "San Francisco", "is_company": True},
    {"name": "Digital Innovations LLC", "email": "info@digitalinnovations.com", "phone": "+1-555-0102", "website": "https://www.digitalinnovations.com", "city": "Austin", "is_company": True},
    {"name": "StartUp Ventures Inc", "email": "contact@startupventures.io", "phone": "+1-555-0103", "website": "https://www.startupventures.io", "city": "New York", "is_company": True},
    {"name": "Financial Solutions Group", "email": "contact@finsolutions.com", "phone": "+1-555-0104", "website": "https://www.finsolutions.com", "city": "Chicago", "is_company": True},
    {"name": "Retail Solutions Co", "email": "support@retailsolutions.com", "phone": "+1-555-0105", "website": "https://www.retailsolutions.com", "city": "Denver", "is_company": True},
    {"name": "John Smith", "email": "john.smith@techcorp.com", "phone": "+1-555-0201", "function": "CTO", "city": "San Francisco", "is_company": False},
    {"name": "Sarah Johnson", "email": "sarah.j@digitalinnovations.com", "phone": "+1-555-0202", "function": "Product Manager", "city": "Austin", "is_company": False},
    {"name": "Michael Chen", "email": "michael@startupventures.io", "phone": "+1-555-0203", "function": "Founder", "city": "New York", "is_company": False},
    {"name": "Emma Wilson", "email": "emma.wilson@finsolutions.com", "phone": "+1-555-0204", "function": "Data Director", "city": "Chicago", "is_company": False},
    {"name": "David Rodriguez", "email": "david.r@retailsolutions.com", "phone": "+1-555-0205", "function": "IT Manager", "city": "Denver", "is_company": False},
]

def get_odoo_uid():
    """Authenticate with Odoo"""
    try:
        common = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/common')
        uid = common.authenticate(ODOO_DB, ODOO_USER, ODOO_PASSWORD, {})
        if uid:
            return uid
        raise Exception("Authentication failed")
    except Exception as e:
        logger.error(f"Failed to authenticate: {e}")
        raise

def seed_crm_contacts():
    """Insert sample contacts"""
    logger.info("=" * 80)
    logger.info("SEEDING CRM CONTACTS - SAMPLE DATA")
    logger.info("=" * 80)
    
    try:
        uid = get_odoo_uid()
        models = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/object')
        created_count = 0
        failed_count = 0
        
        for contact_data in SAMPLE_CONTACTS:
            try:
                contact_id = models.execute_kw(ODOO_DB, uid, ODOO_PASSWORD, 'res.partner', 'create', [contact_data])
                contact_type = "Company" if contact_data.get('is_company') else "Individual"
                created_count += 1
                logger.info(f"✓ Created {contact_type}: {contact_data['name']} (ID: {contact_id})")
            except Exception as e:
                failed_count += 1
                logger.error(f"✗ Failed to create contact '{contact_data['name']}': {str(e)}")
        
        logger.info("=" * 80)
        logger.info(f"SUMMARY: {created_count} contacts created, {failed_count} failed")
        logger.info("=" * 80)
        return created_count, failed_count
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        return 0, 1

if __name__ == "__main__":
    try:
        created, failed = seed_crm_contacts()
        sys.exit(0 if failed == 0 else 1)
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
