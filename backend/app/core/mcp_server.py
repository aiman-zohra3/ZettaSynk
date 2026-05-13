"""MCP Server Implementation"""
import json
from pathlib import Path
from typing import Dict, List, Any, Optional
import structlog

from app.services.odoo_service import get_odoo_service
from app.ai.rag_pipeline import get_rag_pipeline
from app.services.llm_service import get_llm_service
from app.services.hubspot_service import get_hubspot_clients

logger = structlog.get_logger()


class MCPServer:
    """Model Context Protocol Server"""
    
    def __init__(self):
        self.tools = {}
        self.resources = {}
        self.prompts = {}
        
        # Service instances
        self.odoo_service = None
        self.hubspot_service = None
        self.llm_service = None
        self.rag_pipeline = None
        
    async def initialize(self):
        """Initialize MCP server and load tools"""
        logger.info("Initializing MCP Server...")
        await self._load_tools()
        await self._register_rag_tool()
        await self._initialize_services()
        logger.info(f"MCP Server initialized with {len(self.tools)} tools")
        
    async def _initialize_services(self):
        """Initialize service connections"""
        try:
            self.odoo_service = get_odoo_service()
            self.llm_service = get_llm_service()
            self.rag_pipeline = get_rag_pipeline()
            # HubSpot: just verify connections exist (lazy pool in hubspot_service)
            hs_clients = get_hubspot_clients()
            self.hubspot_service = hs_clients[0][0] if hs_clients else None
            services = ["Odoo", "LLM", "RAG"]
            if self.hubspot_service:
                services.append("HubSpot")
            logger.info(f"MCP services initialized ({', '.join(services)})")
        except Exception as e:
            logger.error(f"Error initializing services: {str(e)}")
    
    async def _register_rag_tool(self):
        """Register the odoo_retriever RAG tool"""
        self.tools["odoo_retriever"] = {
            "name": "odoo_retriever",
            "description": "Retrieve relevant information from Odoo ERP database using semantic search. Use this tool to answer questions about products, orders, customers, inventory, and other business data stored in Odoo.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "The question or search query to find relevant Odoo data"
                    },
                    "top_k": {
                        "type": "integer",
                        "description": "Number of relevant documents to retrieve (default: 5)",
                        "default": 5
                    },
                    "filter_model": {
                        "type": "string",
                        "description": "Optional: Filter results to specific Odoo model (e.g., 'product.product', 'sale.order')"
                    }
                },
                "required": ["query"]
            }
        }
        logger.info("Registered odoo_retriever RAG tool")
        
    async def _load_tools(self):
        """Load tool definitions from mcp.json and tools registry"""
        # Load from mcp.json (legacy)
        mcp_file = Path("mcp.json")
        if mcp_file.exists():
            with open(mcp_file) as f:
                config = json.load(f)
                self.tools = {tool["name"]: tool for tool in config.get("tools", [])}
                self.resources = config.get("resources", [])
                self.prompts = config.get("prompts", [])

        # Load from tools registry (production)
        try:
            from app.core.tools import ALL_TOOL_DEFINITIONS
            for tool_def in ALL_TOOL_DEFINITIONS:
                name = tool_def["function"]["name"]
                self.tools[name] = tool_def
            logger.info(f"Loaded {len(ALL_TOOL_DEFINITIONS)} tools from registry")
        except Exception as e:
            logger.warning(f"Could not load tools from registry: {e}")
    
    def get_available_tools(self) -> List[Dict[str, Any]]:
        """Get list of available tools"""
        return list(self.tools.values())
    
    async def call_tool(self, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """Call a tool with given arguments"""
        if tool_name not in self.tools:
            raise ValueError(f"Tool {tool_name} not found")
        
        logger.info(f"Calling tool: {tool_name}", arguments=arguments)
        
        try:
            # Route to appropriate service
            if tool_name == "odoo_retriever":
                return await self._call_rag_retriever(arguments)
            elif tool_name.startswith("odoo_"):
                return await self._call_odoo_tool(tool_name, arguments)
            elif tool_name.startswith("hubspot_"):
                return await self._call_hubspot_tool(tool_name, arguments)
            elif tool_name in ["query_ai", "generate_insights"]:
                return await self._call_llm_tool(tool_name, arguments)
            elif tool_name == "get_inventory":
                return await self._get_inventory(arguments)
            elif tool_name == "search_contacts":
                return await self._search_contacts(arguments)
            else:
                raise ValueError(f"Tool handler not implemented: {tool_name}")
        except Exception as e:
            logger.error(f"Error calling tool {tool_name}: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }
    
    async def _call_odoo_tool(self, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """Call Odoo-specific tools"""
        if not self.odoo_service or not self.odoo_service.client:
            return {"success": False, "error": "Odoo service not available"}
        
        if tool_name == "odoo_get_models":
            models = self.odoo_service.client.get_models()
            return {"success": True, "result": models}
        
        elif tool_name == "odoo_search_read":
            model = arguments.get("model")
            domain = arguments.get("domain", [])
            fields = arguments.get("fields")
            limit = arguments.get("limit", 10)
            
            result = self.odoo_service.client.search_read(
                model, domain, fields=fields, limit=limit
            )
            return {"success": True, "result": result}
        
        elif tool_name == "odoo_execute_method":
            model = arguments.get("model")
            method = arguments.get("method")
            args = arguments.get("args", [])
            kwargs = arguments.get("kwargs", {})
            
            result = self.odoo_service.client.execute_method(
                model, method, *args, **kwargs
            )
            return {"success": True, "result": result}
        
        else:
            return {"success": False, "error": f"Unknown Odoo tool: {tool_name}"}
    
    async def _call_hubspot_tool(self, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """Call HubSpot-specific tools via tools registry"""
        from app.core.tools import dispatch_tool
        return await dispatch_tool(tool_name, arguments, mcp_server=self)
    
    async def _call_rag_retriever(self, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """Call RAG retriever tool to get relevant Odoo context"""
        if not self.rag_pipeline:
            return {"success": False, "error": "RAG pipeline not initialized"}
        
        try:
            query = arguments.get("query")
            top_k = arguments.get("top_k", 5)
            filter_model = arguments.get("filter_model")
            
            if not query:
                return {"success": False, "error": "Query parameter is required"}
            
            # Retrieve relevant context
            result = await self.rag_pipeline.query(
                query=query,
                top_k=top_k,
                filter_model=filter_model
            )
            
            # Format response for MCP
            return {
                "success": True,
                "context": result["context"],
                "sources": result["sources"],
                "document_count": result["document_count"]
            }
            
        except Exception as e:
            logger.error(f"Error in RAG retriever: {str(e)}")
            return {"success": False, "error": str(e)}
    
    async def _call_llm_tool(self, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """Call LLM-specific tools"""
        if not self.llm_service:
            return {"success": False, "error": "LLM service not initialized"}
        
        try:
            if tool_name == "query_ai":
                # Query with RAG context
                query = arguments.get("query")
                context = arguments.get("context", "")
                
                response = await self.llm_service.generate_with_context(
                    query=query,
                    context=context,
                    sources=arguments.get("sources", [])
                )
                
                return {
                    "success": response["status"] == "success",
                    "response": response.get("response", ""),
                    "sources": response.get("sources", [])
                }
            
            elif tool_name == "generate_insights":
                data = arguments.get("data", {})
                result = await self.llm_service.generate_insights(data)
                return result
            
            else:
                return {"success": False, "error": f"Unknown LLM tool: {tool_name}"}
                
        except Exception as e:
            logger.error(f"Error in LLM tool {tool_name}: {str(e)}")
            return {"success": False, "error": str(e)}
    
    async def _get_inventory(self, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """Get inventory from Odoo"""
        product_id = arguments.get("product_id")
        result = await self.odoo_service.get_inventory(product_id)
        return result
    
    async def _search_contacts(self, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """Search contacts from HubSpot"""
        query = arguments.get("query", "")
        # TODO: Implement HubSpot contact search
        return {
            "success": True,
            "contacts": []
        }
    
    async def shutdown(self):
        """Shutdown MCP server"""
        logger.info("Shutting down MCP Server...")
