# Quick Start: Odoo Integration

This guide will help you get started with the Odoo integration in 5 minutes.

## Step 1: Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cd backend
cp .env.example .env
```

Edit `.env` and add your Odoo credentials:

```env
ODOO_URL=https://your-company.odoo.com
ODOO_DB=your_database_name
ODOO_USERNAME=your.email@company.com
ODOO_PASSWORD=your_password
ODOO_TIMEOUT=30
ODOO_VERIFY_SSL=1
```

## Step 2: Install Dependencies

```bash
pip install -r requirements.txt
```

## Step 3: Test Connection

Create a simple test script `test_odoo.py`:

```python
import asyncio
from app.services.odoo_service import get_odoo_service

async def test_odoo():
    # Get service instance
    odoo_service = get_odoo_service()
    
    # Check if configured
    if not odoo_service.client:
        print("❌ Odoo not configured")
        return
    
    print("✅ Odoo client initialized")
    
    # Test sync (lists all models)
    result = await odoo_service.sync_data()
    print(f"✅ Connected! Found {result['synced_records']} models")
    
    # List some models
    models = odoo_service.client.get_models()
    print(f"\nFirst 10 models:")
    for model in models['model_names'][:10]:
        print(f"  - {model}")

# Run test
asyncio.run(test_odoo())
```

Run it:

```bash
python test_odoo.py
```

Expected output:
```
✅ Odoo client initialized
✅ Connected! Found 125 models

First 10 models:
  - account.account
  - account.move
  - crm.lead
  - hr.employee
  - product.product
  - res.partner
  - sale.order
  - stock.picking
  - stock.quant
  - purchase.order
```

## Step 4: Common Operations

### Get Partners (Customers)

```python
from app.services.odoo_service import get_odoo_service

async def get_customers():
    odoo = get_odoo_service().client
    
    # Search for companies
    partners = odoo.search_read(
        "res.partner",
        [["is_company", "=", True]],
        fields=["name", "email", "phone", "city"],
        limit=10
    )
    
    for partner in partners:
        print(f"{partner['name']} - {partner.get('email', 'N/A')}")
```

### Get Products

```python
async def get_products():
    odoo = get_odoo_service().client
    
    # Get products that can be sold
    products = odoo.search_read(
        "product.product",
        [["sale_ok", "=", True]],
        fields=["name", "list_price", "qty_available"],
        limit=10
    )
    
    for product in products:
        print(f"{product['name']}: ${product['list_price']} ({product['qty_available']} in stock)")
```

### Get Inventory

```python
async def check_inventory():
    odoo_service = get_odoo_service()
    
    # Get all inventory
    result = await odoo_service.get_inventory()
    
    if result['status'] == 'success':
        print(f"Found {len(result['data'])} inventory items")
        for item in result['data'][:5]:
            print(f"  Product {item['product_id']}: {item['quantity']} units")
```

### Create Sales Order

```python
async def create_order():
    odoo_service = get_odoo_service()
    
    # First, find a customer
    odoo = odoo_service.client
    partners = odoo.search_read(
        "res.partner",
        [["is_company", "=", True]],
        fields=["id"],
        limit=1
    )
    
    if not partners:
        print("No customers found")
        return
    
    customer_id = partners[0]['id']
    
    # Create order
    order_data = {
        "partner_id": customer_id,
        "order_line": [
            (0, 0, {
                "product_id": 25,  # Replace with actual product ID
                "product_uom_qty": 2,
                "price_unit": 100.0
            })
        ]
    }
    
    result = await odoo_service.create_sales_order(order_data)
    
    if result['status'] == 'success':
        print(f"✅ Order created! ID: {result['order_id']}")
    else:
        print(f"❌ Error: {result['message']}")
```

## Step 5: Use Via MCP Server

```python
from app.core.mcp_server import MCPServer

async def use_mcp():
    # Initialize MCP server
    mcp = MCPServer()
    await mcp.initialize()
    
    # Get all models via MCP
    result = await mcp.call_tool("odoo_get_models", {})
    print(f"MCP returned {len(result['result']['model_names'])} models")
    
    # Search via MCP
    result = await mcp.call_tool("odoo_search_read", {
        "model": "res.partner",
        "domain": [["is_company", "=", True]],
        "fields": ["name", "email"],
        "limit": 5
    })
    
    print(f"Found {len(result['result'])} partners:")
    for partner in result['result']:
        print(f"  - {partner['name']}")
