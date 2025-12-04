# ZettaSynk Backend - Complete Implementation Guide

## Project Status
✅ **Core Infrastructure Created**
- Docker Compose setup with PostgreSQL, Redis, ChromaDB
- FastAPI application structure
- Configuration management
- MCP server definition (mcp.json)
- Requirements and environment setup

## 📁 Complete File Structure

```
backend/
├── app/
│   ├── __init__.py ✅
│   ├── main.py ✅
│   ├── config.py ✅
│   ├── models/
│   │   ├── __init__.py
│   │   ├── canonical.py (Unified data models)
│   │   ├── hubspot.py (HubSpot-specific models)
│   │   └── odoo.py (Odoo-specific models)
│   ├── core/
│   │   ├── __init__.py
│   │   ├── mcp_server.py (MCP server implementation)
│   │   ├── mcp_tools.json (Tool definitions) ✅ see mcp.json
│   │   └── event_bus.py (Event-driven communication)
│   ├── services/
│   │   ├── __init__.py
│   │   ├── base_service.py (Base service class)
│   │   ├── hubspot_service.py (HubSpot CRM integration)
│   │   ├── odoo_service.py (Odoo ERP integration)
│   │   ├── llm_service.py (LLM/RAG integration)
│   │   ├── data_sync_service.py (Real-time sync)
│   │   └── mcp_orchestrator.py (MCP tool orchestration)
│   ├── api/
│   │   ├── __init__.py
│   │   ├── v1/
│   │   │   ├── __init__.py
│   │   │   ├── hubspot.py (HubSpot endpoints)
│   │   │   ├── odoo.py (Odoo endpoints)
│   │   │   ├── llm.py (LLM endpoints)
│   │   │   └── sync.py (Sync endpoints)
│   │   └── webhooks.py (Webhook handlers)
│   ├── database/
│   │   ├── __init__.py
│   │   ├── connection.py (DB connections)
│   │   ├── models.py (SQLAlchemy models)
│   │   └── repositories.py (Repository pattern)
│   ├── ai/
│   │   ├── __init__.py
│   │   ├── rag_pipeline.py (RAG implementation)
│   │   ├── embeddings.py (Vector embeddings)
│   │   ├── vector_store.py (Vector DB ops)
│   │   └── prompt_templates.py (LLM prompts)
│   ├── workers/
│   │   ├── __init__.py
│   │   ├── sync_worker.py (Background sync)
│   │   └── event_processor.py (Event queue)
│   └── utils/
│       ├── __init__.py
│       ├── logger.py (Custom logging)
│       ├── validators.py (Data validation)
│       ├── transformers.py (Data transformation)
│       └── helpers.py (Helper functions)
├── tests/
│   ├── __init__.py
│   ├── test_hubspot.py
│   ├── test_odoo.py
│   └── test_llm.py
├── scripts/
│   ├── init_db.py
│   └── mcp_client.py
├── requirements.txt ✅
├── .env.example ✅
├── docker-compose.yml ✅
├── Dockerfile ✅
├── alembic.ini
└── mcp.json ✅
```

## 🚀 Next Steps to Complete the Backend

### Phase 1: Core Models (Priority: HIGH)
Create the following files:

1. **app/models/canonical.py** - Unified data models
2. **app/models/hubspot.py** - HubSpot models
3. **app/models/odoo.py** - Odoo models

### Phase 2: Database Layer (Priority: HIGH)
4. **app/database/connection.py** - Database connection management
5. **app/database/models.py** - SQLAlchemy ORM models
6. **app/database/repositories.py** - Data access layer

### Phase 3: Core Services (Priority: HIGH)
7. **app/core/mcp_server.py** - MCP server implementation
8. **app/core/event_bus.py** - Event bus for real-time sync
9. **app/services/base_service.py** - Base service class

### Phase 4: Integration Services (Priority: HIGH)
10. **app/services/hubspot_service.py** - HubSpot API integration
11. **app/services/odoo_service.py** - Odoo XML-RPC integration
12. **app/services/llm_service.py** - LLM and RAG pipeline
13. **app/services/mcp_orchestrator.py** - Tool orchestration

### Phase 5: AI/ML Components (Priority: MEDIUM)
14. **app/ai/rag_pipeline.py** - RAG implementation
15. **app/ai/embeddings.py** - Vector embeddings
16. **app/ai/vector_store.py** - ChromaDB operations
17. **app/ai/prompt_templates.py** - LLM prompt templates

### Phase 6: API Endpoints (Priority: MEDIUM)
18. **app/api/v1/hubspot.py** - HubSpot REST endpoints
19. **app/api/v1/odoo.py** - Odoo REST endpoints
20. **app/api/v1/llm.py** - LLM query endpoints
21. **app/api/v1/sync.py** - Sync status endpoints
22. **app/api/webhooks.py** - Webhook receivers

### Phase 7: Background Workers (Priority: MEDIUM)
23. **app/workers/sync_worker.py** - Celery background tasks
24. **app/workers/event_processor.py** - Event queue processor
25. **app/services/data_sync_service.py** - Sync orchestration

### Phase 8: Utilities (Priority: LOW)
26. **app/utils/logger.py** - Structured logging
27. **app/utils/validators.py** - Data validation
28. **app/utils/transformers.py** - Data transformation
29. **app/utils/helpers.py** - Helper utilities

