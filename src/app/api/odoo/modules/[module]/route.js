/**
 * API Route: Get Odoo Module Records
 * Proxies requests to FastAPI backend to fetch detailed module data
 */

export async function GET(request, { params }) {
  try {
    const { module } = params;
    const { searchParams } = new URL(request.url);
    const offset = searchParams.get('offset') || '0';
    const limit = searchParams.get('limit') || '20';
    
    const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
    const endpoint = `${BACKEND_URL}/api/v1/odoo/modules/${module}/records?offset=${offset}&limit=${limit}`;
    
    const response = await fetch(endpoint);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
      return Response.json(
        { 
          success: false, 
          error: 'Failed to fetch module records',
          message: errorData.detail || response.statusText 
        },
        { status: response.status }
      );
    }
    
    const data = await response.json();
    return Response.json(data);
    
  } catch (error) {
    console.error('Error in module API route:', error);
    return Response.json(
      { 
        success: false, 
        error: 'Failed to fetch module records',
        message: error.message 
      },
      { status: 500 }
    );
  }
}
