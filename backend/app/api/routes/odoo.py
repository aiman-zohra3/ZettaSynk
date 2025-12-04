"""
Odoo API Routes
Endpoints for fetching data from Odoo ERP
"""

from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List, Dict, Any
import logging

from app.services.odoo_service import get_odoo_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/odoo", tags=["odoo"])


@router.get("/health")
async def check_odoo_health():
    """Check Odoo connection health"""
    odoo_service = get_odoo_service()
    
    if not odoo_service.client:
        raise HTTPException(status_code=503, detail="Odoo service not configured")
    
    try:
        result = await odoo_service.sync_data()
        return {
            "status": "healthy",
            "connected": True,
            "models_count": result.get("synced_records", 0)
        }
    except Exception as e:
        logger.error(f"Odoo health check failed: {str(e)}")
        raise HTTPException(status_code=503, detail=f"Odoo connection failed: {str(e)}")


@router.get("/models")
async def get_odoo_models():
    """Get all available Odoo models"""
    odoo_service = get_odoo_service()
    
    if not odoo_service.client:
        raise HTTPException(status_code=503, detail="Odoo service not configured")
    
    try:
        models = odoo_service.client.get_models()
        return {
            "success": True,
            "data": models
        }
    except Exception as e:
        logger.error(f"Error fetching Odoo models: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/modules/stats")
async def get_module_stats():
    """Get statistics for each Odoo module"""
    odoo_service = get_odoo_service()
    
    if not odoo_service.client:
        raise HTTPException(status_code=503, detail="Odoo service not configured")
    
    try:
        modules_stats = []
        
        # Define modules to check with their corresponding Odoo models
        module_mappings = [
            {
                "name": "Blog",
                "model": "blog.post",
                "category": "WEBSITES",
                "description": "Content management, blog posts, articles"
            },
            {
                "name": "Sales",
                "model": "sale.order",
                "category": "SALES",
                "description": "Sales orders, quotations, pricing management"
            },
            {
                "name": "Accounting",
                "model": "account.move",
                "category": "FINANCE",
                "description": "General ledger, journal entries, financial reporting"
            },
            {
                "name": "Project",
                "model": "project.project",
                "category": "SERVICES",
                "description": "Project management, tasks, milestones"
            },
            {
                "name": "Appointments",
                "model": "calendar.event",
                "category": "SERVICES",
                "description": "Appointment scheduling, calendar management"
            },
            {
                "name": "Inventory",
                "model": "stock.quant",
                "category": "SUPPLY CHAIN",
                "description": "Stock management, warehousing, tracking"
            },
            {
                "name": "Email Marketing",
                "model": "mailing.mailing",
                "category": "MARKETING",
                "description": "Email campaigns, newsletters, automation"
            },
            {
                "name": "Employees",
                "model": "hr.employee",
                "category": "HUMAN RESOURCES",
                "description": "Employee database, organizational chart"
            },
            {
                "name": "Time Off",
                "model": "hr.leave",
                "category": "HUMAN RESOURCES",
                "description": "Leave management, vacation requests, approvals"
            },
            {
                "name": "Recruitment",
                "model": "hr.applicant",
                "category": "HUMAN RESOURCES",
                "description": "Job postings, applications, hiring pipeline"
            }
        ]
        
        for module in module_mappings:
            try:
                # Try to get record count for this model
                records = odoo_service.client.search_read(
                    module["model"],
                    [],
                    fields=["id"],
                    limit=0  # Just get count
                )
                
                # Get actual count with search
                count_result = odoo_service.client.execute_method(
                    module["model"],
                    "search_count",
                    []
                )
                
                modules_stats.append({
                    "name": module["name"],
                    "model": module["model"],
                    "category": module["category"],
                    "description": module["description"],
                    "status": "active",
                    "records": str(count_result) if count_result else "0",
                    "available": True
                })
            except Exception as e:
                logger.warning(f"Could not fetch stats for {module['name']}: {str(e)}")
                # Module exists but no access or no records
                modules_stats.append({
                    "name": module["name"],
                    "model": module["model"],
                    "category": module["category"],
                    "description": module["description"],
                    "status": "active",
                    "records": "0",
                    "available": True
                })
        
        return {
            "success": True,
            "data": modules_stats
        }
    except Exception as e:
        logger.error(f"Error fetching module stats: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/inventory")
async def get_inventory(
    product_id: Optional[str] = Query(None, description="Filter by product ID")
):
    """Get inventory data from Odoo"""
    odoo_service = get_odoo_service()
    
    if not odoo_service.client:
        raise HTTPException(status_code=503, detail="Odoo service not configured")
    
    try:
        result = await odoo_service.get_inventory(product_id)
        
        if result["status"] == "error":
            raise HTTPException(status_code=500, detail=result["message"])
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching inventory: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/partners")
async def get_partners(
    is_company: Optional[bool] = Query(None, description="Filter companies"),
    limit: int = Query(10, ge=1, le=100, description="Maximum records to return")
):
    """Get partners/customers from Odoo"""
    odoo_service = get_odoo_service()
    
    if not odoo_service.client:
        raise HTTPException(status_code=503, detail="Odoo service not configured")
    
    try:
        domain = []
        if is_company is not None:
            domain.append(("is_company", "=", is_company))
        
        partners = odoo_service.client.search_read(
            "res.partner",
            domain,
            fields=["name", "email", "phone", "city", "country_id"],
            limit=limit
        )
        
        return {
            "success": True,
            "data": partners,
            "count": len(partners)
        }
    except Exception as e:
        logger.error(f"Error fetching partners: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/products")
