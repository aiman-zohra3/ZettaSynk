/**
 * Activity logger — writes rows to public.activity_logs in Supabase.
 * Safe to call from any client component; silently swallows errors so it
 * never breaks the feature that triggered the log.
 */
import { supabase } from '@/lib/supabase';

/**
 * @param {object} opts
 * @param {'INFO'|'WARNING'|'ERROR'|'DEBUG'} [opts.level='INFO']
 * @param {'auth'|'crm'|'sales'|'inventory'|'finance'|'hr'|'admin'|'system'|'ai'|'workflow'} opts.category
 * @param {string} opts.action   - e.g. 'login', 'logout', 'create', 'update', 'delete', 'view', 'export'
 * @param {string} opts.description - human-readable message
 * @param {string} [opts.resource]  - table/entity name e.g. 'customer', 'invoice'
 * @param {string} [opts.resourceId]
 * @param {object} [opts.metadata]  - extra JSON payload
 */
export async function logActivity({
  level = 'INFO',
  category,
  action,
  description,
  resource = null,
  resourceId = null,
  metadata = null,
}) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let userName = null;
    let userEmail = null;

    if (user) {
      userEmail = user.email;
      // Try to grab cached profile full_name from profiles
      const { data: prof } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .single();
      userName = prof?.full_name || user.email;
    }

    await supabase.from('activity_logs').insert({
      user_id: user?.id ?? null,
      user_name: userName,
      user_email: userEmail,
      level,
      category,
      action,
      description,
      resource,
      resource_id: resourceId,
      metadata: metadata ? metadata : null,
    });
  } catch {
    // Never let logging break the calling feature
  }
}
