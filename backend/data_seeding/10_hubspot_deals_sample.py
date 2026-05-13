#!/usr/bin/env python3
"""Sample Data Seeding Script - HubSpot Deals"""
import sys, os, logging
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SAMPLE_DEALS = [
    {"dealname": "Enterprise Cloud Solution", "amount": "50000", "dealstage": "appointmentscheduled", "closedate": "2026-06-30"},
    {"dealname": "SaaS Platform Integration", "amount": "75000", "dealstage": "presentationscheduled", "closedate": "2026-07-15"},
    {"dealname": "Digital Transformation Project", "amount": "100000", "dealstage": "qualifiedtobuy", "closedate": "2026-08-01"},
    {"dealname": "Data Analytics Implementation", "amount": "45000", "dealstage": "appointmentscheduled", "closedate": "2026-06-15"},
    {"dealname": "E-Commerce Migration", "amount": "35000", "dealstage": "contractsent", "closedate": "2026-05-30"},
]

def seed_hubspot_deals():
    logger.info("=" * 80)
    logger.info("SEEDING HUBSPOT DEALS - SAMPLE DATA")
    logger.info("=" * 80)
    
    try:
        from app.services.hubspot_service import get_hubspot_clients, create_deal
    except ImportError:
        logger.warning("⚠ HubSpot service not available. Skipping.")
        return 0, 0
    
    clients = get_hubspot_clients()
    if not clients:
        logger.warning("⚠ No HubSpot connections available. Skipping.")
        return 0, 0
    
    client, label = clients[0]
    logger.info(f"Connected to HubSpot: {label}\n")
    
    created, failed = 0, 0
    for deal in SAMPLE_DEALS:
        try:
            result = create_deal(client, deal)
            if result.get("success"):
                created += 1
                logger.info(f"✓ Created deal: {deal['dealname']} (${deal['amount']})")
            else:
                failed += 1
                logger.error(f"✗ Failed: {result.get('error', 'Unknown error')}")
        except Exception as e:
            failed += 1
            logger.error(f"✗ Failed: {str(e)}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created} deals created, {failed} failed")
    logger.info("=" * 80)
    return created, failed

if __name__ == "__main__":
    try:
        c, f = seed_hubspot_deals()
        sys.exit(2 if c == 0 and f == 0 else (0 if f == 0 else 1))
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
