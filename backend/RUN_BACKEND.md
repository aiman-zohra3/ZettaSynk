# Running the ZettaSynk Backend with Odoo Integration

## Prerequisites

1. Python 3.10 or higher
2. Odoo account with credentials
3. pip (Python package manager)

## Quick Start

### 1. Install Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 2. Configure Environment

The `.env` file is already configured with your Odoo credentials:
```bash
ODOO_URL=https://zettasynk1.odoo.com/
ODOO_DB=zettasynk1
ODOO_USERNAME=abdulraheem1122453@gmail.com
ODOO_PASSWORD=Raheeem@123
```

### 3. Start the Backend Server

```bash
cd backend
python main.py
```

Or using uvicorn directly:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 4. Verify Backend is Running

Open your browser and visit:
- http://localhost:8000 - Root endpoint
- http://localhost:8000/docs - Interactive API documentation (Swagger)
- http://localhost:8000/health - Health check
- http://localhost:8000/api/v1/odoo/health - Odoo connection health

### 5. Test Odoo Integration

```bash
# Get all Odoo models
curl http://localhost:8000/api/v1/odoo/models

# Get module statistics
curl http://localhost:8000/api/v1/odoo/modules/stats

# Get inventory
curl http://localhost:8000/api/v1/odoo/inventory

# Get partners/customers
curl http://localhost:8000/api/v1/odoo/partners

# Get products
curl http://localhost:8000/api/v1/odoo/products

# Get employees
curl http://localhost:8000/api/v1/odoo/employees
```

## Running with Next.js Frontend

### Terminal 1: Backend Server
```bash
cd backend
python main.py
```

### Terminal 2: Frontend Server
```bash
# In the root directory
npm run dev
```

Now visit http://localhost:3000/erp to see your ERP dashboard with live Odoo data!

## API Endpoints

### Odoo Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/odoo/health` | GET | Check Odoo connection |
| `/api/v1/odoo/models` | GET | Get all available Odoo models |
| `/api/v1/odoo/modules/stats` | GET | Get statistics for each module |
| `/api/v1/odoo/inventory` | GET | Get inventory data |
| `/api/v1/odoo/partners` | GET | Get partners/customers |
| `/api/v1/odoo/products` | GET | Get products |
| `/api/v1/odoo/employees` | GET | Get employees |
| `/api/v1/odoo/sales-order` | POST | Create a sales order |
| `/api/v1/odoo/search/{model}` | GET | Generic search for any model |

### MCP Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/mcp/tools` | GET | Get available MCP tools |

## Data Flow

```
┌─────────────────┐
│   Next.js UI    │
│  (localhost:    │
│     3000)       │
└────────┬────────┘
         │ HTTP Request
         ↓
┌─────────────────┐
│  Next.js API    │
│    Route:       │
│ /api/odoo/      │
│    modules      │
└────────┬────────┘
         │ Fetch
         ↓
┌─────────────────┐
│ FastAPI Backend │
│  (localhost:    │
│     8000)       │
│                 │
│ /api/v1/odoo/   │
│ modules/stats   │
└────────┬────────┘
         │ XML-RPC
         ↓
┌─────────────────┐
│  Odoo ERP       │
│ zettasynk1.     │
│   odoo.com      │
└─────────────────┘
```

## Troubleshooting

### Backend won't start
- Make sure Python 3.10+ is installed: `python --version`
- Install dependencies: `pip install -r requirements.txt`
- Check if port 8000 is available: `lsof -i :8000`

### Odoo connection errors
- Verify credentials in `backend/.env`
- Check Odoo URL is accessible: `curl https://zettasynk1.odoo.com`
- Test credentials by logging into Odoo web interface
- Check logs for detailed error messages

### Frontend not showing data
- Make sure backend is running on port 8000
- Check browser console for errors (F12)
- Verify `NEXT_PUBLIC_BACKEND_URL` in `.env.local`
- Check Network tab for failed API calls

### CORS errors
- Backend CORS is configured for `http://localhost:3000`
- If using different port, update `main.py` CORS settings

## Development Tips

1. **Auto-reload**: Both servers support hot reload
   - Backend: `uvicorn main:app --reload`
   - Frontend: `npm run dev`

2. **API Documentation**: Visit http://localhost:8000/docs for interactive API testing

3. **Logs**: Backend logs show connection status and errors

4. **Testing**: Use curl, Postman, or the Swagger UI to test endpoints

## Next Steps

1. ✅ Backend running with Odoo integration
2. ✅ Frontend fetching live data
3. 🔄 Add more Odoo endpoints as needed
4. 🔄 Implement caching for better performance
5. 🔄 Add authentication and authorization
6. 🔄 Deploy to production

## Support

For issues:
1. Check backend logs
2. Check browser console
3. Verify Odoo credentials
4. Test endpoints with curl
5. Review documentation files in `backend/` directory
