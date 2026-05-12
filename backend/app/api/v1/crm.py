"""CRM API Endpoints - Direct Odoo CRM Access"""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
import logging

from app.services.odoo_service import get_odoo_service
from app.services.cache import get_cache, set_cache, invalidate_module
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
    """Helper to get a single validated Odoo client (for write operations)."""
    odoo_service = get_odoo_service()
    if odoo_service and odoo_service.client:
        return odoo_service.client
    try:
        from app.services.odoo_connections import get_active_clients
        clients = get_active_clients()
        if clients:
            if odoo_service:
                odoo_service.client = clients[0]
            return clients[0]
    except Exception:
        pass
    raise HTTPException(status_code=503, detail="No Odoo connection available. Add one via Admin → Connectors.")


def _get_all_clients():
    """Return list of (client, source_label) tuples for ALL active Odoo connections.
    Used by read endpoints to produce unified/aggregated data across all accounts."""
    results = []
    try:
        from app.services.odoo_connections import get_active_clients, list_connections, _pool
        rows = list_connections()
        # Build id→name map
        id_name = {r["id"]: (r.get("name") or r.get("url") or f"Odoo {i+1}")
                   for i, r in enumerate(rows) if r.get("is_active")}
        clients = get_active_clients()  # refreshes pool
        # Re-import pool after refresh
        from app.services.odoo_connections import _pool as pool
        for conn_id, client in pool.items():
            label = id_name.get(conn_id) or f"Connection {conn_id[:8]}"
            results.append((client, label))
    except Exception as e:
        logger.warning("Could not load connection pool: %s", e)

    if not results:
        # Fall back to env-configured service
        odoo_service = get_odoo_service()
        if odoo_service and odoo_service.client:
            results.append((odoo_service.client, "Default"))

    if not results:
        raise HTTPException(status_code=503, detail="No Odoo connection available. Add one via Admin → Connectors.")

    return results


