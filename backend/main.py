"""
FastAPI Main Application
ZettaSynk Enterprise Intelligence Platform
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

from app.core.config import settings
from app.core.mcp_server import MCPServer
from app.api.routes import odoo

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Global MCP server instance
mcp_server = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    global mcp_server
    
    # Startup
    logger.info("Starting ZettaSynk Platform...")
    mcp_server = MCPServer()
    await mcp_server.initialize()
    logger.info("MCP Server initialized")
    
    yield
    
    # Shutdown
    logger.info("Shutting down ZettaSynk Platform...")
    if mcp_server:
        await mcp_server.shutdown()
    logger.info("Shutdown complete")


# Create FastAPI app
app = FastAPI(
    title="ZettaSynk API",
    description="Enterprise Intelligence Platform API",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(odoo.router, prefix="/api/v1")


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "ZettaSynk Enterprise Intelligence Platform",
        "version": "1.0.0",
        "status": "running"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "mcp_initialized": mcp_server is not None
    }


@app.get("/api/v1/mcp/tools")
async def get_mcp_tools():
    """Get available MCP tools"""
    if not mcp_server:
        return {"error": "MCP server not initialized"}
    
    tools = mcp_server.get_available_tools()
    return {
        "success": True,
        "tools": tools,
        "count": len(tools)
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
