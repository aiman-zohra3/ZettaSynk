#!/usr/bin/env python3
"""
Sample Data Seeding Script - CRM Leads
Insert sample leads into Odoo CRM using the backend's connection pool
"""
import sys
import os
import logging

# Add backend to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Sample leads data
SAMPLE_LEADS = [
    {
        "name": "Enterprise Cloud Solution Implementation",
        "contact_name": "John Smith",
        "partner_name": "TechCorp Industries",
        "email_from": "john.smith@techcorp.com",
        "function": "CTO",
        "phone": "+1-555-0101",
        "expected_revenue": 50000.00,
        "probability": 75,
        "description": "Large enterprise looking to implement cloud infrastructure.",
        "type": "opportunity",
    },
    {
        "name": "SaaS Platform Subscription",
        "contact_name": "Sarah Johnson",
        "partner_name": "Digital Innovations LLC",
        "email_from": "sarah.j@digitalinnovations.com",
        "function": "Product Manager",
        "phone": "+1-555-0102",
        "expected_revenue": 25000.00,
        "probability": 60,
        "description": "Mid-market company interested in annual SaaS subscription.",
        "type": "opportunity",
    },
    {
        "name": "Mobile App Development Project",
        "contact_name": "Michael Chen",
        "partner_name": "StartUp Ventures Inc",
        "email_from": "michael@startupventures.io",
        "function": "Founder",
        "phone": "+1-555-0103",
        "expected_revenue": 75000.00,
        "probability": 45,
        "description": "Early-stage startup needs custom mobile app development.",
        "type": "opportunity",
    },
    {
        "name": "Data Analytics & BI Implementation",
        "contact_name": "Emma Wilson",
        "partner_name": "Financial Solutions Group",
        "email_from": "emma.wilson@finsolutions.com",
        "function": "Data Director",
        "phone": "+1-555-0104",
        "expected_revenue": 100000.00,
        "probability": 85,
        "description": "Financial services firm implementing advanced analytics platform.",
        "type": "opportunity",
    },
    {
        "name": "E-Commerce Platform Migration",
        "contact_name": "David Rodriguez",
        "partner_name": "Retail Solutions Co",
        "email_from": "david.r@retailsolutions.com",
        "function": "IT Manager",
        "phone": "+1-555-0105",
        "expected_revenue": 35000.00,
        "probability": 70,
        "description": "Retail company migrating from legacy platform.",
        "type": "opportunity",
    },
]

def get_crm_client():
    """Get an Odoo client that has CRM module (crm.lead model)"""
    try:
        from app.services.odoo_connections import get_client_for_model
        client = get_client_for_model('crm.lead')
        if client:
            return client
    except Exception as e:
        logger.warning(f"Could not get CRM client: {e}")
    return None

def seed_crm_leads():
    """Insert sample leads into Odoo CRM"""
    logger.info("=" * 80)
    logger.info("SEEDING CRM LEADS - SAMPLE DATA")
    logger.info("=" * 80)
    
    client = get_crm_client()
    if not client:
        logger.warning("⚠ No Odoo connection with CRM module available. Skipping.")
        return 0, 0
    
    logger.info(f"Connected to: {client.url}\n")
    
    created_count = 0
    failed_count = 0
    
    for lead_data in SAMPLE_LEADS:
        try:
            lead_id = client.execute_method('crm.lead', 'create', [lead_data])
            created_count += 1
            logger.info(f"✓ Created lead: {lead_data['name']} (ID: {lead_id})")
        except Exception as e:
            failed_count += 1
            logger.error(f"✗ Failed to create lead '{lead_data['name']}': {str(e)}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created_count} leads created, {failed_count} failed")
    logger.info("=" * 80)
    
    return created_count, failed_count

if __name__ == "__main__":
    try:
        created, failed = seed_crm_leads()
        if created == 0 and failed == 0:
            sys.exit(2)  # Skipped
        sys.exit(0 if failed == 0 else 1)
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
