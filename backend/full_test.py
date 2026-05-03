import sys, os
sys.path.insert(0, os.path.abspath('.'))
os.environ['DEBUG'] = 'false'

from app.services.forecasting_service import ForecastingService
f = ForecastingService()

print("=== Service status ===")
print(f"Model loaded: {f.model_loaded}")
print(f"Feature cols: {len(f.feature_cols) if f.feature_cols else 0}")

print("\n=== Category performance ===")
cats = f._get_category_performance_from_odoo()
print(f"Categories: {len(cats)}")
for c in cats[:5]:
    print(f"  ID={c['id']}, Name={c['name']}, Sales=${c['total_sales']:,.2f} ({c['percentage']}%)")

print("\n=== Dashboard data (7 days) ===")
data = f.get_dashboard_data(7)
print(f"KPIs: {data['kpis']}")
print(f"Predictions: {len(data['predictions'])}")
print(f"Categories: {len(data['categories'])}")
print(f"Insights: {len(data['insights'])}")
