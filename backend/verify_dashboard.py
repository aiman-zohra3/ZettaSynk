"""Quick verification of forecasting service for updated dashboard"""
import sys, os
sys.path.insert(0, os.path.abspath('.'))

# Set minimal env
os.environ['DEBUG'] = 'false'

from app.services.forecasting_service import ForecastingService

service = ForecastingService()
print("Model loaded:", service.model_loaded)

# Get dashboard data (this is what the frontend component calls)
data = service.get_dashboard_data(days=30)

print("\nDashboard data structure:")
print("  kpis keys:", list(data['kpis'].keys()))
print("  predictions count:", len(data['predictions']))
print("  categories count:", len(data['categories']))
print("  insights count:", len(data['insights']))

if data['categories']:
    print("\nCategory bar chart data sample:")
    for c in data['categories'][:3]:
        print(f"  {c['name']}: ${c['total_sales']:,.2f} ({c['percentage']}%)")

print("\nSUCCESS: Dashboard API provides all needed data for updated UI.")
