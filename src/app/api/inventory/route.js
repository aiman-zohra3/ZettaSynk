import { NextResponse } from 'next/server';

const mockProducts = [
  { id: 1, name: 'Enterprise Software License', sku: 'ESL-001', currentStock: 45, reorderLevel: 20, price: 2500, category: 'Software' },
  { id: 2, name: 'Professional Services Package', sku: 'PSP-002', currentStock: 12, reorderLevel: 10, price: 5000, category: 'Services' },
  { id: 3, name: 'Cloud Infrastructure Setup', sku: 'CIS-003', currentStock: 8, reorderLevel: 15, price: 8000, category: 'Infrastructure' },
  { id: 4, name: 'Data Analytics Platform', sku: 'DAP-004', currentStock: 23, reorderLevel: 25, price: 3200, category: 'Analytics' },
  { id: 5, name: 'Security Audit Service', sku: 'SAS-005', currentStock: 5, reorderLevel: 10, price: 4500, category: 'Security' }
];

export async function GET() {
  return NextResponse.json(mockProducts);
}

export async function POST(request) {
  try {
    const body = await request.json();
    const newProduct = {
      ...body,
      id: Date.now()
    };
    
    return NextResponse.json(newProduct, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    );
  }
}
