# Odoo MCP Integration - Implementation Guide

## Overview
The Odoo MCP (Model Context Protocol) integration has been successfully integrated into the ZettaSynk backend. This integration provides seamless communication with Odoo ERP systems via XML-RPC.

## Architecture

### Components

#### 1. **OdooClient** (`app/services/odoo_service.py`)
The core client for XML-RPC communication with Odoo.

**Key Features:**
- XML-RPC based communication
- Authentication with timeout and SSL verification
- Redirect handling
- Connection pooling via RedirectTransport

**Main Methods:**
- `execute_method(model, method, *args, **kwargs)` - Execute any Odoo model method
- `get_models()` - List all available Odoo models
- `get_model_info(model_name)` - Get model metadata
- `get_model_fields(model_name)` - Get field definitions
- `search_read(model_name, domain, fields, offset, limit, order)` - Search and read records
- `read_records(model_name, ids, fields)` - Read specific records by ID

#### 2. **OdooService** (`app/services/odoo_service.py`)
High-level service wrapper providing async methods for common operations.

**Methods:**
- `get_inventory(product_id)` - Fetch inventory from `stock.quant`
- `create_sales_order(order_data)` - Create sales orders
- `sync_data()` - Sync data from Odoo

#### 3. **MCPServer** (`app/core/mcp_server.py`)
Orchestrates tool calls and routes them to appropriate services.

**Odoo Tool Routing:**
- `odoo_get_models` - List all models
- `odoo_search_read` - Search and read records
- `odoo_execute_method` - Execute arbitrary model methods

## Configuration

### Environment Variables

Add these to your `.env` file:

```env
# Odoo Configuration
ODOO_URL=https://your-odoo-instance.com
ODOO_DB=your_database_name
ODOO_USERNAME=your_username
ODOO_PASSWORD=your_password
ODOO_TIMEOUT=30
ODOO_VERIFY_SSL=1
```

### Configuration Options

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `ODOO_URL` | Odoo instance URL (with or without http/https) | - | Yes |
| `ODOO_DB` | Database name | - | Yes |
| `ODOO_USERNAME` | Login username | - | Yes |
| `ODOO_PASSWORD` | Login password | - | Yes |
| `ODOO_TIMEOUT` | Request timeout in seconds | 30 | No |
| `ODOO_VERIFY_SSL` | Verify SSL certificates (1/true/yes or 0/false/no) | 1 | No |

## Usage Examples

### 1. Getting Inventory

```python
from app.services.odoo_service import get_odoo_service

odoo_service = get_odoo_service()

# Get all inventory
inventory = await odoo_service.get_inventory()

# Get specific product inventory
inventory = await odoo_service.get_inventory(product_id="123")
```

### 2. Creating Sales Orders

```python
order_data = {
    "partner_id": 14,  # Customer ID
    "order_line": [
        (0, 0, {
            "product_id": 25,
            "product_uom_qty": 5,
            "price_unit": 100.0
        })
    ]
}

result = await odoo_service.create_sales_order(order_data)
print(f"Order ID: {result['order_id']}")
```

### 3. Direct Model Operations

```python
odoo_client = odoo_service.client

# Search for partners (customers)
partners = odoo_client.search_read(
    "res.partner",
    [("is_company", "=", True)],
    fields=["name", "email", "phone"],
    limit=10
)

# Get model fields
fields = odoo_client.get_model_fields("sale.order")
print(fields.keys())

# Execute custom method
result = odoo_client.execute_method(
    "sale.order",
    "action_confirm",  # Confirm sales order
    [order_id]
)
```

### 4. Using MCP Tools

```python
from app.core.mcp_server import MCPServer

mcp = MCPServer()
await mcp.initialize()

# Get all models
result = await mcp.call_tool("odoo_get_models", {})

# Search records
result = await mcp.call_tool("odoo_search_read", {
    "model": "product.product",
    "domain": [["sale_ok", "=", True]],
    "fields": ["name", "list_price", "qty_available"],
    "limit": 20
})

# Execute method
result = await mcp.call_tool("odoo_execute_method", {
    "model": "hr.employee",
    "method": "name_search",
    "kwargs": {
        "name": "John",
        "limit": 10
    }
})
```

## Common Odoo Models

### Sales
- `sale.order` - Sales orders
- `sale.order.line` - Sales order lines

### Inventory
- `stock.quant` - Stock quantities
- `product.product` - Products
- `product.template` - Product templates

### Customers
- `res.partner` - Partners (customers, suppliers)
- `res.users` - Users

### HR
- `hr.employee` - Employees
- `hr.leave` - Time off requests
- `hr.department` - Departments

### Accounting
- `account.move` - Journal entries (invoices, bills)
- `account.payment` - Payments

## Domain Filters

Odoo uses domain filters for searching. Format: `[[field, operator, value], ...]`

### Common Operators
- `=` - Equals
- `!=` - Not equals
- `>`, `>=`, `<`, `<=` - Comparison
- `like`, `ilike` - String matching (ilike is case-insensitive)
- `in`, `not in` - List membership
- `&`, `|`, `!` - Logical operators (AND, OR, NOT)

### Examples

