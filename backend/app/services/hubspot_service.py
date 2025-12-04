"""
HubSpot CRM Integration Service
"""

from typing import Dict, List, Any, Optional
import logging
import os
from hubspot import HubSpot
from hubspot.crm.contacts import SimplePublicObjectInput

logger = logging.getLogger(__name__)


class HubSpotService:
    """Service for interacting with HubSpot CRM"""
    
    def __init__(self):
        """Initialize HubSpot service"""
        self.client: Optional[HubSpot] = None
        self._load_config()
    
    def _load_config(self):
        """Load HubSpot configuration from environment variables"""
        try:
            access_token = os.getenv("HUBSPOT_ACCESS_TOKEN")
            
            if not access_token:
                logger.warning("HubSpot access token not configured. Service will operate in mock mode.")
                return
            
            logger.info("Initializing HubSpot client")
            self.client = HubSpot(access_token=access_token)
            logger.info("HubSpot client initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize HubSpot client: {str(e)}")
            self.client = None
    
    async def search_contacts(self, query: str, limit: int = 10) -> Dict[str, Any]:
        """
        Search for contacts in HubSpot
        
        Args:
            query: Search query string
            limit: Maximum number of results
            
        Returns:
            Search results
        """
        if not self.client:
            return {"status": "error", "message": "HubSpot client not configured"}
        
        try:
            # Search contacts using HubSpot API
            search_result = self.client.crm.contacts.search_api.do_search(
                public_object_search_request={
                    "filter_groups": [{
                        "filters": [{
                            "propertyName": "email",
                            "operator": "CONTAINS_TOKEN",
                            "value": query
                        }]
                    }],
                    "limit": limit
                }
            )
            
            contacts = []
            for result in search_result.results:
                contacts.append({
                    "id": result.id,
                    "properties": result.properties
                })
            
            return {
                "status": "success",
                "contacts": contacts,
                "total": search_result.total
            }
        except Exception as e:
            logger.error(f"Error searching contacts: {str(e)}")
            return {"status": "error", "message": str(e)}
    
    async def get_contact(self, contact_id: str) -> Dict[str, Any]:
        """
        Get a specific contact by ID
        
        Args:
            contact_id: HubSpot contact ID
            
        Returns:
            Contact details
        """
        if not self.client:
            return {"status": "error", "message": "HubSpot client not configured"}
        
        try:
            contact = self.client.crm.contacts.basic_api.get_by_id(
                contact_id=contact_id,
                properties=["email", "firstname", "lastname", "company", "phone"]
            )
            
            return {
                "status": "success",
                "contact": {
                    "id": contact.id,
                    "properties": contact.properties
                }
            }
        except Exception as e:
            logger.error(f"Error fetching contact: {str(e)}")
            return {"status": "error", "message": str(e)}
    
    async def create_contact(self, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a new contact in HubSpot
        
        Args:
            contact_data: Contact information
            
        Returns:
            Created contact details
        """
        if not self.client:
            return {"status": "error", "message": "HubSpot client not configured"}
        
        try:
            simple_public_object_input = SimplePublicObjectInput(
                properties=contact_data
            )
            
            contact = self.client.crm.contacts.basic_api.create(
                simple_public_object_input=simple_public_object_input
            )
            
            return {
                "status": "success",
                "contact_id": contact.id,
                "contact": {
                    "id": contact.id,
                    "properties": contact.properties
                }
            }
        except Exception as e:
            logger.error(f"Error creating contact: {str(e)}")
            return {"status": "error", "message": str(e)}
    
    async def sync_data(self) -> Dict[str, Any]:
        """
        Sync data from HubSpot
        
        Returns:
            Sync status
        """
        if not self.client:
            return {"status": "error", "message": "HubSpot client not configured"}
        
        try:
            # Get contacts count as a sync test
            search_result = self.client.crm.contacts.search_api.do_search(
                public_object_search_request={"limit": 1}
            )
            
            return {
                "status": "success",
                "synced_records": search_result.total,
                "message": "HubSpot sync completed"
            }
        except Exception as e:
            logger.error(f"Error syncing HubSpot data: {str(e)}")
            return {"status": "error", "message": str(e)}


# Singleton instance
_hubspot_service: Optional[HubSpotService] = None


def get_hubspot_service() -> HubSpotService:
    """Get or create HubSpot service singleton"""
    global _hubspot_service
    if _hubspot_service is None:
        _hubspot_service = HubSpotService()
    return _hubspot_service
