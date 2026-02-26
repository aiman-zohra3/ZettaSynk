"""CRM API Endpoints - Direct Odoo CRM Access"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import logging

from app.services.odoo_service import get_odoo_service

router = APIRouter()
logger = logging.getLogger(__name__)

# Fields available in Odoo v19 for each CRM model
CONTACT_FIELDS = [
    'name', 'email', 'function', 'phone', 'street', 'street2',
    'city', 'state_id', 'zip', 'country_id', 'website', 'comment',
    'is_company', 'parent_id'
]

LEAD_FIELDS = [
    'name', 'contact_name', 'partner_name', 'email_from', 'function',
    'phone', 'street', 'street2', 'city', 'state_id', 'zip',
    'country_id', 'website', 'description', 'stage_id',
    'expected_revenue', 'type', 'user_id', 'team_id', 'probability',
    'create_date', 'write_date', 'partner_id'
]

STAGE_FIELDS = ['name', 'sequence']


def _get_client():
    """Helper to get validated Odoo client"""
    odoo_service = get_odoo_service()
    if not odoo_service or not odoo_service.client:
        raise HTTPException(status_code=503, detail="Odoo service not available")
    return odoo_service.client


@router.get("/contacts")
def get_contacts(
    search: Optional[str] = Query(None, description="Search by name or email"),
    is_company: Optional[bool] = Query(None, description="Filter by company/individual"),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200)
):
    """Get CRM contacts from Odoo res.partner"""
    try:
        client = _get_client()
        domain = []
        if search:
            domain.append('|')
            domain.append(('name', 'ilike', search))
            domain.append(('email', 'ilike', search))
        if is_company is not None:
            domain.append(('is_company', '=', is_company))

        contacts = client.search_read(
            model_name='res.partner',
            domain=domain,
            fields=CONTACT_FIELDS,
            offset=offset,
            limit=limit,
            order='name ASC'
        )
        total_count = client.search_count(model_name='res.partner', domain=domain)

        return {
            "success": True,
            "data": contacts,
            "total": total_count,
            "offset": offset,
            "limit": limit
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching contacts: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/leads")
def get_leads(
    search: Optional[str] = Query(None, description="Search by name, contact, or company"),
    stage_id: Optional[int] = Query(None, description="Filter by stage ID"),
    lead_type: Optional[str] = Query(None, description="Filter by type: lead or opportunity"),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200)
):
    """Get CRM leads/opportunities from Odoo crm.lead"""
    try:
        client = _get_client()
        domain = []
        if search:
            domain.append('|')
            domain.append('|')
            domain.append(('name', 'ilike', search))
            domain.append(('contact_name', 'ilike', search))
            domain.append(('partner_name', 'ilike', search))
        if stage_id is not None:
            domain.append(('stage_id', '=', stage_id))
        if lead_type:
            domain.append(('type', '=', lead_type))

        leads = client.search_read(
            model_name='crm.lead',
            domain=domain,
            fields=LEAD_FIELDS,
            offset=offset,
            limit=limit,
            order='create_date DESC'
        )
        total_count = client.search_count(model_name='crm.lead', domain=domain)

        return {
            "success": True,
            "data": leads,
            "total": total_count,
            "offset": offset,
            "limit": limit
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching leads: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stages")
def get_stages():
    """Get CRM pipeline stages from Odoo crm.stage with lead counts"""
    try:
        client = _get_client()
        stages = client.search_read(
            model_name='crm.stage',
            domain=[],
            fields=STAGE_FIELDS,
            order='sequence ASC'
        )

        # Count leads per stage (fast operation)
        for stage in stages:
            stage['lead_count'] = client.search_count(
                model_name='crm.lead',
                domain=[('stage_id', '=', stage['id'])]
            )
            # Get revenue - only fetch for stages with manageable count
            if stage['lead_count'] <= 100:
                stage_leads = client.search_read(
                    model_name='crm.lead',
                    domain=[('stage_id', '=', stage['id'])],
                    fields=['expected_revenue'],
                    limit=100
                )
                stage['total_revenue'] = sum(
                    l.get('expected_revenue', 0) or 0 for l in stage_leads
                )
            else:
                # For large stages, sample first 100 and extrapolate
                sample_leads = client.search_read(
                    model_name='crm.lead',
                    domain=[('stage_id', '=', stage['id'])],
                    fields=['expected_revenue'],
                    limit=100
                )
                sample_revenue = sum(
                    l.get('expected_revenue', 0) or 0 for l in sample_leads
                )
                if sample_leads:
                    stage['total_revenue'] = sample_revenue * (stage['lead_count'] / len(sample_leads))
                else:
                    stage['total_revenue'] = 0

        return {
            "success": True,
            "data": stages
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching stages: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/pipeline")
def get_pipeline(
    limit_per_stage: int = Query(20, ge=1, le=100, description="Max leads per stage column")
):
    """Get leads grouped by stage for Kanban/pipeline view"""
    try:
        client = _get_client()
        stages = client.search_read(
            model_name='crm.stage',
            domain=[],
            fields=STAGE_FIELDS,
            order='sequence ASC'
        )

        pipeline_fields = [
            'name', 'contact_name', 'partner_name', 'email_from',
            'phone', 'expected_revenue', 'probability', 'stage_id',
            'user_id', 'create_date'
        ]

        columns = []
        for stage in stages:
            stage_leads = client.search_read(
                model_name='crm.lead',
                domain=[('stage_id', '=', stage['id'])],
                fields=pipeline_fields,
                limit=limit_per_stage,
                order='create_date DESC'
            )
            stage_count = client.search_count(
                model_name='crm.lead',
                domain=[('stage_id', '=', stage['id'])]
            )
            # Calculate total revenue for the stage from fetched leads
            stage_revenue = sum(l.get('expected_revenue', 0) or 0 for l in stage_leads)

            columns.append({
                'id': stage['id'],
                'name': stage['name'],
                'sequence': stage.get('sequence', 0),
                'lead_count': stage_count,
                'total_revenue': stage_revenue,
                'leads': stage_leads
            })

        return {
            "success": True,
            "data": columns
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching pipeline: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats")
def get_crm_stats():
    """Get CRM statistics summary"""
    try:
        client = _get_client()

        total_contacts = client.search_count(model_name='res.partner', domain=[])
        total_leads = client.search_count(model_name='crm.lead', domain=[])

        # Get stages
        stages = client.search_read(
            model_name='crm.stage',
            domain=[],
            fields=['name', 'sequence'],
            order='sequence ASC'
        )

        pipeline = []
        total_pipeline_value = 0
        won_value = 0
        won_count = 0

        for stage in stages:
            count = client.search_count(
                model_name='crm.lead',
                domain=[('stage_id', '=', stage['id'])]
            )
            # Get revenue efficiently — sample for large stages
            if count <= 100:
                stage_leads = client.search_read(
                    model_name='crm.lead',
                    domain=[('stage_id', '=', stage['id'])],
                    fields=['expected_revenue'],
                    limit=100
                )
                revenue = sum(l.get('expected_revenue', 0) or 0 for l in stage_leads)
            else:
                sample = client.search_read(
                    model_name='crm.lead',
                    domain=[('stage_id', '=', stage['id'])],
                    fields=['expected_revenue'],
                    limit=100
                )
                sample_rev = sum(l.get('expected_revenue', 0) or 0 for l in sample)
                revenue = sample_rev * (count / len(sample)) if sample else 0

            total_pipeline_value += revenue

            if stage['name'].lower() == 'won':
                won_value = revenue
                won_count = count

            pipeline.append({
                'id': stage['id'],
                'name': stage['name'],
                'count': count,
                'revenue': revenue
            })

        conversion_rate = (won_count / total_leads * 100) if total_leads > 0 else 0

        return {
            "success": True,
            "data": {
                "total_contacts": total_contacts,
                "total_leads": total_leads,
                "total_pipeline_value": total_pipeline_value,
                "won_value": won_value,
                "won_count": won_count,
                "conversion_rate": round(conversion_rate, 1),
                "pipeline": pipeline
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching CRM stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))
