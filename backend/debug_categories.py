import sys, os
sys.path.insert(0, os.path.abspath('.'))
os.environ['DEBUG'] = 'true'

from app.services.odoo_service import get_odoo_service

odoo = get_odoo_service()

orders = odoo.client.search_read(
    'sale.order',
    [('state', 'in', ['sale', 'done'])],
    fields=['order_line'],
    limit=500
)
print(f"Orders: {len(orders)}")

product_ids = set()
for order in orders:
    for line_id in order.get('order_line', []):
        line = odoo.client.search_read(
            'sale.order.line',
            [('id', '=', line_id)],
            fields=['product_id']
        )
        if line and line[0].get('product_id'):
            pid = line[0]['product_id'][0]
            product_ids.add(pid)

print(f"Products: {len(product_ids)}")

categories_data = {}
for pid in list(product_ids)[:10]:
    product = odoo.client.search_read(
        'product.product',
        [('id', '=', pid)],
        fields=['categ_id', 'name']
    )
    if product:
        p = product[0]
        print(f"Product {pid} ({p.get('name')}): categ_id = {p.get('categ_id')}")
        cat_tuple = p.get('categ_id')
        if cat_tuple and cat_tuple[0]:
            cat_id = cat_tuple[0]
            cat_name = cat_tuple[1]
            if cat_id not in categories_data:
                categories_data[cat_id] = {'name': cat_name, 'revenue': 0, 'count': 0}
            lines = odoo.client.search_read(
                'sale.order.line',
                [('product_id', '=', pid)],
                fields=['price_total']
            )
            total = sum(l.get('price_total', 0) for l in lines)
            categories_data[cat_id]['revenue'] += total
            categories_data[cat_id]['count'] += len(lines)

print(f"\nCategories found: {len(categories_data)}")
for cat_id, info in categories_data.items():
    print(f"  {info['name']}: ${info['revenue']:.2f} ({info['count']} lines)")
