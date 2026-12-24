import { requireAdminMutation } from '../../_adminAuth.js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-CSRF-Token',
};

const VALID_STATUSES = new Set(['open', 'in_progress', 'resolved', 'closed']);
const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'critical']);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...corsHeaders },
  });
}

export const onRequest = async (context) => {
  const { request, env, params } = context;
  const method = request.method.toUpperCase();
  const id = String(params?.id || '').trim();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const auth = await requireAdminMutation(request, env);
  if (!auth.authorized) return auth.response;

  if (!env?.DB || !id) {
    return json({ success: false, error: 'Invalid request' }, 400);
  }

  if (method === 'PUT') {
    const body = await request.json();
    const existing = await env.DB.prepare('SELECT * FROM issues WHERE id = ?').bind(id).first();
    if (!existing) return json({ success: false, error: 'Issue not found' }, 404);

    const nextStatus = VALID_STATUSES.has(body?.status) ? body.status : existing.status;
    const nextPriority = VALID_PRIORITIES.has(body?.priority) ? body.priority : existing.priority;
    const nextNote =
      body?.resolutionNotes !== undefined
        ? String(body.resolutionNotes)
        : body?.adminNote !== undefined
        ? String(body.adminNote)
        : existing.admin_note;

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      'UPDATE issues SET status = ?, priority = ?, admin_note = ?, updated_at = ? WHERE id = ?'
    )
      .bind(nextStatus, nextPriority, nextNote, nowIso, id)
      .run();

    return json({ success: true });
  }

  if (method === 'DELETE') {
    await env.DB.prepare('DELETE FROM issues WHERE id = ?').bind(id).run();
    return json({ success: true });
  }

  return json({ success: false, error: 'Method not allowed' }, 405);
};
