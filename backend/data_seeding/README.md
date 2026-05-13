# Data Seeding Scripts for Odoo and HubSpot

This directory contains Python scripts to automatically seed sample data into Odoo and HubSpot modules for testing and demonstration purposes.

## Overview

The data seeding scripts are organized by module and should be run in the specified order to maintain data relationships. Each script inserts realistic sample data that simulates common business scenarios.

## Scripts Structure

```
data_seeding/
├── 00_run_all_seeds.py                  # Master script - runs all seeds in order
├── 01_crm_leads_sample.py               # Odoo CRM Leads
├── 02_crm_contacts_sample.py            # Odoo CRM Contacts
├── 03_sales_products_sample.py          # Odoo Sales Products
├── 04_sales_orders_sample.py            # Odoo Sales Orders
├── 05_inventory_stock_sample.py         # Odoo Inventory Stock
├── 06_hr_employees_sample.py            # Odoo HR Employees & Leave Requests
├── 07_accounting_invoices_sample.py     # Odoo Accounting Invoices
├── 08_hubspot_contacts_sample.py        # HubSpot Contacts
├── 09_hubspot_companies_sample.py       # HubSpot Companies
├── 10_hubspot_deals_sample.py           # HubSpot Deals
├── 11_hubspot_products_sample.py        # HubSpot Products
└── README.md                             # This file
```

## Prerequisites

- Python 3.7+
- Odoo instance configured and accessible
- HubSpot API key configured (optional, only if seeding HubSpot data)
- All dependencies from `requirements.txt` installed

### Environment Setup

```bash
cd /path/to/zettasynk/backend
source venv/bin/activate
pip install -r requirements.txt
```

## Quick Start

### Option 1: Run All Scripts (Recommended)

Run all seeding scripts in the correct order with a single command:

```bash
cd backend/data_seeding
python 00_run_all_seeds.py
```

This will execute all scripts sequentially and provide a comprehensive summary at the end.

### Option 2: Run Individual Scripts

Run specific seeding scripts one at a time:

```bash
cd backend/data_seeding

# Seed CRM Leads
python 01_crm_leads_sample.py

# Seed CRM Contacts
python 02_crm_contacts_sample.py

# Seed Sales Products
python 03_sales_products_sample.py

# And so on...
```

## Script Details

### Odoo Modules

#### 1. CRM Leads (01_crm_leads_sample.py)
- **Records**: 8 sample leads
- **Fields**: Name, Contact, Company, Email, Phone, Revenue, Probability, Description
- **Output**: Creates opportunities in different stages

#### 2. CRM Contacts (02_crm_contacts_sample.py)
- **Records**: 5 companies + 5 individual contacts
- **Fields**: Name, Email, Phone, Website, Location, Type (Company/Individual)
- **Dependencies**: None (can run independently)
- **Note**: CRM leads reference these contacts

#### 3. Sales Products (03_sales_products_sample.py)
- **Records**: 10 sample products
- **Types**: Services (7), Products (3)
- **Fields**: Name, SKU, List Price, Cost Price, Type, Description
- **Output**: Product catalog ready for orders

#### 4. Sales Orders (04_sales_orders_sample.py)
- **Records**: 5 sample sales orders
- **Dependencies**: Requires existing products and customers
- **Fields**: Partner, Order Date, Line Items, Total Amount, Status
- **Status**: Mix of draft, sale, and done states

#### 5. Inventory Stock (05_inventory_stock_sample.py)
- **Records**: Stock adjustments for storable products
- **Dependencies**: Requires products from script #3
- **Fields**: Product, Location, Quantity
- **Note**: Only works with products marked as storable

#### 6. HR Employees (06_hr_employees_sample.py)
- **Records**: 8 employees + 2 leave requests
- **Employee Fields**: Name, Email, Phone, Job Title, Department, Birthday
- **Leave Fields**: Employee, Dates, Type, Days, Status
- **Output**: Complete HR module setup

#### 7. Accounting Invoices (07_accounting_invoices_sample.py)
- **Records**: 5 sample invoices
- **Dependencies**: Requires customers and products
- **Fields**: Partner, Invoice Date, Line Items, Amount, Status
- **Status**: Mix of draft and posted invoices

### HubSpot Modules

#### 8. HubSpot Contacts (08_hubspot_contacts_sample.py)
- **Records**: 8 sample contacts
- **Fields**: First Name, Last Name, Email, Phone, Job Title, Lifecycle Stage
- **Prerequisites**: HubSpot connection configured in Admin → Connectors

#### 9. HubSpot Companies (09_hubspot_companies_sample.py)
- **Records**: 8 sample companies
- **Fields**: Name, Domain, Phone, Website, Location, Industry, Size
- **Prerequisites**: HubSpot connection configured

#### 10. HubSpot Deals (10_hubspot_deals_sample.py)
- **Records**: 8 sample deals
- **Fields**: Deal Name, Amount, Stage, Close Date, Description
- **Prerequisites**: HubSpot connection configured
- **Stages**: Various stages from appointment scheduled to negotiation

