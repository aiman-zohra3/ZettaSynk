import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Service-role client — NEVER expose this on the browser
function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error('Missing Supabase service-role env vars');
  return createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
}

// POST /api/admin/users  — invite a new user
export async function POST(req) {
  try {
    const { email, full_name, company, role } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });

    const supabase = getAdminClient();
    const { data, error } = await supabase.auth.admin.inviteUserByEmail(email, {
      data: { full_name: full_name || '', company: company || '' },
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/login`,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    // Set role on the profile (trigger creates it as 'viewer' first)
    if (role && role !== 'viewer') {
      await supabase.from('profiles').update({ role, full_name, company }).eq('id', data.user.id);
    }

    return NextResponse.json({ success: true, user: data.user });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE /api/admin/users?id=UUID  — delete a user
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'User id is required' }, { status: 400 });

    const supabase = getAdminClient();
    const { error } = await supabase.auth.admin.deleteUser(id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
