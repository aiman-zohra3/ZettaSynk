"""CRM API Endpoints - Direct Odoo CRM Access"""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
import logging

from app.services.odoo_service import get_odoo_service
from app.workflows.engine import get_workflow_engine

router = APIRouter()
logger = logging.getLogger(__name__)


def _stage_label_from_odoo(stage_field) -> Optional[str]:
    if stage_field is None:
        return None
    if isinstance(stage_field, (list, tuple)) and len(stage_field) > 1:
        return str(stage_field[1])
    if isinstance(stage_field, str):
        return stage_field
    return None


def _crm_stage_slug(stage_name: Optional[str]) -> Optional[str]:
    """Map Odoo stage label to workflow slug: new | qualified | proposition."""
    if not stage_name:
        return None
    lower = stage_name.strip().lower()
    if "proposition" in lower or "proposal" in lower:
        return "proposition"
    if "qualified" in lower:
        return "qualified"
    if lower == "new" or (lower.startswith("new") and "renew" not in lower):
        return "new"
    return None


def _emit_lead_created_workflow(lead_record: Dict[str, Any]) -> None:
    try:
        lead_id = lead_record.get("id")
        lead_name = lead_record.get("name") or f"Lead {lead_id}"
        stage_name = _stage_label_from_odoo(lead_record.get("stage_id"))
        slug = _crm_stage_slug(stage_name)
        if not slug:
            return
        get_workflow_engine().trigger_event(
            "lead_created",
            {"lead_id": lead_id, "lead_name": lead_name, "stage": slug, "new_stage": slug},
        )
    except Exception as e:
        logger.warning("Workflow lead_created hook failed: %s", e)


def _emit_lead_stage_changed_workflow(
    lead_id: int,
    lead_name: str,
    stage_name: Optional[str],
    *,
    email_from: Optional[str] = None,
    partner_name: Optional[str] = None,
) -> None:
    try:
        slug = _crm_stage_slug(stage_name)
        if not slug:
            return
        payload: Dict[str, Any] = {
            "lead_id": lead_id,
            "lead_name": lead_name,
            "stage": slug,
            "new_stage": slug,
        }
        if email_from and str(email_from).strip():
            e = str(email_from).strip()
            payload["email"] = e
            payload["email_from"] = e
        if partner_name:
            payload["company_name"] = partner_name
        get_workflow_engine().trigger_event("lead_stage_changed", payload)
    except Exception as e:
        logger.warning("Workflow lead_stage_changed hook failed: %s", e)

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

# Fields that can be written to on crm.lead
LEAD_WRITABLE_FIELDS = [
    'name', 'contact_name', 'partner_name', 'email_from', 'phone',
    'expected_revenue', 'probability', 'stage_id', 'description',
    'street', 'street2', 'city', 'zip', 'website', 'function',
    'type', 'user_id', 'team_id', 'tag_ids'
]

STAGE_FIELDS = ['name', 'sequence']


class LeadUpdateRequest(BaseModel):
    """Request body for updating a lead"""
    name: Optional[str] = None
    contact_name: Optional[str] = None
    partner_name: Optional[str] = None
    email_from: Optional[str] = None
    phone: Optional[str] = None
    expected_revenue: Optional[float] = None
    probability: Optional[float] = None
    stage_id: Optional[int] = None
    description: Optional[str] = None
    street: Optional[str] = None
    street2: Optional[str] = None
    city: Optional[str] = None
    zip: Optional[str] = None
    website: Optional[str] = None
    function: Optional[str] = None


class LeadCreateRequest(BaseModel):
    """Request body for creating a lead"""
    name: str
    contact_name: Optional[str] = None
    partner_name: Optional[str] = None
    email_from: Optional[str] = None
    phone: Optional[str] = None
    expected_revenue: Optional[float] = 0
    probability: Optional[float] = 10
    stage_id: Optional[int] = None
    description: Optional[str] = None
    street: Optional[str] = None
    city: Optional[str] = None
    website: Optional[str] = None
    function: Optional[str] = None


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


# ==================== CRUD Operations ====================