async def get_products(
    sale_ok: bool = Query(True, description="Can be sold"),
    limit: int = Query(10, ge=1, le=100, description="Maximum records to return")
):
    """Get products from Odoo"""
    odoo_service = get_odoo_service()
    
    if not odoo_service.client:
        raise HTTPException(status_code=503, detail="Odoo service not configured")
    
    try:
        domain = [("sale_ok", "=", sale_ok)] if sale_ok else []
        
        products = odoo_service.client.search_read(
            "product.product",
            domain,
            fields=["name", "list_price", "qty_available", "uom_id"],
            limit=limit
        )
        
        return {
            "success": True,
            "data": products,
            "count": len(products)
        }
    except Exception as e:
        logger.error(f"Error fetching products: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/employees")
async def get_employees(
    limit: int = Query(10, ge=1, le=100, description="Maximum records to return")
):
    """Get employees from Odoo"""
    odoo_service = get_odoo_service()
    
    if not odoo_service.client:
        raise HTTPException(status_code=503, detail="Odoo service not configured")
    
    try:
        employees = odoo_service.client.search_read(
            "hr.employee",
            [],
            fields=["name", "work_email", "work_phone", "job_title", "department_id"],
            limit=limit
        )
        
        return {
            "success": True,
            "data": employees,
            "count": len(employees)
        }
    except Exception as e:
        logger.error(f"Error fetching employees: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/sales-order")
async def create_sales_order(order_data: Dict[str, Any]):
    """Create a sales order in Odoo"""
    odoo_service = get_odoo_service()
    
    if not odoo_service.client:
        raise HTTPException(status_code=503, detail="Odoo service not configured")
    
    try:
        result = await odoo_service.create_sales_order(order_data)
        
        if result["status"] == "error":
            raise HTTPException(status_code=500, detail=result["message"])
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating sales order: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/search/{model}")
async def search_model(
    model: str,
    limit: int = Query(10, ge=1, le=100, description="Maximum records to return")
):
    """Generic search endpoint for any Odoo model"""
    odoo_service = get_odoo_service()
    
    if not odoo_service.client:
        raise HTTPException(status_code=503, detail="Odoo service not configured")
    
    try:
        records = odoo_service.client.search_read(
            model,
            [],
            fields=None,  # Get all fields
            limit=limit
        )
        
        return {
            "success": True,
            "model": model,
            "data": records,
            "count": len(records)
        }
    except Exception as e:
        logger.error(f"Error searching model {model}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/modules/{module_name}/records")
async def get_module_records(
    module_name: str,
    offset: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=100, description="Maximum records to return")
):
    """Get detailed records for a specific module"""
    odoo_service = get_odoo_service()
    
    if not odoo_service.client:
        raise HTTPException(status_code=503, detail="Odoo service not configured")
    
    # Module name to model mapping
    module_model_mapping = {
        "blog": "blog.post",
        "sales": "sale.order",
        "accounting": "account.move",
        "project": "project.project",
        "appointments": "calendar.event",
        "inventory": "stock.quant",
        "email-marketing": "mailing.mailing",
        "employees": "hr.employee",
        "time-off": "hr.leave",
        "recruitment": "hr.applicant",
    }
    
    model = module_model_mapping.get(module_name.lower())
    
    if not model:
        raise HTTPException(status_code=404, detail=f"Module '{module_name}' not found")
    
    try:
        # Get field definitions first to know what fields are available
        fields_info = odoo_service.client.get_model_fields(model)
        
        # Get list of non-relation, non-binary fields for initial display
        # We'll get basic fields that are typically readable
        display_fields = []
        for field_name, field_info in fields_info.items():
            field_type = field_info.get('type', '')
            # Skip binary, one2many, many2many, and some computed fields
            if field_type not in ['binary', 'one2many', 'many2many'] and not field_name.startswith('_'):
                display_fields.append(field_name)
                if len(display_fields) >= 15:  # Limit to prevent too much data
                    break
        
        # Always include id and display_name if available
        if 'id' not in display_fields:
            display_fields.insert(0, 'id')
        if 'display_name' in fields_info and 'display_name' not in display_fields:
            display_fields.insert(1, 'display_name')
        
        # Get total count
        total_count = odoo_service.client.execute_method(
            model,
            "search_count",
            []
        )
        
        # Get records using search_read with display fields
        records = odoo_service.client.search_read(
            model,
            domain=[],
            fields=display_fields,
            limit=limit,
            offset=offset
        )
        
        return {
            "success": True,
            "module": module_name,
            "model": model,
            "total_count": total_count,
            "offset": offset,
            "limit": limit,
            "records": records,
            "fields": fields_info
        }
    except Exception as e:
        logger.error(f"Error fetching records for module {module_name}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
