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

export async function POST(request) {
  try {
    const body = await request.json();
    const { searchParams } = new URL(request.url);
    const endpoint = searchParams.get('endpoint') || 'leads';

    const url = `${BACKEND_URL}/api/v1/crm/${endpoint}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        { success: false, error: data.detail || 'Failed to create record' },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error creating CRM record:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create record', message: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    const { searchParams } = new URL(request.url);
    const leadId = searchParams.get('id');
    const action = searchParams.get('action') || '';

    if (!leadId) {
      return NextResponse.json(
        { success: false, error: 'Lead ID is required' },
        { status: 400 }
      );
    }

    let url;
    if (action === 'stage') {
      const stageId = body.stage_id;
      url = `${BACKEND_URL}/api/v1/crm/leads/${leadId}/stage?stage_id=${stageId}`;
    } else {
      url = `${BACKEND_URL}/api/v1/crm/leads/${leadId}`;
    }

    const response = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        { success: false, error: data.detail || 'Failed to update record' },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error updating CRM record:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update record', message: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const leadId = searchParams.get('id');

    if (!leadId) {
      return NextResponse.json(
        { success: false, error: 'Lead ID is required' },
        { status: 400 }
      );
    }

    const url = `${BACKEND_URL}/api/v1/crm/leads/${leadId}`;

    const response = await fetch(url, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    });

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        { success: false, error: data.detail || 'Failed to delete record' },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error deleting CRM record:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete record', message: error.message },
      { status: 500 }
    );
  }
}