@router.get("/leads/{lead_id}")
def get_lead(lead_id: int):
    """Get a single lead by ID"""
    try:
        client = _get_client()
        leads = client.search_read(
            model_name='crm.lead',
            domain=[('id', '=', lead_id)],
            fields=LEAD_FIELDS,
            limit=1
        )
        if not leads:
            raise HTTPException(status_code=404, detail=f"Lead {lead_id} not found")
        return {"success": True, "data": leads[0]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching lead {lead_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/leads")
def create_lead(request: LeadCreateRequest):
    """Create a new lead in Odoo CRM"""
    try:
        client = _get_client()
        values = {}
        for field, val in request.model_dump(exclude_none=True).items():
            if field in LEAD_WRITABLE_FIELDS:
                values[field] = val

        if 'name' not in values:
            raise HTTPException(status_code=400, detail="Lead name is required")

        new_id = client.create_record('crm.lead', values)

        # Read back the created record
        created = client.search_read(
            model_name='crm.lead',
            domain=[('id', '=', new_id)],
            fields=LEAD_FIELDS,
            limit=1
        )

        lead_row = created[0] if created else {"id": new_id}
        if lead_row.get("id"):
            _emit_lead_created_workflow(lead_row)

        return {
            "success": True,
            "data": lead_row,
            "message": f"Lead created successfully with ID {new_id}"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating lead: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/leads/{lead_id}")
def update_lead(lead_id: int, request: LeadUpdateRequest):
    """Update a lead in Odoo CRM - syncs directly with Odoo"""
    try:
        client = _get_client()

        # Verify lead exists
        existing = client.search_read(
            model_name='crm.lead',
            domain=[('id', '=', lead_id)],
            fields=['id'],
            limit=1
        )
        if not existing:
            raise HTTPException(status_code=404, detail=f"Lead {lead_id} not found")

        # Build update values - only include non-None fields
        values = {}
        for field, val in request.model_dump(exclude_none=True).items():
            if field in LEAD_WRITABLE_FIELDS:
                values[field] = val

        if not values:
            raise HTTPException(status_code=400, detail="No fields to update")

        # Write to Odoo
        client.write_record('crm.lead', [lead_id], values)

        # Read back updated record
        updated = client.search_read(
            model_name='crm.lead',
            domain=[('id', '=', lead_id)],
            fields=LEAD_FIELDS,
            limit=1
        )

        row = updated[0] if updated else {"id": lead_id}
        if "stage_id" in values and row.get("id"):
            stage_label = _stage_label_from_odoo(row.get("stage_id"))
            _emit_lead_stage_changed_workflow(
                lead_id,
                row.get("name") or f"Lead {lead_id}",
                stage_label,
                email_from=row.get("email_from"),
                partner_name=row.get("partner_name"),
            )

        return {
            "success": True,
            "data": row,
            "message": f"Lead {lead_id} updated successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating lead {lead_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/leads/{lead_id}")
def delete_lead(lead_id: int):
    """Delete a lead from Odoo CRM - syncs directly with Odoo"""
    try:
        client = _get_client()

        # Verify lead exists
        existing = client.search_read(
            model_name='crm.lead',
            domain=[('id', '=', lead_id)],
            fields=['id', 'name'],
            limit=1
        )
        if not existing:
            raise HTTPException(status_code=404, detail=f"Lead {lead_id} not found")

        lead_name = existing[0].get('name', f'Lead {lead_id}')

        # Delete from Odoo
        client.unlink_record('crm.lead', [lead_id])

        return {
            "success": True,
            "message": f"Lead '{lead_name}' (ID: {lead_id}) deleted successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting lead {lead_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/leads/{lead_id}/stage")
def move_lead_stage(lead_id: int, stage_id: int = Query(..., description="Target stage ID")):
    """Move a lead to a different pipeline stage"""
    try:
        client = _get_client()

        # Verify lead exists
        existing = client.search_read(
            model_name='crm.lead',
            domain=[('id', '=', lead_id)],
            fields=['id', 'name', 'stage_id', 'email_from', 'partner_name'],
            limit=1
        )
        if not existing:
            raise HTTPException(status_code=404, detail=f"Lead {lead_id} not found")

        # Verify stage exists
        stage = client.search_read(
            model_name='crm.stage',
            domain=[('id', '=', stage_id)],
            fields=['name'],
            limit=1
        )
        if not stage:
            raise HTTPException(status_code=404, detail=f"Stage {stage_id} not found")

        # Update stage
        client.write_record('crm.lead', [lead_id], {'stage_id': stage_id})

        _emit_lead_stage_changed_workflow(
            lead_id,
            existing[0].get("name") or f"Lead {lead_id}",
            stage[0].get("name"),
            email_from=existing[0].get("email_from"),
            partner_name=existing[0].get("partner_name"),
        )

        return {
            "success": True,
            "message": f"Lead '{existing[0]['name']}' moved to stage '{stage[0]['name']}'"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error moving lead {lead_id} to stage {stage_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))
