"""
CRM MCP Tool Definitions & Executor
Covers: Leads, Contacts, Pipeline, Stages — read + CRUD
Odoo model: crm.lead, res.partner, crm.stage
"""

import json
import logging
import sys

logger = logging.getLogger("agent.tools.crm")
if not logger.handlers:
    _h = logging.StreamHandler(sys.stderr)
    _h.setFormatter(logging.Formatter("[%(asctime)s] [CRM-TOOL] %(levelname)s  %(message)s", datefmt="%H:%M:%S"))
    logger.addHandler(_h)
    logger.propagate = False

# ─── Tool Definitions (OpenAI function-calling format) ────────────────────────

CRM_TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "crm_get_leads",
            "description": (
                "Search and retrieve CRM leads/opportunities from Odoo. "
                "Use this when the user asks about leads, pipeline, deals, opportunities, or sales prospects."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {
                        "type": "string",
                        "description": "Optional search term to filter leads by name, contact, or company"
                    },
                    "stage": {
                        "type": "string",
                        "description": "Filter by pipeline stage: 'New', 'Qualified', 'Proposition', 'Won'"
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max number of leads to return (default 10, max 50)",
                        "default": 10
                    }
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "crm_get_contacts",
            "description": (
                "Search and retrieve contacts/partners from Odoo. "
                "Use this when the user asks about customers, contacts, companies, or partners."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {
                        "type": "string",
                        "description": "Search term to filter contacts by name or email"
                    },
                    "is_company": {
                        "type": "boolean",
                        "description": "Filter by company (true) or individual (false)"
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max number of contacts to return (default 10)",
                        "default": 10
                    }
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "crm_get_pipeline_stats",
            "description": (
                "Get CRM pipeline statistics: total leads, contacts, revenue by stage, conversion rate. "
                "Use this when the user asks for CRM summary, KPIs, or an overview."
            ),
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "crm_get_stages",
            "description": (
                "Get CRM pipeline stages with lead counts and revenue per stage. "
                "Use this when the user asks about pipeline stages or funnel breakdown."
            ),
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "crm_update_lead",
            "description": (
                "Update/edit an existing CRM lead in Odoo. "
                "Use this when the user wants to modify a lead's name, contact info, revenue, stage, email, phone, etc. "
                "Changes sync to Odoo in real-time."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "lead_id": {
                        "type": "integer",
                        "description": "The ID of the lead to update (required)"
                    },
                    "name": {
                        "type": "string",
                        "description": "New name/title for the lead"
                    },
                    "contact_name": {
                        "type": "string",
                        "description": "Contact person name"
                    },
                    "partner_name": {
                        "type": "string",
                        "description": "Company name"
                    },
                    "email_from": {
                        "type": "string",
                        "description": "Contact email address"
                    },
                    "phone": {
                        "type": "string",
                        "description": "Phone number"
                    },
                    "expected_revenue": {
                        "type": "number",
                        "description": "Expected revenue amount"
                    },
                    "probability": {
                        "type": "number",
                        "description": "Win probability percentage (0-100)"
                    },
                    "stage_id": {
                        "type": "integer",
                        "description": "Pipeline stage ID (1=New, 2=Qualified, 3=Proposition, 4=Won)"
                    },
                    "description": {
                        "type": "string",
                        "description": "Notes/description for the lead"
                    }
                },
                "required": ["lead_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "crm_create_lead",
            "description": (
                "Create a new CRM lead/opportunity in Odoo. "
                "Use this when the user wants to add a new lead. Creates in Odoo instantly."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "name": {
                        "type": "string",
                        "description": "Lead/opportunity title (required)"
                    },
                    "contact_name": {
                        "type": "string",
                        "description": "Contact person name"
                    },
                    "partner_name": {
                        "type": "string",
                        "description": "Company name"
                    },
                    "email_from": {
                        "type": "string",
                        "description": "Contact email"
                    },
                    "phone": {
                        "type": "string",
                        "description": "Phone number"
                    },
                    "expected_revenue": {
                        "type": "number",
                        "description": "Expected revenue"
                    },
                    "stage_id": {
                        "type": "integer",
                        "description": "Pipeline stage ID (1=New, 2=Qualified, 3=Proposition, 4=Won)"
                    },
                    "description": {
                        "type": "string",
                        "description": "Notes/description"
                    }
                },
                "required": ["name"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "crm_delete_lead",
            "description": (
                "Permanently delete a CRM lead from Odoo. "
                "Use this when the user wants to remove a lead. This action cannot be undone."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "lead_id": {
                        "type": "integer",
                        "description": "The ID of the lead to delete"
                    }
                },
                "required": ["lead_id"]
            }
        }
    },
]

