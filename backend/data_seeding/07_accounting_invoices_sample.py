#!/usr/bin/env python3
"""Sample Data Seeding Script - Accounting Invoices"""
import sys, os, logging
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SAMPLE_INVOICES = [
    {"move_type": "out_invoice", "partner_id": 1, "invoice_line_ids": [(0, 0, {"name": "Consulting Services", "quantity": 10, "price_unit": 150})]},
    {"move_type": "out_invoice", "partner_id": 1, "invoice_line_ids": [(0, 0, {"name": "Software License", "quantity": 1, "price_unit": 5000})]},
]

def get_accounting_client():
    try:
        from app.services.odoo_connections import get_client_for_model
        client = get_client_for_model('account.move')
        if client: return client
    except Exception as e:
        logger.warning(f"Could not get accounting client: {e}")
    return None

def seed_accounting_invoices():
    logger.info("=" * 80)
    logger.info("SEEDING ACCOUNTING INVOICES - SAMPLE DATA")
    logger.info("=" * 80)
    
    client = get_accounting_client()
    if not client:
        logger.warning("⚠ No Odoo connection with Accounting module available. Skipping.")
        return 0, 0
    
    logger.info(f"Connected to: {client.url}\n")
    
    created, failed = 0, 0
    for inv in SAMPLE_INVOICES:
        try:
            iid = client.execute_method('account.move', 'create', [inv])
            created += 1
            logger.info(f"✓ Created invoice ID: {iid}")
        except Exception as e:
            failed += 1
            logger.error(f"✗ Failed to create invoice: {e}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created} invoices created, {failed} failed")
    logger.info("=" * 80)
    return created, failed

if __name__ == "__main__":
    try:
        c, f = seed_accounting_invoices()
        sys.exit(2 if c == 0 and f == 0 else (0 if f == 0 else 1))
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
