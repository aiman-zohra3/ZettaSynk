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
    periods: int = 30
    product_category: Optional[str] = None


class TrainRequest(BaseModel):
    data_limit: Optional[int] = 1000
    retrain: Optional[bool] = False


@router.get("/dashboard")
def get_forecasting_dashboard(
    days: int = Query(30, ge=7, le=365)
):
    """Get forecasting dashboard data with all components"""
    try:
        service = get_forecasting_service()
        result = service.get_dashboard_data(days=days)
        return {"success": True, **result}
    except Exception as e:
        logger.error(f"Error fetching dashboard: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/categories")
def get_category_performance(
    limit: int = Query(20, ge=1, le=100)
):
    """Get sales performance by category from Odoo"""
    try:
        service = get_forecasting_service()
        categories = service._get_category_performance_from_odoo()
        return {"success": True, "data": categories[:limit]}
    except Exception as e:
        logger.error(f"Error fetching category performance: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/forecast")
def generate_forecast(request: ForecastingRequest):
    """Generate sales forecast"""
    try:
        service = get_forecasting_service()
        
        # Use ML model if available
        forecast_data = service.forecast_future(
            days=request.periods,
            product_id=request.product_id,
            category=request.product_category
        )
        
        return {
            "success": True,
            "data": forecast_data,
            "model": "RandomForest" if service.model_loaded else "Statistical"
        }
    except Exception as e:
        logger.error(f"Error generating forecast: {e}")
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


@router.post("/train")
def train_model(request: TrainRequest):
    """Train or retrain the forecasting model"""
    try:
        service = get_forecasting_service()
        result = service.train_model(data_limit=request.data_limit, retrain=request.retrain)
        return {
            "success": True,
            "message": "Model trained successfully",
            "metrics": result
        }
    except Exception as e:
        logger.error(f"Error training model: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/insights")
def get_business_insights():
    """Get AI-generated business insights"""
    try:
        service = get_forecasting_service()
        result = service.get_business_insights()
        return {"success": True, "insights": result}
    except Exception as e:
        logger.error(f"Error fetching insights: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/model/status")
def get_model_status():
    """Get current model status"""
    try:
        service = get_forecasting_service()
        result = service.get_model_status()
        return {"success": True, "data": result}
    except Exception as e:
        logger.error(f"Error fetching model status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/data/summary")
def get_data_summary():
    """Get summary of available sales data"""
    try:
        service = get_forecasting_service()
        result = service.get_data_summary()
        return {"success": True, "data": result}
    except Exception as e:
        logger.error(f"Error fetching data summary: {e}")
        raise HTTPException(status_code=500, detail=str(e))
