# 🚀 ZettaSynk Backend - Quick Reference

## Start Commands

```bash
# Quick start (recommended)
cd backend && chmod +x start.sh && ./start.sh

# Docker
cd backend && docker-compose up

# Manual
cd backend && python -m venv venv && source venv/bin/activate && pip install -r requirements.txt && uvicorn app.main:app --reload
```

## URLs
- API: http://localhost:8000
- Docs: http://localhost:8000/docs
- Health: http://localhost:8000/health
- MCP Tools: http://localhost:8000/mcp/tools

## Files Created
📁 25+ files including:
- ✅ FastAPI app (app/main.py)
- ✅ MCP server (app/core/mcp_server.py)
- ✅ API endpoints (app/api/v1/*)
- ✅ Docker setup (docker-compose.yml)
- ✅ Configuration (app/config.py)
- ✅ MCP tools (mcp.json)

## MCP Tools (10 Available)
1. search_hubspot_contacts
2. create_hubspot_deal
3. get_odoo_inventory
4. create_odoo_sales_order
5. query_business_data (RAG)
6. sync_crm_to_erp
7. get_customer_360_view
8. analyze_sales_trends
9. predict_revenue
10. identify_at_risk_customers

## Next Steps
1. Edit .env with your credentials
2. Run: `cd backend && ./start.sh`
3. Visit http://localhost:8000/docs
4. Implement business logic (see IMPLEMENTATION_GUIDE.md)

## Documentation
- README.md - Overview
- GETTING_STARTED.md - Quick start
- IMPLEMENTATION_GUIDE.md - Full implementation plan
- BACKEND_SUMMARY.md - Complete summary

## Status
✅ Infrastructure: COMPLETE
🚧 Business Logic: TO IMPLEMENT
⏱️ Estimated: 30-40 hours to full implementation
