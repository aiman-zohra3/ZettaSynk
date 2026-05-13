#!/usr/bin/env python3
"""
Quick Setup - Install dependencies and configure Odoo seeding
"""
import subprocess
import sys
import os

def setup_seeding():
    """Setup seeding environment"""
    print("=" * 80)
    print("DATA SEEDING SETUP")
    print("=" * 80)
    
    # Check if in virtual environment
    print("\n1. Checking Python environment...")
    if hasattr(sys, 'real_prefix') or (hasattr(sys, 'base_prefix') and sys.base_prefix != sys.prefix):
        print("✓ Virtual environment detected")
    else:
        print("⚠ No virtual environment detected. Please activate venv first:")
        print("   source venv/bin/activate")
        return
    
    # Install dependencies
    print("\n2. Installing dependencies...")
    deps = ['pydantic-settings', 'requests']
    for dep in deps:
        result = subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', dep], capture_output=True)
        if result.returncode == 0:
            print(f"   ✓ {dep}")
        else:
            print(f"   ✗ {dep}")
    
    # Check Odoo connection
    print("\n3. Checking Odoo configuration...")
    odoo_url = os.getenv('ODOO_URL', 'http://localhost:8069')
    odoo_db = os.getenv('ODOO_DB', 'zettasynk')
    print(f"   Odoo URL: {odoo_url}")
    print(f"   Odoo DB:  {odoo_db}")
    
    print("\n" + "=" * 80)
    print("SETUP COMPLETE")
    print("=" * 80)
    print("\nTo seed data, run:")
    print("   python 01_crm_leads_sample.py")
    print("   python 02_crm_contacts_sample.py")
    print("   python 03_sales_products_sample.py")
    print("   ... (and so on)")
    print("\nOr run all at once with:")
    print("   python 00_run_all_seeds.py")
    print("\n" + "=" * 80)

if __name__ == "__main__":
    setup_seeding()
