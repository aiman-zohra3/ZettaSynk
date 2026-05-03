"""Sales Forecasting API Endpoints"""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
import logging

from app.services.forecasting_service import get_forecasting_service

router = APIRouter()
logger = logging.getLogger(__name__)


class ForecastingRequest(BaseModel):
    category_id: Optional[int] = None
    product_id: Optional[int] = None
    periods: int = 12
    method: str = "arima"


@router.get("/categories")
def get_category_performance(
    limit: int = Query(20, ge=1, le=100)
):
    """Get sales performance by category"""
    try:
        service = get_forecasting_service()
        result = service.get_category_performance(limit=limit)
        return {"success": True, "data": result}
    except Exception as e:
        logger.error(f"Error fetching category performance: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/forecast")
def generate_forecast(request: ForecastingRequest):
    """Generate sales forecast"""
    try:
        service = get_forecasting_service()
        result = service.generate_forecast(
            category_id=request.category_id,
            product_id=request.product_id,
            periods=request.periods,
            method=request.method
        )
        return {"success": True, "data": result}
    except Exception as e:
        logger.error(f"Error generating forecast: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dashboard")
def get_forecasting_dashboard():
    """Get forecasting dashboard data"""
    try:
        service = get_forecasting_service()
        result = service.get_dashboard_data()
        return {"success": True, "data": result}
    except Exception as e:
        logger.error(f"Error fetching dashboard: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/accuracy")
def get_forecast_accuracy(
    category_id: Optional[int] = None,
    days: int = Query(30, ge=1, le=365)
):
    """Get forecast accuracy metrics"""
    try:
        service = get_forecasting_service()
        result = service.get_accuracy_metrics(category_id=category_id, days=days)
        return {"success": True, "data": result}
    except Exception as e:
        logger.error(f"Error fetching accuracy: {e}")
        raise HTTPException(status_code=500, detail=str(e))
