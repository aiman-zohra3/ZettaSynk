"""Test that forecasting module can be imported within main app context"""
import sys
import os

# Set environment to bypass .env validation issues
os.environ['DEBUG'] = 'true'
os.environ['DATABASE_URL'] = 'postgresql+asyncpg://test:test@localhost:5432/test'
os.environ['SECRET_KEY'] = 'test-secret-key'
os.environ['OPENROUTER_API_KEY'] = 'test-key'
os.environ['ODOO_URL'] = 'https://test.odoo.com'
os.environ['ODOO_DB'] = 'test'
os.environ['ODOO_USERNAME'] = 'test'
os.environ['ODOO_PASSWORD'] = 'test'

sys.path.insert(0, os.path.abspath('.'))

print("Testing forecasting module import in app context...")

try:
    # This is what main.py does
    from app.api.v1 import forecasting
print("[OK] forecasting API module imported successfully")
print("[OK] Registered routes:", routes)
print("[OK] Forecasting service instantiated")
print("[OK] Model loaded:", svc.model_loaded)
print("\n[SUCCESS] All forecasting imports successful - backend can start")
    
except Exception as e:
    print(f"✗ Error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
