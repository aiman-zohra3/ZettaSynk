#!/usr/bin/env python3
"""
Sample Data Seeding Script - CRM Contacts
Insert sample contacts into Odoo using the backend's connection pool
"""
import sys
import os
import logging

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SAMPLE_CONTACTS = [
    {"name": "John Smith", "email": "john.smith@techcorp.com", "phone": "+1-555-0101", "function": "CTO"},
    {"name": "Sarah Johnson", "email": "sarah.j@digitalinnovations.com", "phone": "+1-555-0102", "function": "Product Manager"},
    {"name": "Michael Chen", "email": "michael@startupventures.io", "phone": "+1-555-0103", "function": "Founder"},
    {"name": "Emma Wilson", "email": "emma.wilson@finsolutions.com", "phone": "+1-555-0104", "function": "Data Director"},
    {"name": "David Rodriguez", "email": "david.r@retailsolutions.com", "phone": "+1-555-0105", "function": "IT Manager"},
    {"name": "Lisa Anderson", "email": "lisa@integrationpartners.com", "phone": "+1-555-0106", "function": "Technical Lead"},
    {"name": "Robert Martinez", "email": "robert@corplearning.com", "phone": "+1-555-0107", "function": "HR Director"},
    {"name": "Jennifer Lee", "email": "jen.lee@healthcareinnovations.com", "phone": "+1-555-0108", "function": "Compliance Officer"},
]

def get_crm_client():
    """Get an Odoo client that has CRM module"""
    try:
        from app.services.odoo_connections import get_client_for_model
        client = get_client_for_model('crm.lead')
        if client:
            return client
    except Exception as e:
        logger.warning(f"Could not get CRM client: {e}")
    return None

def seed_crm_contacts():
    """Insert sample contacts into Odoo"""
    logger.info("=" * 80)
    logger.info("SEEDING CRM CONTACTS - SAMPLE DATA")
    logger.info("=" * 80)
    
    client = get_crm_client()
    if not client:
        logger.warning("⚠ No Odoo connection with CRM module available. Skipping.")
        return 0, 0
    
    logger.info(f"Connected to: {client.url}\n")
    
    created_count = 0
    failed_count = 0
    
    for contact_data in SAMPLE_CONTACTS:
        try:
            contact_id = client.execute_method('res.partner', 'create', [contact_data])
            created_count += 1
            logger.info(f"✓ Created contact: {contact_data['name']} (ID: {contact_id})")
        except Exception as e:
            failed_count += 1
            logger.error(f"✗ Failed to create contact '{contact_data['name']}': {str(e)}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created_count} contacts created, {failed_count} failed")
    logger.info("=" * 80)
    
    return created_count, failed_count

if __name__ == "__main__":
    try:
        created, failed = seed_crm_contacts()
        if created == 0 and failed == 0:
            sys.exit(2)
        sys.exit(0 if failed == 0 else 1)
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
