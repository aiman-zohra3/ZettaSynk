#!/usr/bin/env python3
"""
Master Data Seeding Script
Runs all sample data seeding scripts in the correct order
"""
import sys
import os
import subprocess
import logging
from datetime import datetime

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# List of seeding scripts in execution order
SEEDING_SCRIPTS = [
    ("01_crm_leads_sample.py", "CRM Leads"),
    ("02_crm_contacts_sample.py", "CRM Contacts"),
    ("03_sales_products_sample.py", "Sales Products"),
    ("04_sales_orders_sample.py", "Sales Orders"),
    ("05_inventory_stock_sample.py", "Inventory Stock"),
    ("06_hr_employees_sample.py", "HR Employees"),
    ("07_accounting_invoices_sample.py", "Accounting Invoices"),
    ("08_hubspot_contacts_sample.py", "HubSpot Contacts"),
    ("09_hubspot_companies_sample.py", "HubSpot Companies"),
    ("10_hubspot_deals_sample.py", "HubSpot Deals"),
    ("11_hubspot_products_sample.py", "HubSpot Products"),
]

def run_seeding_scripts():
    """Run all seeding scripts in order"""
    
    logger.info("=" * 100)
    logger.info("MASTER DATA SEEDING SCRIPT - Starting at {}".format(datetime.now().strftime("%Y-%m-%d %H:%M:%S")))
    logger.info("=" * 100)
    logger.info("\nThis script will seed sample data into Odoo and HubSpot modules.\n")
    
    script_dir = os.path.dirname(os.path.abspath(__file__))
    total_scripts = len(SEEDING_SCRIPTS)
    successful_scripts = 0
    failed_scripts = 0
    skipped_scripts = 0
    
    results = []
    
    for idx, (script_name, display_name) in enumerate(SEEDING_SCRIPTS, 1):
        script_path = os.path.join(script_dir, script_name)
        
        logger.info("\n" + "─" * 100)
        logger.info(f"[{idx}/{total_scripts}] Running: {display_name} ({script_name})")
        logger.info("─" * 100)
        
        if not os.path.exists(script_path):
            logger.error(f"✗ Script not found: {script_path}")
            failed_scripts += 1
            results.append((display_name, "NOT FOUND", "Script file missing"))
            continue
        
        try:
            # Run the script
            result = subprocess.run(
                [sys.executable, script_path],
                cwd=script_dir,
                capture_output=True,
                text=True,
                timeout=60
            )
            
            # Print output
            if result.stdout:
                logger.info(result.stdout)
            if result.stderr:
                logger.warning(result.stderr)
            
            if result.returncode == 0:
                logger.info(f"✓ {display_name} - Completed successfully")
                successful_scripts += 1
                results.append((display_name, "SUCCESS", ""))
            else:
                logger.error(f"✗ {display_name} - Failed with exit code {result.returncode}")
                failed_scripts += 1
                results.append((display_name, "FAILED", f"Exit code: {result.returncode}"))
        
        except subprocess.TimeoutExpired:
            logger.error(f"✗ {display_name} - Timeout (exceeded 60 seconds)")
            failed_scripts += 1
            results.append((display_name, "TIMEOUT", "Execution timeout"))
        
        except Exception as e:
            logger.error(f"✗ {display_name} - Exception: {str(e)}")
            failed_scripts += 1
            results.append((display_name, "ERROR", str(e)))
    
    # Print summary
    logger.info("\n" + "=" * 100)
    logger.info("EXECUTION SUMMARY")
    logger.info("=" * 100)
    logger.info(f"\nCompleted at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
    
    logger.info(f"Total Scripts:    {total_scripts}")
    logger.info(f"✓ Successful:     {successful_scripts}")
    logger.info(f"✗ Failed:         {failed_scripts}")
    logger.info(f"⊘ Skipped:        {skipped_scripts}")
    
    logger.info("\n" + "─" * 100)
    logger.info("DETAILED RESULTS:")
    logger.info("─" * 100)
    
    for script_name, status, details in results:
        status_symbol = "✓" if status == "SUCCESS" else "✗" if status in ["FAILED", "ERROR", "NOT FOUND"] else "⊘"
        logger.info(f"{status_symbol} {script_name:40} | Status: {status:10} | {details}")
    
    logger.info("=" * 100)
    
    if failed_scripts == 0:
        logger.info("✓ ALL SCRIPTS COMPLETED SUCCESSFULLY!")
        logger.info("=" * 100)
        return 0
    else:
        logger.warning(f"⚠ {failed_scripts} script(s) failed or encountered errors")
        logger.info("=" * 100)
        return 1

if __name__ == "__main__":
    exit_code = run_seeding_scripts()
    sys.exit(exit_code)
