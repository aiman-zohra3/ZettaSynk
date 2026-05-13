# Quick Reference Guide - Data Seeding Scripts

## Running All Scripts

```bash
cd backend/data_seeding
python 00_run_all_seeds.py
```

## Scripts at a Glance

| # | Script | Module | Records | Dependencies |
|---|--------|--------|---------|--------------|
| 1 | `01_crm_leads_sample.py` | CRM Leads | 8 | None |
| 2 | `02_crm_contacts_sample.py` | CRM Contacts | 10 | None |
| 3 | `03_sales_products_sample.py` | Sales Products | 10 | None |
| 4 | `04_sales_orders_sample.py` | Sales Orders | 5 | Scripts #2, #3 |
| 5 | `05_inventory_stock_sample.py` | Inventory | 2+ | Script #3 |
| 6 | `06_hr_employees_sample.py` | HR | 8+2 | None |
| 7 | `07_accounting_invoices_sample.py` | Accounting | 5 | Scripts #2, #3 |
| 8 | `08_hubspot_contacts_sample.py` | HubSpot Contacts | 8 | HubSpot Connection |
| 9 | `09_hubspot_companies_sample.py` | HubSpot Companies | 8 | HubSpot Connection |
| 10 | `10_hubspot_deals_sample.py` | HubSpot Deals | 8 | HubSpot Connection |
| 11 | `11_hubspot_products_sample.py` | HubSpot Products | 10 | HubSpot Connection |

## Run Individual Scripts

```bash
# CRM Module
python 01_crm_leads_sample.py
python 02_crm_contacts_sample.py

# Sales Module
python 03_sales_products_sample.py
python 04_sales_orders_sample.py

# Inventory Module
python 05_inventory_stock_sample.py

# HR Module
python 06_hr_employees_sample.py

# Accounting Module
python 07_accounting_invoices_sample.py

# HubSpot Module
python 08_hubspot_contacts_sample.py
python 09_hubspot_companies_sample.py
python 10_hubspot_deals_sample.py
python 11_hubspot_products_sample.py
```

## Sample Data Summary

### Odoo Data
- **CRM**: 8 leads + 10 contacts (5 companies, 5 individuals)
- **Sales**: 10 products + 5 orders
- **HR**: 8 employees + 2 leave requests
- **Accounting**: 5 invoices
- **Inventory**: Stock adjustments for products

### HubSpot Data
- **Contacts**: 8 individual contacts
- **Companies**: 8 company accounts
- **Deals**: 8 sales deals ($15K-$100K each)
- **Products**: 10 products ($150-$15,000)

### Total Records
- **Total**: 95+ sample records
- **Business Coverage**: Leads → Customers → Orders → Invoices
- **Pipeline Value**: ~$365,000

## Prerequisites Checklist

- [ ] Odoo instance is running
- [ ] Database is configured
- [ ] Python 3.7+ installed
- [ ] Virtual environment activated
- [ ] `requirements.txt` dependencies installed
- [ ] HubSpot connection configured (optional, for HubSpot scripts)

## Expected Output

```
✓ Created lead: Enterprise Cloud Solution Implementation (ID: 123)
✓ Created contact: TechCorp Industries (ID: 456)
✓ Created product: Enterprise Cloud Hosting (ID: 789)
...

==================================================
SUMMARY: 8 leads created, 0 failed
==================================================
```

## Quick Troubleshooting

| Issue | Solution |
|-------|----------|
| "No Odoo connection" | Check Odoo is running, verify config.py |
| "No HubSpot connection" | Configure in Admin → Connectors |
| "Module not found" | Verify Odoo module is installed |
| "Permission denied" | Check user permissions in Odoo |
| "Timeout error" | Increase timeout value, check network |

## Files Created

```
backend/data_seeding/
├── 00_run_all_seeds.py                    (Master orchestrator)
├── 01_crm_leads_sample.py                 (8 leads)
├── 02_crm_contacts_sample.py              (10 contacts)
├── 03_sales_products_sample.py            (10 products)
├── 04_sales_orders_sample.py              (5 orders)
├── 05_inventory_stock_sample.py           (Stock adjustments)
├── 06_hr_employees_sample.py              (8 employees + leaves)
├── 07_accounting_invoices_sample.py       (5 invoices)
├── 08_hubspot_contacts_sample.py          (8 contacts)
├── 09_hubspot_companies_sample.py         (8 companies)
├── 10_hubspot_deals_sample.py             (8 deals)
├── 11_hubspot_products_sample.py          (10 products)
├── README.md                              (Full documentation)
└── QUICKREF.md                            (This file)
```

## Sample Data Highlights

### Companies Seeded
- TechCorp Industries
- Digital Innovations LLC
- StartUp Ventures Inc
- Financial Solutions Group
- Retail Solutions Co
- Integration Partners LLC
- Corporate Learning Solutions
- Healthcare Innovations Inc

### Products Seeded
- Enterprise Cloud Hosting ($5,000/yr)
- SaaS Platform ($2,000/mo)
- Custom Development ($150/hr)
- Data Analytics Platform ($10,000/yr)
- Mobile App Consultation ($5,000)
- API Integration ($3,500)
- Security Audit ($8,000)
- Training Program ($500/participant)
- Hardware Bundle ($15,000)
- Support & Maintenance ($3,000/yr)

## Next Steps

1. Run the master script: `python 00_run_all_seeds.py`
2. Verify data in Odoo UI
3. Verify data in HubSpot portal
4. Start using the seeded data for testing
5. Refer to README.md for detailed information

---
Last Updated: 2026-05-13
