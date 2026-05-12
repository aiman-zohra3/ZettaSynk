import { NextResponse } from 'next/server';

// Pages to cache (client-facing routes)
const PAGES_TO_CACHE = new Set([
  '/dashboard',
  '/crm',
  '/sales',
  '/inventory',
  '/forecasting',
  '/finance',
  '/hr',
  '/analytics',
]);

// TTL in milliseconds (5 minutes)
const TTL = 5 * 60 * 1000;

// Simple in-memory cache surviving HMR in dev (attached to global)
const CACHE = global.__pageResponseCache ||= new Map();

/**
 * middleware: caches full GET responses for selected pages.
 * Uses header 'x-bypass-cache' when fetching origin to avoid recursion.
 */
export async function middleware(request) {
  try {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$|$/,'');

    // Only handle exact page paths (no api, no assets)
    if (request.method !== 'GET' || !PAGES_TO_CACHE.has(pathname)) {
      return NextResponse.next();
    }

    // Allow bypass when internal fetch sets this header
    if (request.headers.get('x-bypass-cache') === '1') {
      return NextResponse.next();
    }

    // Check cache
    const entry = CACHE.get(pathname);
    if (entry && Date.now() < entry.expiry) {
      return new Response(entry.body, {
        status: entry.status || 200,
        headers: entry.headers || { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    // Fetch the origin with a bypass header to avoid recursive caching
    const fetchUrl = url.toString();
    const res = await fetch(fetchUrl, { headers: { 'x-bypass-cache': '1' } });
    const body = await res.text();

    // Store minimal headers
    const headers = {};
    const ct = res.headers.get('content-type');
    if (ct) headers['content-type'] = ct;

    CACHE.set(pathname, { body, headers, expiry: Date.now() + TTL, status: res.status });

    return new Response(body, { status: res.status, headers });
  } catch (err) {
    // On any error, allow normal processing
    return NextResponse.next();
  }
}

export const config = {
  matcher: [
    '/dashboard',
    '/crm',
    '/sales',
    '/inventory',
    '/forecasting',
    '/finance',
    '/hr',
    '/analytics',
  ],
};
