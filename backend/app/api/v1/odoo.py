"""Odoo API Endpoints"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import logging

from app.services.odoo_service import get_odoo_service

router = APIRouter()
logger = logging.getLogger(__name__)

# Module name to Odoo model mapping
MODULE_MODEL_MAP = {
    'accounting': 'account.move',
    'invoicing': 'account.move',
    'expenses': 'hr.expense',
    'sales': 'sale.order',
    'crm': 'crm.lead',
    'purchase': 'purchase.order',
    'manufacturing': 'mrp.production',
    'inventory': 'stock.picking',
    'projects': 'project.project',
    'timesheets': 'account.analytic.line',
    'helpdesk': 'helpdesk.ticket',
    'quality': 'quality.check',
    'planning': 'planning.slot',
    'field-service': 'project.task',
    'appointments': 'calendar.event',
    'email-marketing': 'mailing.mailing',
    'employees': 'hr.employee',
    'time-off': 'hr.leave',
    'recruitment': 'hr.applicant',
    'blog': 'blog.post'
}

# Friendly names and categories for modules (using models we know exist)
MODULE_INFO = {
    'Accounting': {'model': 'account.move', 'category': 'FINANCE', 'description': 'General ledger, journal entries, financial reporting'},
    'Sales': {'model': 'sale.order', 'category': 'SALES', 'description': 'Sales orders, quotations, pricing management'},
    'Blog': {'model': 'blog.post', 'category': 'WEBSITES', 'description': 'Content management, blog posts, articles'},
    'Project': {'model': 'project.project', 'category': 'SERVICES', 'description': 'Project management, tasks, milestones'},
    'Appointments': {'model': 'calendar.event', 'category': 'SERVICES', 'description': 'Appointment scheduling, calendar management'},
    'Inventory': {'model': 'stock.quant', 'category': 'SUPPLY CHAIN', 'description': 'Stock management, warehousing, tracking'},
    'Email Marketing': {'model': 'mailing.mailing', 'category': 'MARKETING', 'description': 'Email campaigns, newsletters, automation'},
    'Employees': {'model': 'hr.employee', 'category': 'HUMAN RESOURCES', 'description': 'Employee database, organizational chart'},
    'Time Off': {'model': 'hr.leave', 'category': 'HUMAN RESOURCES', 'description': 'Leave management, vacation requests, approvals'},
    'Recruitment': {'model': 'hr.applicant', 'category': 'HUMAN RESOURCES', 'description': 'Job postings, applications, hiring pipeline'}
}


@router.get("/modules/stats")
async def get_modules_stats():
    """
    Get statistics for all available Odoo modules
    
    Returns:
        List of modules with their record counts and status
    """
    try:
        odoo_service = get_odoo_service()
        
        if not odoo_service or not odoo_service.client:
            # Return static data if Odoo is not available
            logger.warning("Odoo service not available, returning static module data")
            static_modules = [
                {'name': name, 'records': '0', 'status': 'inactive', 'category': info['category'], 'description': info['description'], 'available': False}
                for name, info in MODULE_INFO.items()
            ]
            return {
                "success": False,
                "message": "Odoo service not available",
                "data": static_modules
            }
        
        # Fetch record counts for each module
        modules_data = []
        
        for module_name, module_info in MODULE_INFO.items():
            try:
                model_name = module_info['model']
                
                # Get sample records to determine if module has data
                # Using search_read with limit instead of search_count to avoid domain issues
                sample_records = odoo_service.client.search_read(
                    model_name=model_name,
                    domain=[],
                    fields=['id'],
                    limit=1000  # Get up to 1000 to count
                )
                
                count = len(sample_records) if sample_records else 0
                
                modules_data.append({
                    'name': module_name,
                    'records': f"{count:,}" if count < 1000 else "1,000+",  # Format with commas
                    'status': 'active' if count > 0 else 'inactive',
                    'category': module_info['category'],
                    'description': module_info['description'],
                    'available': True,
                    'model': model_name
                })
                
                logger.info(f"Module {module_name}: {count} records")
                
            except Exception as e:
                logger.warning(f"Could not fetch data for {module_name}: {str(e)}")
                # Add module with unavailable status
                modules_data.append({
                    'name': module_name,
                    'records': '0',
                    'status': 'inactive',
                    'category': module_info['category'],
                    'description': module_info['description'],
                    'available': False,
                    'model': module_info['model']
                })
        
        return {
            "success": True,
            "data": modules_data
        }
        
    except Exception as e:
        logger.error(f"Error fetching module stats: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch module statistics: {str(e)}"
        )


@router.get("/modules/{module}/records")
async def get_module_records(
    module: str,
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100)
):
    """
    Get records for a specific Odoo module
    
    Args:
        module: Module name (e.g., 'accounting', 'sales', 'crm')
        offset: Number of records to skip
        limit: Maximum number of records to return
    """
    try:
        # Get Odoo model name from module
        model_name = MODULE_MODEL_MAP.get(module)
        
        if not model_name:
            raise HTTPException(
                status_code=404,
                detail=f"Module '{module}' not found or not supported"
            )
        
        # Get Odoo service
        odoo_service = get_odoo_service()
        
        if not odoo_service or not odoo_service.client:
            raise HTTPException(
                status_code=503,
                detail="Odoo service not available"
            )
        
        # Fetch records
        logger.info(f"Fetching {model_name} records: offset={offset}, limit={limit}")
        
        records = odoo_service.client.search_read(
            model_name=model_name,
            domain=[],
            fields=None,  # Get all fields
            offset=offset,
            limit=limit
        )
        
        # Get total count
        total_count = odoo_service.client.search_count(
            model_name=model_name,
            domain=[]
        )
        
        # Get field definitions
        fields = odoo_service.client.get_model_fields(model_name)
        
        return {
            "success": True,
            "module": module,
            "model": model_name,
            "records": records,
            "fields": fields,
            "total_count": total_count,
            "offset": offset,
            "limit": limit
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching module records: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch module records: {str(e)}"
        )


@router.get("/inventory")
async def get_inventory():
    """Get Odoo inventory"""
    return {"message": "Odoo inventory endpoint - TODO: Implement"}


@router.get("/sales-orders")
async def get_sales_orders():
    """Get Odoo sales orders"""
    return {"message": "Odoo sales orders endpoint - TODO: Implement"}
