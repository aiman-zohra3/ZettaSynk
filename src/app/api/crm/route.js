import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const endpoint = searchParams.get('endpoint') || 'stats';
    const search = searchParams.get('search') || '';
    const stage_id = searchParams.get('stage_id') || '';
    const offset = searchParams.get('offset') || '0';
    const limit = searchParams.get('limit') || '50';
    const limit_per_stage = searchParams.get('limit_per_stage') || '';

    let url = `${BACKEND_URL}/api/v1/crm/${endpoint}?offset=${offset}&limit=${limit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (stage_id) url += `&stage_id=${stage_id}`;
    if (limit_per_stage) url += `&limit_per_stage=${limit_per_stage}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`Backend returned ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching CRM data:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch CRM data', message: error.message },
      { status: 500 }
    );
  }
}
