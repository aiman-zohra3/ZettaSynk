"""
HubSpot CRM MCP Tool Definitions & Executor
Covers: Contacts, Companies, Deals, Products, Tickets, Pipelines, Stats
"""

import json
import logging
import sys

logger = logging.getLogger("agent.tools.hubspot")
if not logger.handlers:
    _h = logging.StreamHandler(sys.stderr)
    _h.setFormatter(logging.Formatter("[%(asctime)s] [HUBSPOT-TOOL] %(levelname)s  %(message)s", datefmt="%H:%M:%S"))
    logger.addHandler(_h)
    logger.propagate = False

# ─── Tool Definitions (OpenAI function-calling format) ────────────────────────

HUBSPOT_TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "hubspot_get_contacts",
            "description": (
                "Search and retrieve contacts from HubSpot CRM. "
                "Use this when the user asks about contacts, people, leads, or customers in HubSpot."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {"type": "string", "description": "Search term to filter contacts by email"},
                    "limit": {"type": "integer", "description": "Max number of contacts to return (default 10, max 50)", "default": 10}
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hubspot_get_companies",
            "description": (
                "Search and retrieve companies/organizations from HubSpot CRM. "
                "Use this when the user asks about companies, organizations, or accounts in HubSpot."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {"type": "string", "description": "Search term to filter companies by name"},
                    "limit": {"type": "integer", "description": "Max number of companies to return (default 10, max 50)", "default": 10}
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hubspot_get_deals",
            "description": (
                "Search and retrieve deals/opportunities from HubSpot CRM. "
                "Use this when the user asks about deals, opportunities, pipeline, or sales in HubSpot."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {"type": "string", "description": "Search term to filter deals by name"},
                    "stage_id": {"type": "string", "description": "Filter by deal stage ID"},
                    "limit": {"type": "integer", "description": "Max number of deals to return (default 10, max 50)", "default": 10}
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hubspot_get_tickets",
            "description": (
                "Search and retrieve support tickets from HubSpot CRM. "
                "Use this when the user asks about tickets, support issues, or help desk items in HubSpot."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {"type": "string", "description": "Search term to filter tickets by subject"},
                    "status": {"type": "string", "description": "Filter by ticket status (e.g., 'OPEN', 'CLOSED', 'IN_PROGRESS')"},
                    "limit": {"type": "integer", "description": "Max number of tickets to return (default 10, max 50)", "default": 10}
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hubspot_get_products",
            "description": (
                "Search and retrieve products from HubSpot CRM. "
                "Use this when the user asks about products or catalog items in HubSpot."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {"type": "string", "description": "Search term to filter products by name"},
                    "limit": {"type": "integer", "description": "Max number of products to return (default 10, max 50)", "default": 10}
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hubspot_get_stats",
            "description": (
                "Get aggregate statistics from HubSpot CRM including total contacts, companies, deals, products, tickets, and total deal value. "
                "Use this when the user asks for a summary, overview, or stats about HubSpot."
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
            "name": "hubspot_get_pipelines",
            "description": (
                "Get deal pipelines and stages from HubSpot CRM. "
                "Use this when the user asks about pipeline stages, deal stages, or sales process in HubSpot."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "type": {"type": "string", "description": "Pipeline type: 'deals' or 'tickets'", "default": "deals"}
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hubspot_create_contact",
            "description": (
                "Create a new contact in HubSpot CRM. "
                "Use this when the user wants to add a new person/contact to HubSpot."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "email": {"type": "string", "description": "Contact email (required)"},
                    "firstname": {"type": "string", "description": "First name"},
                    "lastname": {"type": "string", "description": "Last name"},
                    "company": {"type": "string", "description": "Company name"},
                    "phone": {"type": "string", "description": "Phone number"}
                },
                "required": ["email"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hubspot_create_deal",
            "description": (
                "Create a new deal in HubSpot CRM. "
                "Use this when the user wants to add a new deal/opportunity to HubSpot."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "dealname": {"type": "string", "description": "Deal name (required)"},
                    "amount": {"type": "number", "description": "Deal amount"},
                    "dealstage": {"type": "string", "description": "Deal stage ID"},
                    "closedate": {"type": "string", "description": "Expected close date (YYYY-MM-DD)"}
                },
                "required": ["dealname"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hubspot_create_ticket",
            "description": (
                "Create a new support ticket in HubSpot CRM. "
                "Use this when the user wants to create a new ticket/help desk item in HubSpot."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "subject": {"type": "string", "description": "Ticket subject (required)"},
                    "content": {"type": "string", "description": "Ticket description/content"},
                    "hs_ticket_priority": {"type": "string", "description": "Priority: 'LOW', 'MEDIUM', 'HIGH', 'URGENT'"}
                },
                "required": ["subject"]
            }
        }
    },
]


# ─── Executor ─────────────────────────────────────────────────────────────────

async def execute_hubspot_tool(tool_name: str, arguments: dict, client=None, mcp_server=None) -> dict:
    """Execute a HubSpot MCP tool."""
    try:
        from app.services.hubspot_service import (
            get_hubspot_clients,
            search_contacts, get_contact, create_contact,
            search_companies,
            search_deals, get_deal, create_deal,
            search_tickets, get_ticket, create_ticket,
            search_products,
            get_deal_pipelines, get_ticket_pipelines,
            get_stats,
        )

        clients = get_hubspot_clients()
        if not clients:
            return {"error": "No HubSpot connection configured. Please add a HubSpot account via Admin → Connectors."}
        hs_client, label = clients[0]

        # READ operations
        if tool_name == "hubspot_get_contacts":
            result = search_contacts(hs_client, query=arguments.get("search", ""), limit=arguments.get("limit", 10))
            if result.get("success"):
                return {"contacts": result["data"], "total": result.get("total", 0), "source": label}
            return {"error": result.get("error")}

        elif tool_name == "hubspot_get_companies":
            result = search_companies(hs_client, query=arguments.get("search", ""), limit=arguments.get("limit", 10))
            if result.get("success"):
                return {"companies": result["data"], "total": result.get("total", 0), "source": label}
            return {"error": result.get("error")}

        elif tool_name == "hubspot_get_deals":
            result = search_deals(hs_client, query=arguments.get("search", ""), stage_id=arguments.get("stage_id", ""), limit=arguments.get("limit", 10))
            if result.get("success"):
                return {"deals": result["data"], "total": result.get("total", 0), "source": label}
            return {"error": result.get("error")}

        elif tool_name == "hubspot_get_tickets":
            result = search_tickets(hs_client, query=arguments.get("search", ""), status=arguments.get("status", ""), limit=arguments.get("limit", 10))
            if result.get("success"):
                return {"tickets": result["data"], "total": result.get("total", 0), "source": label}
            return {"error": result.get("error")}

        elif tool_name == "hubspot_get_products":
            result = search_products(hs_client, query=arguments.get("search", ""), limit=arguments.get("limit", 10))
            if result.get("success"):
                return {"products": result["data"], "total": result.get("total", 0), "source": label}
            return {"error": result.get("error")}

        elif tool_name == "hubspot_get_stats":
            result = get_stats(hs_client)
            if result.get("success"):
                return {**result["data"], "source": label}
            return {"error": result.get("error")}

        elif tool_name == "hubspot_get_pipelines":
            ptype = arguments.get("type", "deals")
            if ptype == "tickets":
                result = get_ticket_pipelines(hs_client)
            else:
                result = get_deal_pipelines(hs_client)
            if result.get("success"):
                return {"pipelines": result["data"], "source": label}
            return {"error": result.get("error")}

        # CREATE operations
        elif tool_name == "hubspot_create_contact":
            props = {k: v for k, v in arguments.items() if v is not None}
            result = create_contact(hs_client, props)
            if result.get("success"):
                return {"created": result["data"], "message": "Contact created successfully", "source": label}
            return {"error": result.get("error")}

        elif tool_name == "hubspot_create_deal":
            props = {k: v for k, v in arguments.items() if v is not None}
            result = create_deal(hs_client, props)
            if result.get("success"):
                return {"created": result["data"], "message": "Deal created successfully", "source": label}
            return {"error": result.get("error")}

        elif tool_name == "hubspot_create_ticket":
            props = {k: v for k, v in arguments.items() if v is not None}
            result = create_ticket(hs_client, props)
            if result.get("success"):
                return {"created": result["data"], "message": "Ticket created successfully", "source": label}
            return {"error": result.get("error")}

        else:
            return {"error": f"Unknown HubSpot tool: {tool_name}"}

    except Exception as e:
        logger.error("HubSpot tool execution error: %s", e)
        return {"error": f"HubSpot tool error: {str(e)}"}