# ─── Writable fields for crm.lead ─────────────────────────────────────────────
_CRM_WRITABLE_FIELDS = [
    'name', 'contact_name', 'partner_name', 'email_from',
    'phone', 'expected_revenue', 'probability', 'stage_id',
    'description', 'street', 'city', 'zip', 'website', 'function'
]

_CRM_READ_FIELDS = [
    'name', 'contact_name', 'partner_name', 'email_from',
    'phone', 'stage_id', 'expected_revenue', 'probability', 'description'
]


def _get_all_clients_for_tools(primary_client):
    """Return list of all active OdooClient instances from the connection pool.
    Falls back to primary_client if pool is unavailable."""
    try:
        from app.services.odoo_connections import get_active_clients, list_connections, _pool
        get_active_clients()  # refresh pool
        from app.services.odoo_connections import _pool as pool
        if pool:
            return list(pool.values())
    except Exception as e:
        logger.warning("Could not load pool for tool: %s", e)
    if primary_client:
        return [primary_client]
    return []

async def execute_crm_tool(tool_name: str, arguments: dict, client, **kwargs) -> dict:
    """
    Execute any CRM tool. Called by the central dispatcher.
    `client` is the OdooClient instance (may be None if Odoo is disconnected).
    """
    logger.info(f"▶ execute_crm_tool: {tool_name} | args={json.dumps(arguments, default=str)}")

    # For READ tools, get ALL active clients (unified data)
    read_tools = {"crm_get_leads", "crm_get_contacts", "crm_get_pipeline_stats", "crm_get_stages"}
    if tool_name in read_tools:
        all_clients = _get_all_clients_for_tools(client)
        if not all_clients:
            return {"error": "Odoo not connected"}
        try:
            if tool_name == "crm_get_leads":
                return await _crm_get_leads(arguments, all_clients)
            elif tool_name == "crm_get_contacts":
                return await _crm_get_contacts(arguments, all_clients)
            elif tool_name == "crm_get_pipeline_stats":
                return await _crm_get_pipeline_stats(all_clients)
            elif tool_name == "crm_get_stages":
                return await _crm_get_stages(all_clients)
        except Exception as e:
            import traceback
            logger.error(f"❌ {tool_name} exception: {e}\n{traceback.format_exc()}")
            return {"error": str(e)}

    # Write tools use single primary client
    if not client:
        logger.error(f"❌ {tool_name}: Odoo client is None — not connected")
        return {"error": "Odoo not connected"}

    try:
        if tool_name == "crm_update_lead":
            return await _crm_update_lead(arguments, client)

        elif tool_name == "crm_create_lead":
            return await _crm_create_lead(arguments, client)

        elif tool_name == "crm_delete_lead":
            return await _crm_delete_lead(arguments, client)

        else:
            return {"error": f"Unknown CRM tool: {tool_name}"}

    except Exception as e:
        import traceback
        logger.error(f"❌ {tool_name} exception: {e}\n{traceback.format_exc()}")
        return {"error": str(e)}


# ─── Individual handlers ───────────────────────────────────────────────────────

