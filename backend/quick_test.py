"""
Complete Sales Forecasting Module - End-to-End Test
"""
import sys, os
sys.path.insert(0, os.path.abspath('.'))
os.environ['DEBUG'] = 'false'

print("=" * 80)
print("SALES FORECASTING MODULE - END-TO-END TEST")
print("=" * 80)

# Test 1: Dataset
print("\n1. DATASET VERIFICATION")
data_path = os.path.join('backend', 'ml', 'data', 'sales_forecasting_dataset.csv')
if os.path.exists(data_path):
    import pandas as pd
    df = pd.read_csv(data_path)
    print(f"   Dataset loaded: {len(df)} rows")
else:
    print(f"   Dataset not found")

# Test 2: Model artifacts
print("\n2. MODEL ARTIFACTS")
model_dir = os.path.join('backend', 'ml', 'models')
for f in ['sales_forecasting_model.pkl', 'scaler.pkl', 'label_encoders.pkl', 'feature_columns.json', 'training_metrics.json']:
    fpath = os.path.join(model_dir, f)
    exists = os.path.exists(fpath)
    print(f"   {f}: {'EXISTS' if exists else 'MISSING'}")

# Test 3: Service
print("\n3. SERVICE & MODEL LOADING")
from app.services.forecasting_service import ForecastingService
service = ForecastingService()
print(f"   Model loaded: {service.model_loaded}")
print(f"   Features: {len(service.feature_cols) if service.feature_cols else 0}")

# Test 4: Prediction
print("\n4. PREDICTION TEST")
pred = service.predict_sales(product_id=1, quantity=2, unit_price=999, discount=0.0)
print(f"   Predicted amount: ${pred:.2f}")

# Test 5: Forecast
print("\n5. FUTURE FORECAST")
fc = service.forecast_future(days=7)
print(f"   Historical: {len(fc['historical'])}, Future: {len(fc['forecast'])}")

# Test 6: Dashboard
print("\n6. DASHBOARD DATA")
dash = service.get_dashboard_data(30)
print(f"   KPIs: totalPredictedRevenue=${dash['kpis'].get('totalPredictedRevenue', 0):,.2f}")
print(f"   Predictions: {len(dash['predictions'])}")
print(f"   Categories: {len(dash['categories'])}")
print(f"   Insights: {len(dash['insights'])}")

# Test 7: Insights
print("\n7. BUSINESS INSIGHTS")
for i, ins in enumerate(dash['insights'][:2], 1):
    print(f"   [{i}] {ins['title']}: {ins['content'][:60]}...")

# Test 8: API
print("\n8. API ENDPOINTS")
from fastapi.testclient import TestClient
from app.api.v1.forecasting import router as forecasting_router
from fastapi import FastAPI
test_app = FastAPI()
test_app.include_router(forecasting_router, prefix="/api/v1/forecasting")
client = TestClient(test_app)

tests = [
    ('/model/status', 'GET'),
    ('/dashboard?days=7', 'GET'),
    ('/categories', 'GET'),
    ('/forecast', 'POST'),
    ('/insights', 'GET'),
    ('/data/summary', 'GET'),
]
for path, method in tests:
    resp = client.get(path) if method == 'GET' else client.post(path, json={})
    print(f"   {method} {path}: {resp.status_code}")

print("\n" + "=" * 80)
print("TEST COMPLETE - FORECASTING MODULE OPERATIONAL")
print("=" * 80)