#### 11. HubSpot Products (11_hubspot_products_sample.py)
- **Records**: 10 sample products
- **Fields**: Name, SKU, Price, Quantity, Type, Description
- **Prerequisites**: HubSpot connection configured

## Execution Order

The scripts should be executed in this specific order to maintain data relationships:

1. **CRM Leads** - Creates initial lead opportunities
2. **CRM Contacts** - Creates customer and contact records
3. **Sales Products** - Sets up product catalog
4. **Sales Orders** - Creates orders linking products and customers
5. **Inventory Stock** - Sets stock levels for products
6. **HR Employees** - Creates employee records
7. **Accounting Invoices** - Creates invoices from orders
8. **HubSpot Contacts** - Seeds HubSpot contact records
9. **HubSpot Companies** - Seeds HubSpot company records
10. **HubSpot Deals** - Seeds HubSpot deals
11. **HubSpot Products** - Seeds HubSpot products

## Sample Data Included

### Contact Information
- 8 business contacts across various industries
- 5 companies with realistic business profiles
- Diverse locations (San Francisco, Austin, New York, Chicago, Denver, Seattle, Boston, San Diego)

### Sales Data
- 10 different service and product offerings
- Price range from $150/hour to $100,000 annually
- 5 realistic sales orders with various stages

### Business Scenarios
- Enterprise cloud infrastructure implementation
- SaaS platform subscriptions
- Mobile app development projects
- Data analytics implementations
- E-commerce migrations
- API integrations
- Security audits
- Training programs

### Financial Data
- Total pipeline value: ~$365,000
- Mix of draft and confirmed deals
- Various discount and pricing scenarios

## Configuration

### Odoo Configuration

Ensure your Odoo connection is configured:

```python
# Check backend/app/config.py
ODOO_URL = "http://localhost:8069"  # Or your Odoo instance
ODOO_DB = "zettasynk"               # Your database name
ODOO_USER = "admin"
ODOO_PASSWORD = "your_password"
```

### HubSpot Configuration

Configure HubSpot in the admin panel:

1. Go to **Admin** → **Connectors**
2. Click **+ Add HubSpot Connection**
3. Provide your HubSpot API key
4. Test the connection

## Output and Logging

Each script provides detailed logging output:

```
✓ Created lead: Enterprise Cloud Solution Implementation (ID: 123)
✓ Created contact: TechCorp Industries (ID: 456)
✓ Created product: Enterprise Cloud Hosting (ID: 789)
...

==================================================
SUMMARY: 10 leads created, 0 failed
==================================================
```

## Error Handling

If a script fails:

1. Check the error message in the output
2. Verify prerequisites are met
3. Check Odoo/HubSpot connection status
4. Review individual script logs
5. Run the script again

### Common Issues

**"No Odoo connection available"**
- Verify Odoo instance is running
- Check configuration in `app/config.py`
- Test connection manually

**"No HubSpot connection available"**
- Configure HubSpot in Admin → Connectors
- Verify API key is valid
- Check HubSpot account permissions

**"Module not found"**
- Ensure Odoo modules are installed
- Check module dependencies
- Review Odoo error logs

## Data Cleanup

To clean up seeded data:

1. For Odoo: Use standard delete operations in Odoo UI or backend SQL queries
2. For HubSpot: Use HubSpot's bulk delete features or individual record deletion
3. Or recreate a fresh database backup

## Customization

To modify the sample data:

1. Edit the `SAMPLE_*` dictionaries in each script
2. Adjust field values, add/remove records
3. Run the script again to insert the modified data

Example:
```python
SAMPLE_LEADS = [
    {
        "name": "Your Custom Lead Name",
        "expected_revenue": 100000.00,
        "probability": 80,
        # ... other fields
    }
]
```

## Advanced Usage

### Run with Custom Parameters

Create wrapper scripts to run with specific parameters:

```bash
#!/bin/bash
# seed_development.sh
cd backend/data_seeding
python 00_run_all_seeds.py --environment=development
```

### Batch Processing

For large-scale seeding, modify scripts to increase batch sizes:

```python
# Example: seed_with_custom_limit.py
SAMPLE_LEADS *= 10  # Generate 10x more sample data
```

### Integration with CI/CD

Add to your deployment pipeline:

```yaml
# Example GitLab CI
seed_data:
  stage: deploy
  script:
    - cd backend/data_seeding
    - python 00_run_all_seeds.py
```

## Support and Troubleshooting

For issues or questions:

1. Check the detailed logs for error messages
2. Review individual script documentation in script header comments
3. Verify all prerequisites are met
4. Test individual components before running full seeding

## Performance Notes

- **Execution Time**: Typically 2-5 minutes for all scripts
- **Database Load**: Minimal impact on production systems
- **Network**: Ensure stable connection for HubSpot APIs
- **Timeout**: Default timeout is 60 seconds per script

## Version Compatibility

- **Odoo**: v13+
- **Python**: 3.7+
- **HubSpot API**: v3+

## License

These scripts are part of the ZettaSync project and are provided as-is for development and testing purposes.

## Changelog

### Version 1.0 (2026-05-13)
- Initial release
- 11 seeding scripts for Odoo and HubSpot
- Master orchestration script
- Comprehensive error handling and logging
