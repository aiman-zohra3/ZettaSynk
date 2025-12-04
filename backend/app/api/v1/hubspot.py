"""HubSpot API Endpoints - Stub"""
from fastapi import APIRouter

router = APIRouter()


@router.get("/contacts")
async def get_contacts():
    """Get HubSpot contacts"""
    return {"message": "HubSpot contacts endpoint - TODO: Implement"}


@router.post("/contacts")
async def create_contact():
    """Create HubSpot contact"""
    return {"message": "Create contact endpoint - TODO: Implement"}


@router.get("/deals")
async def get_deals():
    """Get HubSpot deals"""
    return {"message": "HubSpot deals endpoint - TODO: Implement"}