```

## Step 6: Common Issues & Solutions

### Issue: Connection Refused
```
ConnectionError: Failed to connect to Odoo server: [Errno 61] Connection refused
```

**Solution**: Check if:
- Odoo URL is correct
- Your Odoo instance is running
- You can access the URL in your browser

### Issue: Authentication Failed
```
ValueError: Authentication failed: Invalid username or password
```

**Solution**:
- Verify credentials in `.env`
- Check database name is correct
- Try logging in via Odoo web interface with same credentials

### Issue: SSL Certificate Error
```
SSL: CERTIFICATE_VERIFY_FAILED
```

**Solution** (development only):
```env
ODOO_VERIFY_SSL=0
```

For production, install proper SSL certificates.

### Issue: Timeout
```
socket.timeout: timed out
```

**Solution**: Increase timeout:
```env
ODOO_TIMEOUT=60
```

## Step 7: Explore Models

List all available models:

```python
async def explore_models():
    odoo = get_odoo_service().client
    
    models = odoo.get_models()
    
    # Group by category
    categories = {
        "Sales": [],
        "Inventory": [],
        "HR": [],
        "Accounting": [],
        "Other": []
    }
    
    for model in models['model_names']:
        if 'sale' in model:
            categories["Sales"].append(model)
        elif any(x in model for x in ['stock', 'product', 'inventory']):
            categories["Inventory"].append(model)
        elif 'hr' in model or 'employee' in model:
            categories["HR"].append(model)
        elif 'account' in model:
            categories["Accounting"].append(model)
        else:
            categories["Other"].append(model)
    
    for category, models_list in categories.items():
        if models_list:
            print(f"\n{category} Models ({len(models_list)}):")
            for model in models_list[:5]:
                print(f"  - {model}")
```

## Step 8: Get Model Fields

Before working with a model, explore its fields:

```python
async def explore_model_fields(model_name):
    odoo = get_odoo_service().client
    
    # Get model info
    info = odoo.get_model_info(model_name)
    print(f"Model: {info.get('name', model_name)}")
    
    # Get fields
    fields = odoo.get_model_fields(model_name)
    
    print(f"\nFields ({len(fields)}):")
    for field_name, field_info in list(fields.items())[:20]:
        field_type = field_info.get('type', 'unknown')
        field_label = field_info.get('string', field_name)
        required = '(required)' if field_info.get('required') else ''
        print(f"  - {field_name}: {field_label} [{field_type}] {required}")

# Example usage
await explore_model_fields('res.partner')
```

## Step 9: Domain Filter Examples

### Simple Equality
```python
domain = [["name", "=", "John Doe"]]
```

### Multiple Conditions (AND)
```python
domain = [
    ["is_company", "=", True],
    ["country_id.code", "=", "US"]
]
```

### OR Conditions
```python
domain = [
    "|",
    ["email", "ilike", "gmail"],
    ["email", "ilike", "yahoo"]
]
```

### Complex Nested
```python
domain = [
    "&",
    ["active", "=", True],
    "|",
    ["type", "=", "product"],
    ["type", "=", "consu"]
]
```

### Date Ranges
```python
from datetime import datetime, timedelta

today = datetime.now().date()
week_ago = today - timedelta(days=7)

domain = [
    ["create_date", ">=", week_ago.strftime("%Y-%m-%d")],
    ["create_date", "<=", today.strftime("%Y-%m-%d")]
]
```

## Step 10: Complete Example

Here's a complete script that demonstrates multiple operations:

```python
import asyncio
from app.services.odoo_service import get_odoo_service

async def main():
    print("=" * 50)
    print("Odoo Integration Demo")
    print("=" * 50)
    
    odoo_service = get_odoo_service()
    odoo = odoo_service.client
    
    if not odoo:
        print("❌ Odoo not configured")
        return
    
    # 1. Test connection
    print("\n1. Testing connection...")
    result = await odoo_service.sync_data()
    print(f"   ✅ Connected! Found {result['synced_records']} models")
    
    # 2. Get partners
    print("\n2. Fetching partners...")
    partners = odoo.search_read(
        "res.partner",
        [["is_company", "=", True]],
        fields=["name", "email"],
        limit=5
    )
    print(f"   Found {len(partners)} partners:")
    for partner in partners:
        print(f"   - {partner['name']}")
    
    # 3. Get products
    print("\n3. Fetching products...")
    products = odoo.search_read(
        "product.product",
        [["sale_ok", "=", True]],
        fields=["name", "list_price"],
        limit=5
    )
    print(f"   Found {len(products)} products:")
    for product in products:
        print(f"   - {product['name']}: ${product['list_price']}")
    
    # 4. Get inventory
    print("\n4. Checking inventory...")
    inventory = await odoo_service.get_inventory()
    if inventory['status'] == 'success':
        print(f"   Found {len(inventory['data'])} inventory items")
    
    print("\n" + "=" * 50)
    print("Demo completed successfully!")
    print("=" * 50)

if __name__ == "__main__":
    asyncio.run(main())
```

Save as `odoo_demo.py` and run:

```bash
python odoo_demo.py
```

## Next Steps

1. **Explore your Odoo data**: Use the examples above to explore your specific models
2. **Integrate with frontend**: Create API endpoints in FastAPI
3. **Add caching**: Implement Redis caching for frequently accessed data
4. **Set up webhooks**: Get real-time updates from Odoo
5. **Read full documentation**: Check [ODOO_MCP_INTEGRATION.md](./ODOO_MCP_INTEGRATION.md)

## Useful Resources

- [Odoo API Documentation](https://www.odoo.com/documentation/17.0/developer/reference/external_api.html)
- [Common Models Reference](./ODOO_MCP_INTEGRATION.md#common-odoo-models)
- [Domain Filters Guide](./ODOO_MCP_INTEGRATION.md#domain-filters)
- [Troubleshooting](./ODOO_MCP_INTEGRATION.md#troubleshooting)

## Support

If you encounter issues:
1. Check the troubleshooting section above
2. Verify your `.env` configuration
3. Test connection with simple operations first
4. Review logs for detailed error messages

Happy coding! 🚀