### Phase 9: Database Migrations (Priority: MEDIUM)
30. **alembic.ini** - Alembic configuration
31. **alembic/env.py** - Migration environment
32. **alembic/versions/** - Migration scripts

### Phase 10: Scripts & Tests (Priority: LOW)
33. **scripts/init_db.py** - Database initialization
34. **scripts/mcp_client.py** - MCP client for testing
35. **tests/** - Test suite

## 🔑 Key Implementation Points

### MCP Server Architecture
```python
class MCPServer:
    """
    MCP Server handles:
    - Tool registration and discovery
    - Request routing to appropriate services
    - Response formatting
    - Error handling
    """
    
    async def call_tool(self, tool_name: str, arguments: dict):
        # Route to appropriate service
        if tool_name.startswith("search_hubspot"):
            return await self.hubspot_service.execute(tool_name, arguments)
        elif tool_name.startswith("get_odoo"):
            return await self.odoo_service.execute(tool_name, arguments)
        elif tool_name == "query_business_data":
            return await self.llm_service.query_with_rag(arguments)
```

### Canonical Data Model
```python
class CanonicalCustomer(BaseModel):
    """Unified customer model"""
    id: UUID
    name: str
    email: str
    # Maps to both HubSpot contacts and Odoo partners
    hubspot_id: Optional[str]
    odoo_id: Optional[int]
    # Unified fields
    total_revenue: Decimal
    last_interaction: datetime
```

### RAG Pipeline
```python
class RAGPipeline:
    """
    1. Embed query
    2. Search vector store
    3. Retrieve relevant docs
    4. Generate context
    5. Query LLM with context
    """
    
    async def query(self, question: str) -> dict:
        embeddings = await self.embed(question)
        docs = await self.vector_store.search(embeddings)
        context = self.build_context(docs)
        response = await self.llm.generate(question, context)
        return {"answer": response, "sources": docs}
```

### Real-time Sync
```python
class DataSyncService:
    """
    - Webhook listeners for HubSpot/Odoo
    - Change detection
    - Bidirectional sync
    - Conflict resolution
    """
    
    async def sync_customer(self, customer_id: str):
        # Fetch from both systems
        hubspot_data = await self.hubspot.get_contact(customer_id)
        odoo_data = await self.odoo.get_partner(customer_id)
        
        # Transform to canonical
        canonical = self.transformer.to_canonical(hubspot_data, odoo_data)
        
        # Store and emit event
        await self.db.save(canonical)
        await self.event_bus.publish("customer.synced", canonical)
```

## 🔧 Configuration Required

### Environment Variables
See `.env.example` for all required variables. Key ones:
- `HUBSPOT_API_KEY` / OAuth credentials
- `ODOO_URL`, `ODOO_USERNAME`, `ODOO_PASSWORD`
- `OPENROUTER_API_KEY`
- `DATABASE_URL`
- `REDIS_URL`

### HubSpot Setup
1. Create HubSpot app
2. Configure OAuth scopes: `crm.objects.contacts.read`, `crm.objects.deals.write`
3. Set up webhooks for real-time updates
4. Add webhook secret to `.env`

### Odoo Setup
1. Enable XML-RPC access
2. Create API user with appropriate permissions
3. Note database name and URL

## 🧪 Testing

```bash
# Run all tests
pytest

# Test specific module
pytest tests/test_hubspot.py

# Test with coverage
pytest --cov=app tests/

# Test MCP server
python scripts/mcp_client.py
```

## 📊 Monitoring

- **Prometheus metrics**: http://localhost:9090
- **Application logs**: `logs/app.log`
- **Health check**: http://localhost:8000/health
- **API docs**: http://localhost:8000/docs

## 🚀 Deployment

```bash
# Development
docker-compose up

# Production
docker-compose -f docker-compose.prod.yml up -d

# Scale workers
docker-compose up --scale worker=3
```

## 📝 TODO
- [ ] Implement all model classes
- [ ] Create database schema with Alembic
- [ ] Implement HubSpot OAuth flow
- [ ] Implement Odoo XML-RPC client
- [ ] Build RAG pipeline with ChromaDB
- [ ] Create API endpoints
- [ ] Set up background workers
- [ ] Add comprehensive tests
- [ ] Add API rate limiting
- [ ] Implement caching strategy
- [ ] Add monitoring dashboards
- [ ] Write API documentation
- [ ] Create deployment guide

## 🤝 Integration with Frontend

The Next.js frontend at `/Users/abdulraheem/Desktop/University/FYP/zettasynk/zettasynk` can connect to:

- **API Base URL**: `http://localhost:8000/api/v1`
- **WebSocket**: `ws://localhost:8000/ws` (for real-time updates)
- **Health**: `http://localhost:8000/health`

Update the frontend `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_WS_URL=ws://localhost:8000/ws
```

## 📚 Resources

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [HubSpot API](https://developers.hubspot.com/docs/api/overview)
- [Odoo XML-RPC](https://www.odoo.com/documentation/16.0/developer/reference/external_api.html)
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [LangChain RAG](https://python.langchain.com/docs/use_cases/question_answering/)

---

**Status**: Core infrastructure complete. Ready for implementation of business logic.
**Estimated Completion**: 40-60 hours for full implementation
**Priority**: Start with Phase 1-4 for MVP functionality
