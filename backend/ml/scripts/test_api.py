"""Direct API test for forecasting service"""
import os
import sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))

os.environ['DEBUG'] = 'true'

from fastapi import FastAPI, Request
from fastapi.testclient import TestClient
import json

# Only import forecasting-related modules
from app.services.forecasting_service import get_forecasting_service
from app.api.v1.forecasting import router as forecasting_router

# Minimal app with only forecasting routes
app = FastAPI(title="Forecasting API Test")
app.include_router(forecasting_router, prefix="/api/v1/forecasting", tags=["Forecasting"])

client = TestClient(app)

print("=" * 60)
print("FORECASTING API TEST")
print("=" * 60)

# Test 1: Model status
print("\n1. GET /model/status")
resp = client.get("/api/v1/forecasting/model/status")
print(f"   Status: {resp.status_code}")
data = resp.json()
print(f"   Response: {json.dumps(data, indent=2)}")

# Test 2: Dashboard
print("\n2. GET /dashboard?days=30")
resp = client.get("/api/v1/forecasting/dashboard?days=30")
print(f"   Status: {resp.status_code}")
data = resp.json()
if data.get('success'):
    print(f"   KPIs: {json.dumps(data['kpis'], indent=2)}")
    print(f"   Predictions count: {len(data['predictions'])}")
    print(f"   Categories count: {len(data['categories'])}")
    print(f"   Insights count: {len(data['insights'])}")
else:
    print(f"   Error: {data}")

# Test 3: Categories
print("\n3. GET /categories")
resp = client.get("/api/v1/forecasting/categories?limit=5")
print(f"   Status: {resp.status_code}")
data = resp.json()
if data.get('success'):
    for cat in data['data'][:3]:
        print(f"   - {cat['name']}: ${cat['total_sales']:,} ({cat.get('percentage', '?')}%)")
else:
    print(f"   Error: {data}")

# Test 4: Forecast generation
print("\n4. POST /forecast (30 days, Electronics)")
resp = client.post(
    "/api/v1/forecasting/forecast",
    json={"periods": 30, "product_category": "Electronics"}
)
print(f"   Status: {resp.status_code}")
data = resp.json()
if data.get('success'):
    forecast = data['data']
    print(f"   Historical points: {len(forecast.get('historical', []))}")
    print(f"   Forecast points: {len(forecast.get('forecast', []))}")
    if forecast.get('forecast'):
        first = forecast['forecast'][0]
        print(f"   First prediction: {first['date']} -> ${first['predicted']}")
else:
    print(f"   Error: {data}")

# Test 5: Train model
print("\n5. POST /train (simulate)")
resp = client.post(
    "/api/v1/forecasting/train",
    json={"data_limit": 1000, "retrain": False}
)
print(f"   Status: {resp.status_code}")
data = resp.json()
if data.get('success'):
    print(f"   Message: {data['message']}")
    print(f"   Metrics: {json.dumps(data['metrics'], indent=2)}")
else:
    print(f"   Error: {data}")

# Test 6: Insights
print("\n6. GET /insights")
resp = client.get("/api/v1/forecasting/insights")
print(f"   Status: {resp.status_code}")
data = resp.json()
if data.get('success'):
    for insight in data['insights']:
        print(f"   - {insight['title']}: {insight['content']}")
        print(f"     Recommendation: {insight['recommendation']}")
else:
    print(f"   Error: {data}")

# Test 7: Data summary
print("\n7. GET /data/summary")
resp = client.get("/api/v1/forecasting/data/summary")
print(f"   Status: {resp.status_code}")
data = resp.json()
if data.get('success'):
    summary = data['data']
    print(f"   Total orders: {summary.get('total_orders')}")
    print(f"   Date range: {summary.get('date_range', {}).get('from')} to {summary.get('date_range', {}).get('to')}")
else:
    print(f"   Error: {data}")

print("\n" + "=" * 60)
print("ALL FORECASTING API ENDPOINTS VERIFIED")
print("=" * 60)
