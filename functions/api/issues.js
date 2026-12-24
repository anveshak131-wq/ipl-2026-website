import { requireAdminMutation, verifyAdminTokenOrSession } from '../_adminAuth.js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-CSRF-Token',
};

const VALID_TYPES = new Set([
  'account_login',
  'team_player_data',
  'live_score',
  'match_info',
  'performance_bugs',
  'feature_request',
  'content_issues',
  'other',
]);

const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'critical']);
const VALID_STATUSES = new Set(['open', 'in_progress', 'resolved', 'closed']);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...corsHeaders },
  });
}

function mapIssueRow(row, includeEmail = false) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    ...(includeEmail ? { reporterEmail: row.reporter_email || '' } : {}),
    resolutionNotes: row.admin_note || '',
    adminNote: row.admin_note || '',
    attachments: [],
    votes: Number(row.votes || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const onRequest = async (context) => {
  const { request, env } = context;
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (!env?.DB) {
    return json({ success: false, error: 'Database unavailable' }, 500);
  }

  try {
    if (method === 'GET') {
      const adminCheck = await verifyAdminTokenOrSession(request, env).catch(() => ({ valid: false }));
      const includeEmail = Boolean(adminCheck?.valid);

      const { results } = await env.DB.prepare(
        `SELECT id, type, title, description, priority, status, reporter_email, admin_note, votes, created_at, updated_at
         FROM issues
         ORDER BY created_at DESC
         LIMIT 200`
      ).all();

      const data = (results || []).map((row) => mapIssueRow(row, includeEmail));
      return json({ success: true, data });
    }

    if (method === 'POST') {
      const body = await request.json();

      if (body?.action === 'vote') {
        const id = String(body?.id || '').trim();
        if (!id) return json({ success: false, error: 'Issue id is required' }, 400);

        await env.DB.prepare('UPDATE issues SET votes = votes + 1, updated_at = ? WHERE id = ?')
          .bind(new Date().toISOString(), id)
          .run();

        const updated = await env.DB.prepare(
          'SELECT id, type, title, description, priority, status, admin_note, votes, created_at, updated_at FROM issues WHERE id = ?'
        )
          .bind(id)
          .first();

        if (!updated) return json({ success: false, error: 'Issue not found' }, 404);
        return json({ success: true, data: mapIssueRow(updated, false) });
      }

      const title = String(body?.title || '').trim().slice(0, 180);
      const description = String(body?.description || '').trim().slice(0, 2000);
      const type = VALID_TYPES.has(body?.type) ? body.type : 'other';
      const priority = VALID_PRIORITIES.has(body?.priority) ? body.priority : 'medium';
      const reporterEmail = String(body?.email || body?.reporterEmail || '').trim().slice(0, 160);

      if (!title || !description) {
        return json({ success: false, error: 'Title and description are required' }, 400);
      }

      const id = `iss-${crypto.randomUUID()}`;
      const nowIso = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO issues (id, type, title, description, priority, status, reporter_email, admin_note, votes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'open', ?, '', 0, ?, ?)`
      )
        .bind(id, type, title, description, priority, reporterEmail, nowIso, nowIso)
        .run();

      const created = {
        id,
        type,
        title,
        description,
        priority,
        status: 'open',
        resolutionNotes: '',
        adminNote: '',
        attachments: [],
        votes: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      return json({ success: true, data: created }, 201);
    }

    if (method === 'PUT') {
      const auth = await requireAdminMutation(request, env);
      if (!auth.authorized) return auth.response;

      const body = await request.json();
      const id = String(body?.id || '').trim();
      if (!id) return json({ success: false, error: 'Issue id is required' }, 400);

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

      const updated = await env.DB.prepare('SELECT * FROM issues WHERE id = ?').bind(id).first();
      return json({ success: true, data: mapIssueRow(updated, true) });
    }

    if (method === 'DELETE') {
      const auth = await requireAdminMutation(request, env);
      if (!auth.authorized) return auth.response;

      const { searchParams } = new URL(request.url);
      const id = searchParams.get('id') || '';
      if (!id) return json({ success: false, error: 'Issue id is required' }, 400);

      await env.DB.prepare('DELETE FROM issues WHERE id = ?').bind(id).run();
      return json({ success: true });
    }

    return json({ success: false, error: 'Method not allowed' }, 405);
  } catch (err) {
    console.error('Issues API error:', err);
    return json({ success: false, error: err?.message || 'Internal server error' }, 500);
  }
};
