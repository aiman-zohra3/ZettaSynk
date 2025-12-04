"""Webhook Handlers - Stub"""
from fastapi import APIRouter, Request

router = APIRouter()


@router.post("/hubspot")
async def hubspot_webhook(request: Request):
    """Handle HubSpot webhooks"""
    data = await request.json()
    return {"message": "HubSpot webhook received - TODO: Implement", "data": data}


@router.post("/odoo")
async def odoo_webhook(request: Request):
    """Handle Odoo webhooks"""
    data = await request.json()
    return {"message": "Odoo webhook received - TODO: Implement", "data": data}