async def _crm_get_leads(args: dict, clients) -> dict:
    """Fetch leads from ALL active Odoo clients and merge results."""
    domain = []
    if args.get("search"):
        domain = ['|', '|',
                  ('name', 'ilike', args['search']),
                  ('contact_name', 'ilike', args['search']),
                  ('partner_name', 'ilike', args['search'])]
    if args.get("stage"):
        domain.append(('stage_id.name', '=', args['stage']))
    limit = min(args.get("limit", 10), 50)

    all_leads = []
    total = 0
    for client in clients:
        try:
            leads = client.search_read(
                'crm.lead', domain,
                fields=['name', 'contact_name', 'partner_name', 'email_from',
                        'phone', 'stage_id', 'expected_revenue', 'probability',
                        'create_date', 'user_id'],
                limit=limit, order='create_date DESC'
            )
            count = client.search_count('crm.lead', domain)
            all_leads.extend(leads)
            total += count
        except Exception as e:
            logger.warning("crm_get_leads skipping client: %s", e)

    all_leads.sort(key=lambda x: x.get('create_date') or '', reverse=True)
    logger.info(f"crm_get_leads: returned {len(all_leads)}/{total} (across {len(clients)} connections)")
    return {"leads": all_leads, "total": total, "returned": len(all_leads)}


async def _crm_get_contacts(args: dict, clients) -> dict:
    """Fetch contacts from ALL active Odoo clients and merge results."""
    domain = []
    if args.get("search"):
        domain = ['|',
                  ('name', 'ilike', args['search']),
                  ('email', 'ilike', args['search'])]
    if args.get("is_company") is not None:
        domain.append(('is_company', '=', args['is_company']))
    limit = min(args.get("limit", 10), 50)

    all_contacts = []
    total = 0
    for client in clients:
        try:
            contacts = client.search_read(
                'res.partner', domain,
                fields=['name', 'email', 'phone', 'function', 'is_company',
                        'city', 'country_id', 'website'],
                limit=limit, order='name ASC'
            )
            count = client.search_count('res.partner', domain)
            all_contacts.extend(contacts)
            total += count
        except Exception as e:
            logger.warning("crm_get_contacts skipping client: %s", e)

    logger.info(f"crm_get_contacts: returned {len(all_contacts)}/{total}")
    return {"contacts": all_contacts, "total": total, "returned": len(all_contacts)}


async def _crm_get_pipeline_stats(clients) -> dict:
    """Aggregate pipeline stats from ALL active Odoo clients."""
    total_contacts = 0
    total_leads = 0
    pipeline_map = {}  # stage_name_lower -> dict

    for client in clients:
        try:
            total_contacts += client.search_count('res.partner', [])
            total_leads += client.search_count('crm.lead', [])
            stages = client.search_read('crm.stage', [], fields=['name', 'sequence'], order='sequence ASC')
            for stage in stages:
                key = stage['name'].strip().lower()
                count = client.search_count('crm.lead', [('stage_id', '=', stage['id'])])
                sample = client.search_read('crm.lead', [('stage_id', '=', stage['id'])],
                                            fields=['expected_revenue'], limit=100)
                revenue = sum(l.get('expected_revenue', 0) or 0 for l in sample)
                if key not in pipeline_map:
                    pipeline_map[key] = {"stage": stage['name'], "leads": 0, "revenue": 0}
                pipeline_map[key]["leads"] += count
                pipeline_map[key]["revenue"] += revenue
        except Exception as e:
            logger.warning("crm_get_pipeline_stats skipping client: %s", e)

    pipeline = list(pipeline_map.values())
    won = next((p for p in pipeline if 'won' in p['stage'].lower()), {})
    return {
        "total_contacts": total_contacts,
        "total_leads": total_leads,
        "pipeline": pipeline,
        "won_count": won.get('leads', 0),
        "won_revenue": won.get('revenue', 0),
        "conversion_rate": round((won.get('leads', 0) / total_leads * 100), 1) if total_leads > 0 else 0
    }


