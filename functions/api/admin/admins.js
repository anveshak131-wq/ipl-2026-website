import { requireAdminMutation } from '../../_adminAuth.js';
import { ADMIN_ROLES, normalizeRole } from '../../_adminPermissions.js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-CSRF-Token',
};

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

  const auth = await requireAdminMutation(request, env, ['owner', 'super_admin']);
  if (!auth.authorized) {
    return auth.response;
  }

  if (!env?.DB) {
    return json({ error: 'D1 database unavailable' }, 500);
  }

  try {
    if (method === 'GET') {
      const { results } = await env.DB.prepare(
        `SELECT
           u.id,
           u.email,
           u.name,
           u.picture,
           u.role,
           u.permissions,
           u.is_active,
           u.invited_by,
           u.last_login_at,
           u.created_at,
           u.updated_at,
           (
             SELECT COUNT(*)
             FROM admin_sessions s
             WHERE s.admin_user_id = u.id
               AND s.revoked_at IS NULL
               AND datetime(s.expires_at) > datetime('now')
           ) AS active_sessions
         FROM admin_users u
         ORDER BY CASE WHEN u.role = 'owner' THEN 0 ELSE 1 END, u.created_at ASC`
      ).all();

      const admins = (results || []).map((row) => {
        let permissions = [];
        try {
          permissions = JSON.parse(row.permissions || '[]');
        } catch {
          permissions = [];
        }
        return {
          id: row.id,
          email: row.email,
          name: row.name || '',
          picture: row.picture || '',
          role: row.role,
          permissions,
          isActive: row.is_active === 1,
          invitedBy: row.invited_by || '',
          lastLoginAt: row.last_login_at || null,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          activeSessions: Number(row.active_sessions || 0),
        };
      });

      return json({ admins });
    }

    if (method === 'POST') {
      const body = await request.json();
      const email = String(body?.email || '').trim().toLowerCase();
      const name = String(body?.name || '').trim();
      const rawRole = String(body?.role || 'match_ops').trim().toLowerCase();
      const role = ADMIN_ROLES.has(rawRole) && rawRole !== 'owner' ? normalizeRole(rawRole) : 'match_ops';
      const permissions = Array.isArray(body?.permissions) ? body.permissions : [];

      if (!email || !email.includes('@')) {
        return json({ error: 'Valid Gmail address is required' }, 400);
      }

      const existing = await env.DB.prepare('SELECT id FROM admin_users WHERE email = ?').bind(email).first();
      if (existing) {
        return json({ error: 'An admin with this email already exists' }, 409);
      }

      const id = `adm-${crypto.randomUUID()}`;
      const nowIso = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO admin_users (id, email, name, picture, role, permissions, is_active, invited_by, created_at, updated_at)
         VALUES (?, ?, ?, '', ?, ?, 1, ?, ?, ?)`
      )
        .bind(id, email, name, role, JSON.stringify(permissions), auth.user.email, nowIso, nowIso)
        .run();

      return json({ success: true, id, email, role }, 201);
    }

    if (method === 'PUT') {
      const body = await request.json();
      const id = String(body?.id || '').trim();
      const action = String(body?.action || '').trim();
      if (!id) return json({ error: 'Admin id is required' }, 400);

      const target = await env.DB.prepare('SELECT id, email, role FROM admin_users WHERE id = ?').bind(id).first();
      if (!target) return json({ error: 'Admin user not found' }, 404);

      const nowIso = new Date().toISOString();

      if (action === 'revoke_sessions') {
        await env.DB.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE admin_user_id = ? AND revoked_at IS NULL')
          .bind(nowIso, id)
          .run();
        return json({ success: true, message: 'All active sessions revoked immediately' });
      }

      if (target.role === 'owner' && (body?.isActive === false || (body?.role && body.role !== 'owner'))) {
        return json({ error: 'Cannot downgrade or suspend the owner account' }, 400);
      }

      const nextRole =
        target.role === 'owner'
          ? 'owner'
          : body?.role
          ? normalizeRole(body.role)
          : target.role;
      const nextActive = body?.isActive === undefined ? 1 : body.isActive ? 1 : 0;
      const nextPermissions = Array.isArray(body?.permissions) ? JSON.stringify(body.permissions) : undefined;

      if (nextPermissions !== undefined) {
        await env.DB.prepare(
          'UPDATE admin_users SET role = ?, is_active = ?, permissions = ?, updated_at = ? WHERE id = ?'
        )
          .bind(nextRole, nextActive, nextPermissions, nowIso, id)
          .run();
      } else {
        await env.DB.prepare('UPDATE admin_users SET role = ?, is_active = ?, updated_at = ? WHERE id = ?')
          .bind(nextRole, nextActive, nowIso, id)
          .run();
      }

      if (nextActive === 0) {
        await env.DB.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE admin_user_id = ? AND revoked_at IS NULL')
          .bind(nowIso, id)
          .run();
      }

      return json({ success: true });
    }

    if (method === 'DELETE') {
      const { searchParams } = new URL(request.url);
      const id = searchParams.get('id') || '';
      if (!id) return json({ error: 'Admin id is required' }, 400);

      const target = await env.DB.prepare('SELECT id, role FROM admin_users WHERE id = ?').bind(id).first();
      if (!target) return json({ error: 'Admin user not found' }, 404);
      if (target.role === 'owner') return json({ error: 'Cannot delete the owner account' }, 400);

      await env.DB.prepare('DELETE FROM admin_sessions WHERE admin_user_id = ?').bind(id).run();
      await env.DB.prepare('DELETE FROM admin_users WHERE id = ?').bind(id).run();
      return json({ success: true });
    }

    return json({ error: 'Method not allowed' }, 405);
  } catch (error) {
    console.error('Admin RBAC API error:', error);
    return json({ error: error?.message || 'Internal server error' }, 500);
  }
};
