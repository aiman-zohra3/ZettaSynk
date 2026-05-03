"""Test API with correct prefix"""
import sys, os
sys.path.insert(0, os.path.abspath('.'))
os.environ['DEBUG'] = 'false'

from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.api.v1.forecasting import router as forecasting_router
from app.services.forecasting_service import ForecastingService

# Initialize service
svc = ForecastingService()
print(f"Model loaded: {svc.model_loaded}")

# Create app
app = FastAPI()
app.include_router(forecasting_router, prefix="/api/v1/forecasting")

client = TestClient(app)

print("\nAPI Tests:")
tests = [
    ("/api/v1/forecasting/model/status", "GET"),
    ("/api/v1/forecasting/dashboard?days=7", "GET"),
    ("/api/v1/forecasting/categories", "GET"),
    ("/api/v1/forecasting/forecast", "POST"),
    ("/api/v1/forecasting/insights", "GET"),
    ("/api/v1/forecasting/data/summary", "GET"),
]
for path, method in tests:
    try:
        resp = client.get(path) if method == "GET" else client.post(path, json={"periods": 7})
        print(f"  {method} {path}: {resp.status_code}")
        if resp.status_code == 200:
            data = resp.json()
            if 'predictions' in data:
                print(f"    predictions: {len(data['predictions'])}")
            if 'categories' in data:
                print(f"    categories: {len(data['categories'])}")
            if 'insights' in data:
                print(f"    insights: {len(data['insights'])}")
    except Exception as e:
        print(f"  {method} {path}: ERROR - {e}")

print("\nAll API endpoints tested.")
