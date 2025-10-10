import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();
    
    // Mock authentication logic
    if (body.email === 'admin@zettasynk.com' && body.password === 'admin123') {
      return NextResponse.json({
        success: true,
        user: {
          id: 1,
          name: 'John Doe',
          email: body.email,
          role: 'admin'
        }
      });
    }
    
    return NextResponse.json(
      { success: false, message: 'Invalid credentials' },
      { status: 401 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Server error' },
      { status: 500 }
    );
  }
}