```python
# Simple equality
domain = [["name", "=", "John Doe"]]

# Multiple conditions (AND)
domain = [
    ["is_company", "=", True],
    ["country_id.code", "=", "US"]
]

# OR condition
domain = [
    "|",
    ["email", "ilike", "gmail"],
    ["email", "ilike", "yahoo"]
]

# Complex nested
domain = [
    "&",
    ["active", "=", True],
    "|",
    ["type", "=", "product"],
    ["type", "=", "consu"]
]
```

## Error Handling

The integration includes comprehensive error handling:

```python
try:
    result = await odoo_service.get_inventory()
    if result["status"] == "error":
        print(f"Error: {result['message']}")
    else:
        print(f"Success: {len(result['data'])} items")
except ConnectionError as e:
    print(f"Connection failed: {e}")
except ValueError as e:
    print(f"Authentication failed: {e}")
except Exception as e:
    print(f"Unexpected error: {e}")
```

## Transport Features

### RedirectTransport Class
Handles advanced connection scenarios:

- **Timeout Control**: Prevents hanging requests
- **SSL Verification**: Optional for self-signed certificates
- **Redirect Handling**: Follows HTTP redirects (301, 302, 307, 308)
- **Proxy Support**: Uses `HTTP_PROXY` environment variable

## Testing

### Mock Mode
If Odoo credentials are not configured, the service operates in mock mode:

```python
odoo_service = get_odoo_service()
if not odoo_service.client:
    print("Running in mock mode")
```

### Connection Testing

```python
from app.services.odoo_service import get_odoo_service

odoo_service = get_odoo_service()

# Test sync
result = await odoo_service.sync_data()
print(f"Connected to Odoo with {result['synced_records']} models")
```

## Security Considerations

1. **Credentials**: Never commit `.env` file - already in `.gitignore`
2. **SSL Verification**: Keep `ODOO_VERIFY_SSL=1` in production
3. **Password Storage**: Use environment variables only
4. **Timeout**: Set appropriate timeout to prevent DDoS
5. **Rate Limiting**: Implement rate limiting for public endpoints

## Performance Tips

1. **Field Selection**: Only request fields you need
   ```python
   # Good - specific fields
   records = client.search_read("res.partner", [], fields=["name", "email"])
   
   # Bad - all fields
   records = client.search_read("res.partner", [])
   ```

2. **Pagination**: Use limit and offset for large datasets
   ```python
   records = client.search_read(
       "product.product",
       [],
       limit=100,
       offset=0
   )
   ```

3. **Batch Operations**: Use batch methods when possible
   ```python
   # Good - single call
   records = client.read_records("res.partner", [1, 2, 3, 4, 5])
   
   # Bad - multiple calls
   for id in [1, 2, 3, 4, 5]:
       record = client.read_records("res.partner", [id])
   ```

## Integration with MCP

The Odoo integration is fully integrated with the Model Context Protocol:

### Tool Definition (`mcp.json`)

```json
{
  "tools": [
    {
      "name": "odoo_get_models",
      "description": "Get list of all available Odoo models",
      "parameters": {
        "type": "object",
        "properties": {}
      }
    },
    {
      "name": "odoo_search_read",
      "description": "Search and read Odoo records",
      "parameters": {
        "type": "object",
        "properties": {
          "model": {"type": "string"},
          "domain": {"type": "array"},
          "fields": {"type": "array"},
          "limit": {"type": "integer"}
        },
        "required": ["model"]
      }
    }
  ]
}
```

## Migration from Existing Code

The implementation was migrated from `backend/mcp-odoo-main/` with the following changes:

1. **Import Structure**: Adapted to ZettaSynk's `app.*` structure
2. **Async Support**: Wrapped synchronous XML-RPC calls in async methods
3. **Configuration**: Changed from file-based to environment variable config
4. **Integration**: Connected with MCPServer and other services
5. **Error Handling**: Enhanced logging with structlog

## Troubleshooting

### Connection Refused
```
Error: Failed to connect to Odoo server: [Errno 61] Connection refused
```
**Solution**: Check if Odoo URL is correct and server is running

### Authentication Failed
```
Error: Authentication failed: Invalid username or password
```
**Solution**: Verify credentials in `.env` file

### SSL Certificate Error
```
Error: SSL: CERTIFICATE_VERIFY_FAILED
```
**Solution**: Set `ODOO_VERIFY_SSL=0` (only for development)

### Timeout Error
```
Error: socket.timeout: timed out
```
**Solution**: Increase `ODOO_TIMEOUT` or check network connection

## Dependencies

```txt
pypi-xmlrpc==2020.12.3  # XML-RPC transport
httpx==0.26.0           # Async HTTP client
```

## Next Steps

1. ✅ Odoo client implementation
2. ✅ Service wrapper with async methods
3. ✅ MCP tool integration
4. 🔄 Add more Odoo-specific tools (HR, accounting, etc.)
5. 🔄 Implement caching layer
6. 🔄 Add webhook support for real-time sync
7. 🔄 Create API endpoints for frontend

## Related Files

- `app/services/odoo_service.py` - Main implementation
- `app/core/mcp_server.py` - MCP integration
- `backend/mcp-odoo-main/` - Original implementation source
- `requirements.txt` - Dependencies
- `.env` - Configuration (not committed)

## Resources

- [Odoo XML-RPC API Documentation](https://www.odoo.com/documentation/17.0/developer/reference/external_api.html)
- [Odoo Models Reference](https://www.odoo.com/documentation/17.0/developer/reference/backend/orm.html)
- [Model Context Protocol Spec](https://modelcontextprotocol.io/)