async def _crm_get_stages(clients) -> dict:
    """Aggregate stages from ALL active Odoo clients, merged by name."""
    merged = {}
    for client in clients:
        try:
            stages = client.search_read('crm.stage', [], fields=['name', 'sequence'], order='sequence ASC')
            for stage in stages:
                key = stage['name'].strip().lower()
                count = client.search_count('crm.lead', [('stage_id', '=', stage['id'])])
                sample = client.search_read('crm.lead', [('stage_id', '=', stage['id'])],
                                            fields=['expected_revenue'], limit=100)
                rev = sum(l.get('expected_revenue', 0) or 0 for l in sample)
                if key not in merged:
                    merged[key] = {'id': stage['id'], 'name': stage['name'],
                                   'sequence': stage.get('sequence', 0),
                                   'lead_count': 0, 'total_revenue': 0}
                merged[key]['lead_count'] += count
                merged[key]['total_revenue'] += rev
        except Exception as e:
            logger.warning("crm_get_stages skipping client: %s", e)

    stages = sorted(merged.values(), key=lambda s: s.get('sequence', 0))
    return {"stages": stages}


async def _crm_update_lead(args: dict, client) -> dict:
    lead_id = args.get("lead_id")
    if not lead_id:
        logger.error("❌ crm_update_lead: No lead_id provided!")
        return {"error": "lead_id is required"}

    logger.info(f"✏️ UPDATE LEAD — lead_id={lead_id}")

    values = {k: v for k, v in args.items() if k in _CRM_WRITABLE_FIELDS and v is not None}
    logger.info(f"✏️ Fields to update: {json.dumps(values, default=str)}")

    if not values:
        logger.error(f"❌ No writable fields in args: {list(args.keys())}")
        return {"error": "No fields to update. Provide at least one field to change."}

    # Read BEFORE
    logger.info(f"✏️ Reading lead {lead_id} BEFORE update...")
    before_records = client.search_read('crm.lead', [('id', '=', lead_id)],
                                        fields=_CRM_READ_FIELDS, limit=1)
    if not before_records:
        logger.error(f"❌ Lead {lead_id} NOT FOUND")
        return {"error": f"Lead with ID {lead_id} not found in Odoo"}

    before = {k: before_records[0].get(k) for k in values.keys()}
    logger.info(f"✏️ BEFORE: {json.dumps(before, default=str)}")

    # Write
    logger.info(f"✏️ CALLING write_record('crm.lead', [{lead_id}], {json.dumps(values, default=str)})")
    write_result = client.write_record('crm.lead', [lead_id], values)
    logger.info(f"✏️ write_record RETURNED: {write_result} (type={type(write_result).__name__})")

    if not write_result:
        logger.error(f"❌ write_record returned falsy value: {write_result}")
        return {"error": f"Odoo write returned {write_result}. Update may have failed."}

    # Read AFTER to verify
    logger.info(f"✏️ Reading lead {lead_id} AFTER update for verification...")
    after_records = client.search_read('crm.lead', [('id', '=', lead_id)],
                                       fields=_CRM_READ_FIELDS, limit=1)
    after_data = after_records[0] if after_records else {}
    logger.info(f"✏️ AFTER: {json.dumps(after_data, default=str)}")

    # Verify each changed field
    failures = []
    for field, new_val in values.items():
        actual = after_data.get(field)
        logger.info(f"✏️ VERIFY '{field}': expected={new_val!r}, actual={actual!r}")
        if isinstance(actual, (int, float)) and isinstance(new_val, (int, float)):
            if abs(float(actual) - float(new_val)) > 0.01:
                failures.append(f"'{field}': expected {new_val}, got {actual}")
        elif isinstance(actual, str) and isinstance(new_val, str):
            if actual.strip().lower() != new_val.strip().lower():
                failures.append(f"'{field}': expected '{new_val}', got '{actual}'")
        elif isinstance(actual, list) and isinstance(new_val, int):
            # Many2one fields return [id, name]; we write just the id
            if actual and actual[0] != new_val:
                failures.append(f"'{field}': expected id={new_val}, got {actual}")

    if failures:
        msg = "; ".join(failures)
        logger.error(f"❌ VERIFICATION FAILED for lead {lead_id}: {msg}")
        return {
            "error": f"Update verification failed: {msg}. Odoo may have rejected the change.",
            "write_result": write_result,
            "before": before,
            "after": {k: after_data.get(k) for k in values.keys()}
        }

    # Build change summary
    changes = {
        field: {"old": before.get(field), "new": after_data.get(field)}
        for field in values.keys()
    }
    logger.info(f"✅ Lead {lead_id} UPDATED & VERIFIED: {json.dumps(changes, default=str)}")

    return {
        "success": True,
        "message": f"Lead {lead_id} updated and verified in Odoo successfully",
        "updated_fields": list(values.keys()),
        "changes": changes,
        "lead": after_data,
        "note": "Changes are live in Odoo. Refresh the Odoo browser page to see updates."
    }


