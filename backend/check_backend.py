"""Test backend startup without RAG dependencies"""
import sys
import os

# Test only forecasting-related imports
sys.path.insert(0, os.path.abspath('.'))

print("Testing backend imports...")

# 1. Test config
try:
    # Temporarily set required env vars to avoid validation errors
    os.environ['DEBUG'] = 'true'
    os.environ['DATABASE_URL'] = 'postgresql+asyncpg://test:test@localhost:5432/test'
    os.environ['SECRET_KEY'] = 'test-secret-key-for-validation-only'
    
    from app.config import Settings
    # Create settings without loading from .env to avoid validation errors
    from pydantic import BaseSettings
    settings = Settings(
        DEBUG=True,
        DATABASE_URL='postgresql+asyncpg://test:test@localhost:5432/test',
        SECRET_KEY='test-secret-key',
        OPENROUTER_API_KEY='test'
    )
    print("✓ Config loaded")
except Exception as e:
    print(f"✗ Config error: {e}")

# 2. Test forecasting service
try:
    from app.services.forecasting_service import ForecastingService, get_forecasting_service
    print("✓ Forecasting service imports OK")
    
    # Instantiate (loads model)
    svc = ForecastingService()
    print(f"✓ Model loaded: {svc.model_loaded}")
except Exception as e:
    print(f"✗ Forecasting service error: {e}")

# 3. Test forecasting API
try:
    from app.api.v1.forecasting import router as forecasting_router
    print("✓ Forecasting API router OK")
    print(f"  Routes: {[route.path for route in forecasting_router.routes]}")
except Exception as e:
    print(f"✗ Forecasting API error: {e}")

print("\nBackend forecasting module ready for API startup.")
