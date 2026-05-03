from app.services.forecasting_service import ForecastingService
f = ForecastingService()
cats = f._get_category_performance_from_odoo()
print(f"Categories: {len(cats)}")
for c in cats[:5]:
    print(f"  {c['name']}: ${c['total_sales']:,.2f} ({c['percentage']}%)")
