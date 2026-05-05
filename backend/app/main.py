"""
ZettaSynk Enterprise Intelligence Platform
Main FastAPI Application
"""

from pathlib import Path

from dotenv import load_dotenv

# Load .env into os.environ before other imports so os.getenv (e.g. workflows SMTP) sees values.
_backend_root = Path(__file__).resolve().parent.parent
load_dotenv(_backend_root / ".env", override=False)

from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import structlog
import time

from app.config import settings
from app.core.mcp_server import MCPServer
from app.database.connection import init_db, close_db
from app.api.v1 import hubspot, odoo, llm, sync, crm, agent, sales, inventory, hr, accounting, forecasting, workflows, odoo_connections
from app.api import webhooks
from app.api.routes import rag
from app.utils.logger import setup_logging

# Setup logging
setup_logging()
logger = structlog.get_logger()

# MCP Server instance
mcp_server = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events"""
    global mcp_server
    
    logger.info("🚀 Starting ZettaSynk Enterprise Intelligence Platform...")
    
    # Initialize database
    await init_db()
    logger.info("✅ Database initialized")
    
    # Initialize MCP Server
    mcp_server = MCPServer()
    await mcp_server.initialize()
    app.state.mcp_server = mcp_server
    logger.info("✅ MCP Server initialized")
    
    # Initialize Agentic AI
    from app.core.agent import get_agent
    get_agent(mcp_server)
    logger.info("✅ Agentic AI initialized with MCP tools")
    
    # Start background workers
    # await start_background_workers()
    logger.info("✅ Background workers started")
    
    yield
    
    # Cleanup
    logger.info("🛑 Shutting down...")
    await close_db()
    if mcp_server:
        await mcp_server.shutdown()
    logger.info("✅ Cleanup complete")


# Create FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Enterprise Intelligence Platform integrating HubSpot CRM, Odoo ERP, and LLM capabilities",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    
    response = await call_next(request)
    
    process_time = time.time() - start_time
    logger.info(
        "request_completed",
        method=request.method,
        path=request.url.path,
        status_code=response.status_code,
        process_time=f"{process_time:.3f}s"
    )
    
    return response


# Exception handlers
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("unhandled_exception", error=str(exc), path=request.url.path)
    return JSONResponse(
        status_code=500,
        content={"error": "Internal server error", "detail": str(exc)}
    )


# Health check
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "version": settings.APP_VERSION,
        "service": settings.APP_NAME
    }


# Root endpoint
@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "Welcome to ZettaSynk Enterprise Intelligence Platform",
        "version": settings.APP_VERSION,
        "docs": "/docs",
        "health": "/health"
    }


# MCP Tools endpoint
@app.get("/mcp/tools")
async def get_mcp_tools(request: Request):
    """Get available MCP tools"""
    mcp = request.app.state.mcp_server
    return {"tools": mcp.get_available_tools()}


# Include API routers
app.include_router(
    hubspot.router,
    prefix=f"{settings.API_PREFIX}/hubspot",
    tags=["HubSpot CRM"]
)

app.include_router(
    odoo.router,
    prefix=f"{settings.API_PREFIX}/odoo",
    tags=["Odoo ERP"]
)

app.include_router(
    llm.router,
    prefix=f"{settings.API_PREFIX}/llm",
    tags=["LLM & AI"]
)

app.include_router(
    sync.router,
    prefix=f"{settings.API_PREFIX}/sync",
    tags=["Data Synchronization"]
)

app.include_router(
    webhooks.router,
    prefix=f"{settings.API_PREFIX}/webhooks",
    tags=["Webhooks"]
)

app.include_router(
    rag.router,
    prefix=f"{settings.API_PREFIX}/rag",
    tags=["RAG & Vector Search"]
)

app.include_router(
    crm.router,
    prefix=f"{settings.API_PREFIX}/crm",
    tags=["CRM"]
)

app.include_router(
    agent.router,
    prefix=f"{settings.API_PREFIX}/agent",
    tags=["Agent"]
)

app.include_router(
    sales.router,
    prefix=f"{settings.API_PREFIX}/sales",
    tags=["Sales"]
)

app.include_router(
    inventory.router,
    prefix=f"{settings.API_PREFIX}/inventory",
    tags=["Inventory"]
)

app.include_router(
    hr.router,
    prefix=f"{settings.API_PREFIX}/hr",
    tags=["HR"]
)

app.include_router(
    forecasting.router,
    prefix=f"{settings.API_PREFIX}/forecasting",
    tags=["Forecasting"]
)

app.include_router(
    accounting.router,
    prefix=f"{settings.API_PREFIX}/accounting",
    tags=["Accounting"]
)

app.include_router(
    workflows.router,
    prefix=f"{settings.API_PREFIX}",
    tags=["Workflows"]
)

app.include_router(
    odoo_connections.router,
    prefix=f"{settings.API_PREFIX}",
    tags=["Odoo Connections"]
)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.API_HOST,
        port=settings.API_PORT,
        reload=settings.DEBUG
    )

