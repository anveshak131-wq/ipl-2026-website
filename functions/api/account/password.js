import {
  generateSaltHex,
  hashPasswordPBKDF2,
  resolveAuthSession,
  upsertUser,
  verifyUserPassword,
} from '../../_userAuth.js';

const COMMON_PASSWORDS = new Set([
  'password',
  'password1',
  '123456',
  '123456789',
  '12345678',
  'qwerty',
  '111111',
  'abc123',
  'letmein',
  'iloveyou',
]);

export const onRequest = async (context) => {
  const { request, env } = context;
  const method = request.method;

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
    );
  }

  try {
    const session = await resolveAuthSession(request, env || {});
    if (!session) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
      );
    }

    const user = session.user;
    const body = await request.json().catch(() => ({}));
    const { currentPassword, newPassword } = body || {};

    if (!newPassword) {
      return new Response(
        JSON.stringify({ error: 'newPassword is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
      );
    }

    // Require & verify currentPassword only if user already has a password configured
    if (user.hashedPassword) {
      if (!currentPassword) {
        return new Response(
          JSON.stringify({ error: 'currentPassword is required' }),
          { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
        );
      }

      const pwCheck = await verifyUserPassword(String(currentPassword), user);
      if (!pwCheck.valid) {
        return new Response(
          JSON.stringify({ error: 'Current password is incorrect' }),
          { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
        );
      }
    }

    const normalizedNew = String(newPassword).trim();
    if (normalizedNew.length < 12) {
      return new Response(
        JSON.stringify({ error: 'New password must be at least 12 characters long' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
      );
    }

    if (COMMON_PASSWORDS.has(normalizedNew.toLowerCase())) {
      return new Response(
        JSON.stringify({ error: 'New password is too common. Please choose a stronger password.' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
      );
    }

    const newSalt = generateSaltHex(16);
    const newHashedPassword = await hashPasswordPBKDF2(normalizedNew, newSalt);

    await upsertUser(env || {}, {
      ...user,
      salt: newSalt,
      hashedPassword: newHashedPassword,
      passwordAlgo: 'pbkdf2-sha256',
    });

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
    );
  } catch (error) {
    console.error('Password change error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
    );
  }
};
