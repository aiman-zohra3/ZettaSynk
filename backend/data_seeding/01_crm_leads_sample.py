#!/usr/bin/env python3
"""
Sample Data Seeding Script - CRM Leads
Insert sample leads into Odoo CRM using XML-RPC
"""
import sys
import os
import xmlrpc.client as xmlrpclib
import logging
from urllib.parse import urljoin

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Odoo Configuration
ODOO_URL = os.getenv('ODOO_URL', 'http://localhost:8069')
ODOO_DB = os.getenv('ODOO_DB', 'zettasynk')
ODOO_USER = os.getenv('ODOO_USER', 'admin')
ODOO_PASSWORD = os.getenv('ODOO_PASSWORD', 'admin')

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
        "description": "Large enterprise looking to implement cloud infrastructure. High-value opportunity with 3-month implementation timeline.",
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
        "description": "Mid-market company interested in annual SaaS subscription. Monthly recurring revenue potential.",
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
        "description": "Early-stage startup needs custom mobile app development. Budget confirmed, timeline: 6 months.",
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
        "description": "Financial services firm implementing advanced analytics platform. Executive sponsor engaged.",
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
        "description": "Retail company migrating from legacy platform. Quick turnaround needed - 2 weeks available.",
        "type": "opportunity",
    },
    {
        "name": "API Integration Services",
        "contact_name": "Lisa Anderson",
        "partner_name": "Integration Partners LLC",
        "email_from": "lisa@integrationpartners.com",
        "function": "Technical Lead",
        "phone": "+1-555-0106",
        "expected_revenue": 15000.00,
        "probability": 40,
        "description": "Integration services for third-party APIs. Requires technical assessment.",
        "type": "opportunity",
    },
    {
        "name": "Training & Consulting Package",
        "contact_name": "Robert Martinez",
        "partner_name": "Corporate Learning Solutions",
        "email_from": "robert@corplearning.com",
        "function": "HR Director",
        "phone": "+1-555-0107",
        "expected_revenue": 20000.00,
        "probability": 55,
        "description": "Enterprise training program for 500+ employees. Three-phase rollout planned.",
        "type": "opportunity",
    },
    {
        "name": "Security Audit & Compliance",
        "contact_name": "Jennifer Lee",
        "partner_name": "Healthcare Innovations Inc",
        "email_from": "jen.lee@healthcareinnovations.com",
        "function": "Compliance Officer",
        "phone": "+1-555-0108",
        "expected_revenue": 45000.00,
        "probability": 65,
        "description": "HIPAA compliance audit and security implementation. Regulatory deadline: Q3 2026.",
        "type": "opportunity",
    },
]

def get_odoo_uid():
    """Authenticate with Odoo and get UID"""
    try:
        common = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/common')
        uid = common.authenticate(ODOO_DB, ODOO_USER, ODOO_PASSWORD, {})
        if uid:
            return uid
        raise Exception("Authentication failed - check credentials")
    except Exception as e:
        logger.error(f"Failed to authenticate with Odoo: {e}")
        raise

def seed_crm_leads():
    """Insert sample leads into Odoo CRM"""
    logger.info("=" * 80)
    logger.info("SEEDING CRM LEADS - SAMPLE DATA")
    logger.info("=" * 80)
    
    try:
        # Authenticate
        uid = get_odoo_uid()
        logger.info(f"Authenticated as user ID: {uid}\n")
        
        # Connect to Odoo API
        models = xmlrpclib.ServerProxy(f'{ODOO_URL}/xmlrpc/2/object')
        
        created_count = 0
        failed_count = 0
        
        for lead_data in SAMPLE_LEADS:
            try:
                # Create lead in Odoo
                lead_id = models.execute_kw(
                    ODOO_DB, uid, ODOO_PASSWORD,
                    'crm.lead', 'create',
                    [lead_data]
                )
                
                created_count += 1
                logger.info(f"✓ Created lead: {lead_data['name']} (ID: {lead_id})")
                
            except Exception as e:
                failed_count += 1
                logger.error(f"✗ Failed to create lead '{lead_data['name']}': {str(e)}")
        
        logger.info("=" * 80)
        logger.info(f"SUMMARY: {created_count} leads created, {failed_count} failed")
        logger.info("=" * 80)
        
        return created_count, failed_count
        
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        return 0, 1

if __name__ == "__main__":
    try:
        created, failed = seed_crm_leads()
        sys.exit(0 if failed == 0 else 1)
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
