# Enterprise Intelligence Platform Backend

## Overview
FastAPI backend integrating HubSpot CRM, Odoo ERP, and LLM capabilities using Model Context Protocol (MCP).

## Architecture
- **MCP Server**: Orchestrates tools and services
- **HubSpot Service**: CRM operations with OAuth
- **Odoo Service**: ERP operations via XML-RPC
- **LLM Service**: RAG pipeline with vector embeddings
- **Real-time Sync**: Event-driven data synchronization
- **Canonical Data Model**: Unified data representation

## Tech Stack
- FastAPI (async)
- Pydantic v2
- SQLAlchemy 2.0
- Redis (caching/queuing)
- PostgreSQL
- ChromaDB (vector store)
- OpenAI/OpenRouter (LLM)

## Getting Started

### Prerequisites
- Python 3.11+
- Docker & Docker Compose
- PostgreSQL 15+
- Redis 7+

### Installation

1. Clone and setup:
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

2. Configure environment:
```bash
cp .env.example .env
# Edit .env with your credentials
```

3. Initialize database:
```bash
alembic upgrade head
python scripts/init_db.py
```

4. Run with Docker:
```bash
docker-compose up -d
```

5. Run locally:
```bash
uvicorn app.main:app --reload --port 8000
```

## API Documentation
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- MCP Tools: http://localhost:8000/mcp/tools

## Project Structure
See full structure in project root.

## Features
- ✅ HubSpot OAuth & API integration
- ✅ Odoo XML-RPC integration
- ✅ LLM with RAG pipeline
- ✅ Real-time data synchronization
- ✅ Vector embeddings for semantic search
- ✅ Event-driven architecture
- ✅ MCP tool orchestration
- ✅ Webhook handlers
- ✅ Background workers
- ✅ Comprehensive error handling

## License
MIT
