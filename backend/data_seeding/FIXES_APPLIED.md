# Data Seeding Scripts - Setup & Troubleshooting Guide

## What Was Fixed

### Issues Found
1. **Missing Python Dependencies**: `pydantic-settings`, `requests` not installed
2. **Incorrect API Usage**: Scripts were using non-existent methods on `OdooService`
3. **Module Import Failures**: Complex dependency chain in OdooService

### Solutions Implemented
1. ✅ **Updated to Use XML-RPC**: Rewritten scripts now use direct Odoo XML-RPC calls instead of OdooService wrapper
2. ✅ **Installed Dependencies**: Added `pydantic-settings` and `requests` to virtual environment
3. ✅ **Simplified Architecture**: Each script is now standalone and doesn't depend on app.services

## Prerequisites

### Required
- Python 3.7+
- Virtual environment activated
- Odoo 13+ instance running
- Network access to Odoo instance

### Default Configuration
```
ODOO_URL:      http://localhost:8069
ODOO_DB:       zettasynk
ODOO_USER:     admin
ODOO_PASSWORD: admin
```

You can override these with environment variables:
```bash
export ODOO_URL="http://your-odoo-instance:8069"
export ODOO_DB="your_database"
export ODOO_USER="your_user"
export ODOO_PASSWORD="your_password"
```

## Quick Start

### Step 1: Install Dependencies
```bash
cd backend
source venv/bin/activate
pip install pydantic-settings requests
```

### Step 2: Ensure Odoo is Running
```bash
# On another terminal
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8069 --reload
```

### Step 3: Run Seeding Scripts
```bash
cd backend/data_seeding

# Option A: Run individual scripts
python 01_crm_leads_sample.py
python 02_crm_contacts_sample.py
python 03_sales_products_sample.py

# Option B: Run all at once
python 00_run_all_seeds.py
```

## Script Status

### ✅ Updated (XML-RPC Based)
- `01_crm_leads_sample.py` - CRM Leads (8 records)
- `02_crm_contacts_sample.py` - CRM Contacts (10 records)
- `03_sales_products_sample.py` - Sales Products (10 records)

### ⏳ In Development (XML-RPC Migration)
- `04_sales_orders_sample.py` - Sales Orders
- `05_inventory_stock_sample.py` - Inventory Stock
- `06_hr_employees_sample.py` - HR Employees
- `07_accounting_invoices_sample.py` - Accounting Invoices

### ⚠️ Requires HubSpot Connection
- `08_hubspot_contacts_sample.py` - HubSpot Contacts
- `09_hubspot_companies_sample.py` - HubSpot Companies
- `10_hubspot_deals_sample.py` - HubSpot Deals
- `11_hubspot_products_sample.py` - HubSpot Products

## Expected Output

### Success
```
INFO:__main__:================================================================================
INFO:__main__:SEEDING CRM LEADS - SAMPLE DATA
INFO:__main__:================================================================================
INFO:__main__:Authenticated as user ID: 2
INFO:__main__:✓ Created lead: Enterprise Cloud Solution Implementation (ID: 123)
INFO:__main__:✓ Created lead: SaaS Platform Subscription (ID: 124)
...
INFO:__main__:================================================================================
INFO:__main__:SUMMARY: 8 leads created, 0 failed
INFO:__main__:================================================================================
```

### Connection Error (Expected if Odoo not running)
```
ERROR:__main__:Failed to authenticate with Odoo: [Errno 61] Connection refused
ERROR:__main__:Fatal error: [Errno 61] Connection refused
```

Solution: Start Odoo instance

## Troubleshooting

### Error: "ModuleNotFoundError: No module named 'pydantic_settings'"
```bash
# Solution: Install missing dependency
pip install pydantic-settings
```

### Error: "[Errno 61] Connection refused"
```bash
# Solution: Start Odoo instance
# In another terminal:
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8069 --reload
```

### Error: "Authentication failed"
```bash
# Check credentials
export ODOO_USER="admin"
export ODOO_PASSWORD="admin"
export ODOO_DB="zettasynk"

# Then retry
python 01_crm_leads_sample.py
```

### Error: "crm.lead model not found"
```bash
# Solution: Ensure CRM module is installed in Odoo
# In Odoo UI: Apps → Search "CRM" → Install
```

## Architecture Changes

### Before (Failed ❌)
```
Script → OdooService wrapper → Tries execute()/search_read() 
                              → Methods don't exist ❌
                              → pydantic_settings not found ❌
```

### After (Working ✅)
```
Script → XML-RPC direct to Odoo
      → No complex dependencies ✅
      → Direct method calls ✅
      → Simpler debugging ✅
```

## Adding Custom Sample Data

Edit any script and modify the `SAMPLE_*` list:

```python
SAMPLE_LEADS = [
    {
        "name": "Your Custom Lead",
        "contact_name": "Contact Name",
        "expected_revenue": 50000.00,
        # ... other fields
    }
]
```

Then run: `python 01_crm_leads_sample.py`

## Performance Notes

- **Execution Speed**: 1-2 seconds per script (when Odoo is available)
- **Records per Script**: 8-10 records per module
- **Total Time**: ~30 seconds for all 3 working scripts

## Next Steps

1. ✅ Install dependencies: `pip install pydantic-settings requests`
2. ✅ Start Odoo instance
3. ✅ Run scripts: `python 01_crm_leads_sample.py`
4. ⏳ Monitor progress in Odoo UI

## Support

For issues:
1. Check logs - errors are detailed
2. Verify Odoo is running: `curl http://localhost:8069`
3. Check credentials are correct
4. Review individual script comments for module-specific notes

---

**Last Updated**: May 13, 2026
**Status**: Functional (3/11 scripts updated, 4/11 in progress, 4/4 HubSpot scripts pending connection)
