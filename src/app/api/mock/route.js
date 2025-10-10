import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    message: 'Mock API endpoint',
    timestamp: new Date().toISOString()
  });
}
