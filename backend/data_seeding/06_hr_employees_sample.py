#!/usr/bin/env python3
"""Sample Data Seeding Script - HR Employees"""
import sys, os, logging
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SAMPLE_EMPLOYEES = [
    {"name": "Alice Johnson", "job_title": "Software Engineer", "work_email": "alice@company.com", "work_phone": "+1-555-1001"},
    {"name": "Bob Williams", "job_title": "Product Manager", "work_email": "bob@company.com", "work_phone": "+1-555-1002"},
    {"name": "Carol Davis", "job_title": "UX Designer", "work_email": "carol@company.com", "work_phone": "+1-555-1003"},
    {"name": "Dan Brown", "job_title": "DevOps Engineer", "work_email": "dan@company.com", "work_phone": "+1-555-1004"},
    {"name": "Eve Martinez", "job_title": "QA Lead", "work_email": "eve@company.com", "work_phone": "+1-555-1005"},
]

def get_hr_client():
    try:
        from app.services.odoo_connections import get_client_for_model
        client = get_client_for_model('hr.employee')
        if client: return client
    except Exception as e:
        logger.warning(f"Could not get HR client: {e}")
    return None

def seed_hr_employees():
    logger.info("=" * 80)
    logger.info("SEEDING HR EMPLOYEES - SAMPLE DATA")
    logger.info("=" * 80)
    
    client = get_hr_client()
    if not client:
        logger.warning("⚠ No Odoo connection with HR module available. Skipping.")
        return 0, 0
    
    logger.info(f"Connected to: {client.url}\n")
    
    created, failed = 0, 0
    for emp in SAMPLE_EMPLOYEES:
        try:
            eid = client.execute_method('hr.employee', 'create', [emp])
            created += 1
            logger.info(f"✓ Created employee: {emp['name']} (ID: {eid})")
        except Exception as e:
            failed += 1
            logger.error(f"✗ Failed: {emp['name']}: {e}")
    
    logger.info("=" * 80)
    logger.info(f"SUMMARY: {created} employees created, {failed} failed")
    logger.info("=" * 80)
    return created, failed

if __name__ == "__main__":
    try:
        c, f = seed_hr_employees()
        sys.exit(2 if c == 0 and f == 0 else (0 if f == 0 else 1))
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)
