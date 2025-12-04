"""Sync API Endpoints - Stub"""
from fastapi import APIRouter

router = APIRouter()


@router.post("/trigger")
async def trigger_sync():
    """Trigger data synchronization"""
    return {"message": "Sync triggered - TODO: Implement"}


@router.get("/status")
async def get_sync_status():
    """Get synchronization status"""
    return {
        "status": "idle",
        "last_sync": None,
        "message": "TODO: Implement sync status tracking"
    }
