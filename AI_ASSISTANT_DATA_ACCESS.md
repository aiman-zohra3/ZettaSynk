# AI Assistant - Odoo Data Access Report

## Overview
The AI Assistant in ZettaSynk is connected to your Odoo instance through a RAG (Retrieval-Augmented Generation) system that allows it to access and query real Odoo data.

**Status**: ✅ **FULLY OPERATIONAL**

---

## Indexed Odoo Modules

The AI Assistant currently has access to data from the following Odoo modules:

### 1. **Products** (`product.product`)
- **Status**: ✅ Active
- **Records Indexed**: 62 products
- **Fields Available**: 
  - Product Name
  - Default Code/SKU
  - List Price
  - Product Type
  - Category
  - Sales Description
- **Example Query**: "What products do we have?" or "Show me available products"
- **Test Result**: ✅ Successfully retrieves product data (Office Combo, Drawer, Painting, etc.)

### 2. **Customers/Partners** (`res.partner`)
- **Status**: ✅ Active
- **Records Indexed**: 97 customer/partner records
- **Fields Available**:
  - Partner Name
  - Email
  - Phone
  - City
  - Country
  - Customer Rank
  - Supplier Rank
- **Example Query**: "Show me our customers" or "Who is our partner?"
- **Test Result**: ✅ Successfully retrieves partner data (Yin Lee, Hubert Blank, Sebastian Carter, etc.)

### 3. **Sales Orders** (`sale.order`)
- **Status**: ✅ Active
- **Records Indexed**: 29 sales orders
- **Fields Available**:
  - Order Reference/Name
  - Customer/Partner
  - Order Date
  - Total Amount
  - Order State/Status
- **Example Query**: "Show me recent sales orders" or "What sales do we have?"
- **Test Result**: ✅ Successfully retrieves sales data (S00025, S00023, S00026, etc.)

### 4. **Invoices** (`account.move`)
- **Status**: ✅ Active
- **Records Indexed**: 30 invoice records
- **Fields Available**:
  - Invoice Number
  - Customer/Partner
  - Invoice Date
  - Total Amount
  - Invoice State
  - Move Type (Invoice, Bill, etc.)
- **Example Query**: "Show me invoices" or "What are our accounting entries?"
- **Test Result**: ✅ Successfully retrieves invoice data (INV/2025/00006, INV/2025/00009, etc.)

### 5. **Inventory/Stock** (`stock.quant`)
- **Status**: ✅ Active
- **Records Indexed**: 38 stock records
- **Fields Available**:
  - Product
  - Location
  - Quantity on Hand
  - Reserved Quantity
- **Example Query**: "What inventory do we have?" or "Show me stock levels"
- **Test Result**: ✅ Successfully retrieves inventory data

### 6. **CRM Leads** (`crm.lead`)
- **Status**: ⚠️ Partially Indexed
- **Records Indexed**: Attempted but model may not exist in current Odoo instance
- **Fields Available** (if exists):
  - Lead Name
  - Partner
  - Expected Revenue
  - Probability
  - Stage
  - Assigned User
- **Example Query**: "Show me CRM leads" or "What opportunities do we have?"
- **Note**: May need to verify if CRM module is installed in Odoo

---

## Technical Details

### RAG System Configuration
- **Vector Store**: In-memory numpy-based vector store
- **Embedding Model**: sentence-transformers (384-dimensional embeddings)
- **Total Documents**: 256 documents indexed
- **Vector Store Size**: 899KB (persisted to disk)
- **Relevance Threshold**: 0.3 (optimized for Odoo data)

### LLM Configuration
- **Provider**: OpenRouter API
- **Model**: deepseek/deepseek-chat
- **Context Window**: Uses top 5 most relevant documents per query
- **Response Type**: Natural language with source citations

### Data Indexing
- **Last Indexed**: December 2025
- **Update Method**: Manual re-indexing via `index_odoo_data.py` script
- **Auto-refresh**: Not currently implemented (planned feature)

---

## How It Works

1. **User Query**: User asks a question in the AI Assistant chat
2. **Vector Search**: Query is converted to embeddings and searched against indexed Odoo data
3. **Context Retrieval**: Top 5 most relevant Odoo records are retrieved
4. **LLM Generation**: Query + retrieved data is sent to LLM for natural language response
5. **Response**: User receives answer with citations showing which Odoo records were used