async def _crm_create_lead(args: dict, client) -> dict:
    name = args.get("name")
    if not name:
        logger.error("❌ crm_create_lead: No name provided!")
        return {"error": "name is required to create a lead"}

    logger.info(f"➕ CREATE LEAD — name='{name}'")
    values = {k: v for k, v in args.items() if k in _CRM_WRITABLE_FIELDS and v is not None}
    logger.info(f"➕ Create values: {json.dumps(values, default=str)}")

    new_id = client.create_record('crm.lead', values)
    logger.info(f"➕ create_record RETURNED id={new_id}")

    created = client.search_read('crm.lead', [('id', '=', new_id)],
                                 fields=['name', 'contact_name', 'partner_name', 'email_from',
                                         'phone', 'stage_id', 'expected_revenue', 'probability'],
                                 limit=1)
    if created:
        logger.info(f"✅ Lead '{name}' CREATED with ID {new_id}")
    else:
        logger.warning(f"⚠️ Lead created (ID {new_id}) but read-back returned empty")

    return {
        "success": True,
        "message": f"Lead '{name}' created successfully with ID {new_id}",
        "lead_id": new_id,
        "lead": created[0] if created else {"id": new_id, "name": name}
    }


async def _crm_delete_lead(args: dict, client) -> dict:
    lead_id = args.get("lead_id")
    if not lead_id:
        logger.error("❌ crm_delete_lead: No lead_id provided!")
        return {"error": "lead_id is required"}

    logger.info(f"🗑️ DELETE LEAD — lead_id={lead_id}")
    existing = client.search_read('crm.lead', [('id', '=', lead_id)],
                                  fields=['name', 'contact_name', 'partner_name', 'stage_id'],
                                  limit=1)
    if not existing:
        logger.error(f"❌ Lead {lead_id} NOT FOUND")
        return {"error": f"Lead with ID {lead_id} not found"}

    lead_info = existing[0]
    logger.info(f"🗑️ Deleting: {json.dumps(lead_info, default=str)}")

    client.unlink_record('crm.lead', [lead_id])

    verify = client.search_read('crm.lead', [('id', '=', lead_id)], fields=['id'], limit=1)
    if verify:
        logger.error(f"❌ Lead {lead_id} still exists after delete!")
        return {"error": f"Delete may have failed — lead {lead_id} still exists in Odoo"}

    logger.info(f"✅ Lead {lead_id} DELETED and confirmed gone from Odoo")
    return {
        "success": True,
        "message": f"Lead '{lead_info.get('name', lead_id)}' (ID: {lead_id}) permanently deleted from Odoo",
        "deleted_lead": lead_info
    }