@router.get("/contacts")
def get_contacts(
    search: Optional[str] = Query(None, description="Search by name or email"),
    is_company: Optional[bool] = Query(None, description="Filter by company/individual"),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200)
):
    """Get CRM contacts from Odoo res.partner — aggregated across all connections."""
    cache_key = f"zettasynk:crm:contacts:{search}:{is_company}:{offset}:{limit}"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    try:
        all_clients = _get_all_clients()
        domain = []
        if search:
            domain.append('|')
            domain.append(('name', 'ilike', search))
            domain.append(('email', 'ilike', search))
        if is_company is not None:
            domain.append(('is_company', '=', is_company))

        all_contacts = []
        total_count = 0
        for client, source in all_clients:
            try:
                contacts = client.search_read(
                    model_name='res.partner',
                    domain=domain,
                    fields=CONTACT_FIELDS,
                    offset=offset,
                    limit=limit,
                    order='name ASC'
                )
                count = client.search_count(model_name='res.partner', domain=domain)
                for c in contacts:
                    c['_source'] = source
                all_contacts.extend(contacts)
                total_count += count
            except Exception as e:
                logger.warning("Contacts fetch failed for %s: %s", source, e)

        result = {
            "success": True,
            "data": all_contacts,
            "total": total_count,
            "offset": offset,
            "limit": limit
        }
        set_cache(cache_key, result, ttl=300)
        return result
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
    """Get CRM leads/opportunities — aggregated across all Odoo connections."""
    cache_key = f"zettasynk:crm:leads:{search}:{stage_id}:{lead_type}:{offset}:{limit}"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    try:
        all_clients = _get_all_clients()
        domain = []
        if search:
            domain.append('|')
            domain.append('|')
            domain.append(('name', 'ilike', search))
            domain.append(('contact_name', 'ilike', search))
            domain.append(('partner_name', 'ilike', search))
        if lead_type:
            domain.append(('type', '=', lead_type))

        all_leads = []
        total_count = 0
        for client, source in all_clients:
            try:
                client_domain = list(domain)
                if stage_id is not None:
                    client_domain.append(('stage_id', '=', stage_id))
                leads = client.search_read(
                    model_name='crm.lead',
                    domain=client_domain,
                    fields=LEAD_FIELDS,
                    offset=offset,
                    limit=limit,
                    order='create_date DESC'
                )
                count = client.search_count(model_name='crm.lead', domain=client_domain)
                for lead in leads:
                    lead['_source'] = source
                all_leads.extend(leads)
                total_count += count
            except Exception as e:
                logger.warning("Leads fetch failed for %s: %s", source, e)

        all_leads.sort(key=lambda x: x.get('create_date') or '', reverse=True)

        result = {
            "success": True,
            "data": all_leads,
            "total": total_count,
            "offset": offset,
            "limit": limit
        }
        set_cache(cache_key, result, ttl=300)
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching leads: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stages")
def get_stages():
    """Get CRM pipeline stages — merged by name across all Odoo connections."""
    cache_key = "zettasynk:crm:stages"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    try:
        all_clients = _get_all_clients()
        merged: Dict[str, Dict] = {}

        for client, source in all_clients:
            try:
                stages = client.search_read(
                    model_name='crm.stage',
                    domain=[],
                    fields=STAGE_FIELDS,
                    order='sequence ASC'
                )
                for stage in stages:
                    key = stage['name'].strip().lower()
                    if key not in merged:
                        merged[key] = {
                            'id': stage['id'],
                            'name': stage['name'],
                            'sequence': stage.get('sequence', 0),
                            'lead_count': 0,
                            'total_revenue': 0,
                        }
                    count = client.search_count(
                        model_name='crm.lead',
                        domain=[('stage_id', '=', stage['id'])]
                    )
                    merged[key]['lead_count'] += count
                    if count <= 100:
                        stage_leads = client.search_read(
                            model_name='crm.lead',
                            domain=[('stage_id', '=', stage['id'])],
                            fields=['expected_revenue'],
                            limit=100
                        )
                        rev = sum(l.get('expected_revenue', 0) or 0 for l in stage_leads)
                    else:
                        sample = client.search_read(
                            model_name='crm.lead',
                            domain=[('stage_id', '=', stage['id'])],
                            fields=['expected_revenue'],
                            limit=100
                        )
                        sample_rev = sum(l.get('expected_revenue', 0) or 0 for l in sample)
                        rev = sample_rev * (count / len(sample)) if sample else 0
                    merged[key]['total_revenue'] += rev
            except Exception as e:
                logger.warning("Stages fetch failed for %s: %s", source, e)

        result = {
            "success": True,
            "data": sorted(merged.values(), key=lambda s: s.get('sequence', 0))
        }
        set_cache(cache_key, result, ttl=600)
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching stages: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/pipeline")
def get_pipeline(
    limit_per_stage: int = Query(20, ge=1, le=100, description="Max leads per stage column")
):
    """Get leads grouped by stage for Kanban/pipeline view — unified across all accounts."""
    cache_key = f"zettasynk:crm:pipeline:{limit_per_stage}"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    try:
        all_clients = _get_all_clients()

        pipeline_fields = [
            'name', 'contact_name', 'partner_name', 'email_from',
            'phone', 'expected_revenue', 'probability', 'stage_id',
            'user_id', 'create_date'
        ]

        columns_map: Dict[str, Dict] = {}

        for client, source in all_clients:
            try:
                stages = client.search_read(
                    model_name='crm.stage',
                    domain=[],
                    fields=STAGE_FIELDS,
                    order='sequence ASC'
                )
                for stage in stages:
                    key = stage['name'].strip().lower()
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
                    stage_revenue = sum(l.get('expected_revenue', 0) or 0 for l in stage_leads)
                    for lead in stage_leads:
                        lead['_source'] = source

                    if key not in columns_map:
                        columns_map[key] = {
                            'id': stage['id'],
                            'name': stage['name'],
                            'sequence': stage.get('sequence', 0),
                            'lead_count': 0,
                            'total_revenue': 0,
                            'leads': []
                        }
                    columns_map[key]['lead_count'] += stage_count
                    columns_map[key]['total_revenue'] += stage_revenue
                    columns_map[key]['leads'].extend(stage_leads)
            except Exception as e:
                logger.warning("Pipeline fetch failed for %s: %s", source, e)

        result = {
            "success": True,
            "data": sorted(columns_map.values(), key=lambda c: c.get('sequence', 0))
        }
        set_cache(cache_key, result, ttl=60)
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching pipeline: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats")
def get_crm_stats():
    """Get CRM statistics summary — aggregated across all Odoo connections."""
    cache_key = "zettasynk:crm:stats"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    try:
        all_clients = _get_all_clients()

        total_contacts = 0
        total_leads = 0
        total_pipeline_value = 0
        won_value = 0
        won_count = 0
        pipeline_map: Dict[str, Dict] = {}

        for client, source in all_clients:
            try:
                total_contacts += client.search_count(model_name='res.partner', domain=[])
                total_leads += client.search_count(model_name='crm.lead', domain=[])

                stages = client.search_read(
                    model_name='crm.stage',
                    domain=[],
                    fields=['name', 'sequence'],
                    order='sequence ASC'
                )
                for stage in stages:
                    key = stage['name'].strip().lower()
                    count = client.search_count(
                        model_name='crm.lead',
                        domain=[('stage_id', '=', stage['id'])]
                    )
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

                    if key not in pipeline_map:
                        pipeline_map[key] = {'id': stage['id'], 'name': stage['name'], 'count': 0, 'revenue': 0}
                    pipeline_map[key]['count'] += count
                    pipeline_map[key]['revenue'] += revenue

                    if 'won' in key:
                        won_value += revenue
                        won_count += count
            except Exception as e:
                logger.warning("Stats fetch failed for %s: %s", source, e)

        pipeline = sorted(pipeline_map.values(), key=lambda s: s.get('id', 0))
        conversion_rate = (won_count / total_leads * 100) if total_leads > 0 else 0

        result = {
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
        set_cache(cache_key, result, ttl=600)
        return result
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

        invalidate_module("crm")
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

        invalidate_module("crm")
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

        invalidate_module("crm")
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

        invalidate_module("crm")
        return {
            "success": True,
            "message": f"Lead '{existing[0]['name']}' moved to stage '{stage[0]['name']}'"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error moving lead {lead_id} to stage {stage_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))