### Example Flow:
```
User: "What products do we sell?"
  ↓
Vector Search: Finds relevant product.product records
  ↓
Retrieved: [Office Combo, Drawer, Painting, Desk Pad, Wiring Services]
  ↓
LLM Response: "Based on your Odoo database, you sell the following products:
              1. Office Combo
              2. Drawer
              3. Painting
              ..."
  ↓
Sources Shown: product.product records with IDs and relevance scores
```

---

## Current Capabilities

### ✅ What the AI CAN Do:
- Answer questions about specific products, customers, sales orders, invoices, and inventory
- Retrieve real-time data from indexed Odoo records
- Provide context-aware responses with source citations
- Cross-reference data (e.g., "Which customer ordered product X?")
- Summarize information from multiple records
- Search by name, ID, or description fields

### ⚠️ Current Limitations:
- **Data Freshness**: Shows data from last indexing (not real-time)
- **Limited Fields**: Only specific fields from each model are indexed
- **Record Limit**: Limited to 50-100 records per model (configurable)
- **No Write Operations**: Cannot create, update, or delete Odoo records
- **No Complex Queries**: Cannot perform SQL-like joins or aggregations
- **CRM Module**: May not have full CRM data if module not installed

---

## Usage Examples

### Product Queries:
- "What products are available?"
- "Show me products with price information"
- "List all services we offer"
- "What is the price of Office Combo?"

### Customer Queries:
- "Who are our customers?"
- "Show me partner information"
- "List customers in a specific city"
- "Find contact details for [customer name]"

### Sales Queries:
- "Show me recent sales orders"
- "What is the status of order S00025?"
- "How many sales orders do we have?"
- "What orders were placed in December?"

### Invoice Queries:
- "Show me recent invoices"
- "What invoices are outstanding?"
- "List accounting entries"
- "Show me invoice INV/2025/00006"

### Inventory Queries:
- "What inventory do we have?"
- "Show me stock levels"
- "Which products are in stock?"
- "What is the quantity of [product]?"

---

## Future Enhancements

### Planned Features:
1. **Real-time Data Sync**: Automatic indexing when Odoo data changes
2. **More Modules**: Add support for HR, Projects, Manufacturing, etc.
3. **Write Operations**: Allow AI to create/update records with user confirmation
4. **Advanced Analytics**: Aggregate data, trends, forecasts
5. **Multi-modal Search**: Search by attachments, images, documents
6. **Custom Fields**: Index custom fields specific to your Odoo instance

### Configuration Options:
- Adjust record limits per module
- Configure which fields to index
- Set custom relevance thresholds
- Schedule automatic re-indexing

---

## Maintenance

### Re-indexing Data:
To refresh the AI Assistant's knowledge with latest Odoo data:

```bash
cd /Users/abdulraheem/Desktop/University/FYP/zettasynk/zettasynk/backend
source venv/bin/activate
python index_odoo_data.py
```

### Monitoring:
- Check backend logs for RAG query performance
- Monitor vector search relevance scores
- Review LLM token usage and costs

---

## API Endpoints

### Chat with AI:
```
POST /api/ai-chat
Body: { "message": "your question here" }
```

### Backend RAG Query:
```
POST http://localhost:8000/api/v1/rag/query
Body: { 
  "query": "your question", 
  "chat_history": [] 
}
```

### Document Retrieval:
```
POST http://localhost:8000/api/v1/rag/retrieve
Body: { 
  "query": "search term", 
  "top_k": 5 
}
```

---

## Verification Tests

All tests performed on **December 5, 2025**:

| Module | Test Query | Status | Sample Results |
|--------|-----------|--------|----------------|
| Products | "List some products" | ✅ Pass | Office Combo, Drawer, Painting |
| Partners | "Show me partner information" | ✅ Pass | Yin Lee, Hubert Blank, Sebastian Carter |
| Sales | "Show me sales orders" | ✅ Pass | S00025, S00023, S00026 |
| Invoices | "Show me invoice information" | ✅ Pass | INV/2025/00006, INV/2025/00009 |
| Inventory | "What inventory do we have?" | ✅ Pass | Multiple stock.quant records |

---

## Support

For issues or questions:
1. Check backend logs: `backend/logs/`
2. Verify Odoo connection: Test via `/api/v1/odoo/health`
3. Re-index data if responses seem outdated
4. Review RAG configuration in `backend/app/config.py`

**Last Updated**: December 5, 2025
**Document Version**: 1.0
