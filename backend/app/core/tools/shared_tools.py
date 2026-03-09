"""
Shared / Cross-Platform MCP Tool Definitions & Executor
Covers: Generic Odoo search, record count, and RAG semantic search.
These tools work across all Odoo modules.
"""

import logging
import sys

logger = logging.getLogger("agent.tools.shared")
if not logger.handlers:
    _h = logging.StreamHandler(sys.stderr)
    _h.setFormatter(logging.Formatter("[%(asctime)s] [SHARED-TOOL] %(levelname)s  %(message)s", datefmt="%H:%M:%S"))
    logger.addHandler(_h)
    logger.propagate = False

# ─── Tool Definitions ─────────────────────────────────────────────────────────

SHARED_TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "odoo_search_records",
            "description": (
                "Search any Odoo model directly. Use for advanced queries or models not covered by "
                "dedicated tools. Common models: 'res.partner', 'crm.lead', 'product.product', "
                "'sale.order', 'account.move', 'stock.quant', 'hr.employee', 'mailing.mailing'."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "model": {
                        "type": "string",
                        "description": "Odoo model name, e.g. 'sale.order', 'crm.lead'"
                    },
                    "domain": {
                        "type": "array",
                        "description": "Odoo domain filter, e.g. [['state', '=', 'sale']]",
                        "items": {}
                    },
                    "fields": {
                        "type": "array",
                        "description": "List of field names to return",
                        "items": {"type": "string"}
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max records to return (default 10)",
                        "default": 10
                    }
                },
                "required": ["model"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "odoo_count_records",
            "description": (
                "Count records in any Odoo model matching a filter. "
                "Use when the user asks 'how many' or wants totals/counts."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "model": {
                        "type": "string",
                        "description": "Odoo model name, e.g. 'crm.lead', 'sale.order'"
                    },
                    "domain": {
                        "type": "array",
                        "description": "Odoo domain filter",
                        "items": {}
                    }
                },
                "required": ["model"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "rag_search",
            "description": (
                "Search the indexed knowledge base using semantic search (RAG). "
                "Use for general questions about historical data, documentation, or "
                "when other tools don't have enough context."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "The search query"
                    },
                    "top_k": {
                        "type": "integer",
                        "description": "Number of results to return (default 5)",
                        "default": 5
                    }
                },
                "required": ["query"]
            }
        }
    },
]

# ─── Executor ─────────────────────────────────────────────────────────────────

async def execute_shared_tool(tool_name: str, arguments: dict, client, **kwargs) -> dict:
    """Execute shared cross-platform tools."""
    mcp_server = kwargs.get("mcp_server")
    logger.info(f"▶ execute_shared_tool: {tool_name}")

    try:
        if tool_name == "odoo_search_records":
            if not client:
                return {"error": "Odoo not connected"}
            model = arguments.get("model", "res.partner")
            domain = arguments.get("domain", [])
            fields = arguments.get("fields")
            limit = min(arguments.get("limit", 10), 50)
            records = client.search_read(model, domain, fields=fields, limit=limit)
            total = client.search_count(model, domain)
            logger.info(f"odoo_search_records: model={model}, returned {len(records)}/{total}")
            return {"model": model, "records": records, "total": total, "returned": len(records)}

        elif tool_name == "odoo_count_records":
            if not client:
                return {"error": "Odoo not connected"}
            model = arguments.get("model", "res.partner")
            domain = arguments.get("domain", [])
            count = client.search_count(model, domain)
            logger.info(f"odoo_count_records: model={model}, count={count}")
            return {"model": model, "count": count, "domain": domain}

        elif tool_name == "rag_search":
            if mcp_server:
                result = await mcp_server.call_tool("odoo_retriever", {
                    "query": arguments.get("query", ""),
                    "top_k": arguments.get("top_k", 5)
                })
                logger.info(f"rag_search: returned result type={type(result)}")
                return result
            logger.error("❌ rag_search: mcp_server not available")
            return {"error": "RAG pipeline not available"}

        else:
            return {"error": f"Unknown shared tool: {tool_name}"}

    except Exception as e:
        import traceback
        logger.error(f"❌ {tool_name} exception: {e}\n{traceback.format_exc()}")
        return {"error": str(e)}
