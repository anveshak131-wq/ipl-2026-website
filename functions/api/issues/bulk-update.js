import { requireAdminMutation } from '../../_adminAuth.js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-CSRF-Token',
};

const VALID_STATUSES = new Set(['open', 'in_progress', 'resolved', 'closed']);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...corsHeaders },
  });
}

export const onRequest = async (context) => {
  const { request, env } = context;
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const auth = await requireAdminMutation(request, env);
  if (!auth.authorized) return auth.response;

  if (method !== 'PUT' || !env?.DB) {
    return json({ success: false, error: 'Method not allowed' }, 405);
  }

  const body = await request.json();
  const issueIds = Array.isArray(body?.issueIds) ? body.issueIds.map(String) : [];
  const status = VALID_STATUSES.has(body?.status) ? body.status : null;

  if (issueIds.length === 0 || !status) {
    return json({ success: false, error: 'issueIds and valid status are required' }, 400);
  }

  const nowIso = new Date().toISOString();
  await Promise.all(
    issueIds.map((id) =>
      env.DB.prepare('UPDATE issues SET status = ?, updated_at = ? WHERE id = ?')
        .bind(status, nowIso, id)
        .run()
    )
  );

  return json({ success: true, updatedCount: issueIds.length });
};
