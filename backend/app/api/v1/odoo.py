"""Odoo API Endpoints - Stub"""
from fastapi import APIRouter

router = APIRouter()


@router.get("/inventory")
async def get_inventory():
    """Get Odoo inventory"""
    return {"message": "Odoo inventory endpoint - TODO: Implement"}


@router.get("/sales-orders")
async def get_sales_orders():
    """Get Odoo sales orders"""
    return {"message": "Odoo sales orders endpoint - TODO: Implement"}
