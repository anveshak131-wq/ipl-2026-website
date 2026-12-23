/**
 * Cloudflare Pages Function for /api/admin/send-bulk-email
 * Handles bulk email sending to multiple users
 */

/**
 * Send email via Resend, Elastic Email, SendGrid, or Mailgun
 */
async function sendEmailViaProvider(emailData, env) {
  // Log all available API keys (for debugging - don't log actual keys)
  const resendKey = env.RESEND_API_KEY;
  const sendgridKey = env.SENDGRID_API_KEY;
  const elasticKey = env.ELASTIC_EMAIL_API_KEY;
  const mailgunKey = env.MAILGUN_API_KEY;
  const mailgunDomain = env.MAILGUN_DOMAIN;
  
  const hasResend = !!(resendKey && typeof resendKey === 'string' && resendKey.trim().length > 0);
  const hasSendGrid = !!(sendgridKey && typeof sendgridKey === 'string' && sendgridKey.trim().length > 0);
  const hasElastic = !!(elasticKey && typeof elasticKey === 'string' && elasticKey.trim().length > 0);
  const hasMailgun = !!(mailgunKey && typeof mailgunKey === 'string' && mailgunKey.trim().length > 0 && mailgunDomain);
  
  console.log('[Email Service] Available providers:', {
    Resend: hasResend ? `Yes (${resendKey.substring(0, 5)}...)` : 'No',
    SendGrid: hasSendGrid ? 'Yes (configured)' : 'No',
    ElasticEmail: hasElastic ? 'Yes' : 'No',
    Mailgun: hasMailgun ? 'Yes' : 'No',
  });

  // Try Resend first (recommended for Cloudflare) - MUST be checked first
  if (hasResend) {
    const resendKeyTrimmed = resendKey.trim();
    console.log('[Email Service] Using Resend API (key starts with:', resendKeyTrimmed.substring(0, 5), '...length:', resendKeyTrimmed.length, ')');
    const result = await sendViaResend(emailData, resendKeyTrimmed);
    if (!result.success) {
      console.error('[Email Service] Resend failed:', result.error);
      
      // Check if it's a domain verification error - if so, fall back to Elastic Email
      const isDomainError = result.error && (
        result.error.includes('only send testing emails') ||
        result.error.includes('verify a domain') ||
        result.error.includes('domain verification')
      );
      
      if (isDomainError && hasElastic) {
        console.log('[Email Service] Resend requires domain verification. Falling back to Elastic Email (no domain required)...');
        // Fall through to Elastic Email
      } else {
        // Other errors - return immediately
        return result;
      }
    } else {
      return result;
    }
  }

  // WARNING: If Resend is not configured, warn user
  if (!hasResend && hasSendGrid) {
    console.warn('[Email Service] WARNING: RESEND_API_KEY not found but SENDGRID_API_KEY is set. Using SendGrid as fallback. For Resend, set RESEND_API_KEY environment variable.');
  }

  // Try Elastic Email
  if (hasElastic) {
    console.log('[Email Service] Using Elastic Email API');
    return await sendViaElasticEmail(emailData, env.ELASTIC_EMAIL_API_KEY);
  }

  // Try SendGrid (only if Resend is not configured)
  if (hasSendGrid && !hasResend) {
    console.log('[Email Service] Using SendGrid API (Resend not configured)');
    return await sendViaSendGrid(emailData, sendgridKey.trim());
  } else if (hasSendGrid && hasResend) {
    console.warn('[Email Service] Both RESEND_API_KEY and SENDGRID_API_KEY are configured. Using Resend only. Remove SENDGRID_API_KEY if you only want to use Resend.');
  }

  // Try Mailgun
  if (hasMailgun) {
    console.log('[Email Service] Using Mailgun API');
    return await sendViaMailgun(emailData, env.MAILGUN_API_KEY, env.MAILGUN_DOMAIN);
  }

  // No email service configured - return error so admin knows to configure one
  console.error('[Email Service] No email service API key configured. Please configure RESEND_API_KEY, ELASTIC_EMAIL_API_KEY, SENDGRID_API_KEY, or MAILGUN_API_KEY in Cloudflare Pages environment variables.');
  return { 
    success: false, 
    error: 'Email service not configured. Please configure RESEND_API_KEY in Cloudflare Pages environment variables. See docs/EMAIL_NOTIFICATIONS_SETUP.md for instructions.',
    messageId: null
  };
}

/**
 * Send via Resend (recommended for Cloudflare)
 */
async function sendViaResend(emailData, apiKey) {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: emailData.from,
        to: emailData.to,
        subject: emailData.subject,
        html: emailData.html,
      }),
    });

    if (!response.ok) {
      let errorMessage = 'Resend API error';
      let errorDetails = null;
      try {
        const error = await response.json();
        errorDetails = error;
        errorMessage = error.message || error.error || JSON.stringify(error);
        
        // Check for specific Resend errors and provide helpful messages
        if (error.message && error.message.includes('only send testing emails to your own email address')) {
          errorMessage = `Resend Account Limitation: You can only send test emails to your account's verified email address. To send to other recipients, you need to verify a domain in Resend. See docs/RESEND_SETUP.md for instructions. Original error: ${error.message}`;
        } else if (error.message && error.message.includes('verify a domain')) {
          errorMessage = `Resend Domain Verification Required: ${error.message}. See docs/RESEND_SETUP.md for domain verification instructions.`;
        }
      } catch (e) {
        try {
          const text = await response.text();
          errorMessage = text || `HTTP ${response.status}`;
        } catch (e2) {
          errorMessage = `HTTP ${response.status}`;
        }
      }
      console.error('[Resend] Failed to send email:', {
        to: emailData.to,
        status: response.status,
        error: errorMessage,
        details: errorDetails,
      });
      return { success: false, error: errorMessage };
    }

    const data = await response.json();
    console.log('[Resend] Email sent successfully:', {
      to: emailData.to,
      messageId: data.id,
    });
    return { success: true, messageId: data.id };
  } catch (error) {
    console.error('Resend error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send via Elastic Email
 */
async function sendViaElasticEmail(emailData, apiKey) {
  try {
    const response = await fetch('https://api.elasticemail.com/v2/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        apikey: apiKey,
        from: emailData.from,
        to: emailData.to,
        subject: emailData.subject,
        bodyHtml: emailData.html,
      }).toString(),
    });

    if (!response.ok) {
      let errorText = await response.text();
      let errorMessage = errorText || 'Elastic Email API error';
      
      // Check for test account limitation
      if (errorText && errorText.includes('For testing purposes you can only send emails to')) {
        errorMessage = `Elastic Email Test Account Limitation: ${errorText}. To send to all recipients, you need to upgrade your Elastic Email plan. See docs/ELASTIC_EMAIL_SETUP.md for details.`;
      }
      
      return { success: false, error: errorMessage };
    }

    const data = await response.json();
    
    if (data.success) {
      return { success: true, messageId: data.transactionid || data.transaction_id || 'elastic-' + Date.now() };
    } else {
      let errorMessage = data.error || 'Elastic Email error';
      
      // Check for test account limitation in error response
      if (errorMessage.includes('For testing purposes you can only send emails to')) {
        errorMessage = `Elastic Email Test Account Limitation: ${errorMessage}. To send to all recipients, you need to upgrade your Elastic Email plan. See docs/ELASTIC_EMAIL_SETUP.md for details.`;
      }
      
      return { success: false, error: errorMessage };
    }
  } catch (error) {
    console.error('Elastic Email error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send via SendGrid
 */
async function sendViaSendGrid(emailData, apiKey) {
  try {
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: emailData.to }] }],
        from: { email: emailData.from },
        subject: emailData.subject,
        content: [{ type: 'text/html', value: emailData.html }],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      return { success: false, error: error || 'SendGrid API error' };
    }

    const messageId = response.headers.get('X-Message-Id') || 'sendgrid-' + Date.now();
    return { success: true, messageId };
  } catch (error) {
    console.error('SendGrid error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send via Mailgun
 */
async function sendViaMailgun(emailData, apiKey, domain) {
  try {
    const formData = new FormData();
    formData.append('from', emailData.from);
    formData.append('to', emailData.to);
    formData.append('subject', emailData.subject);
    formData.append('html', emailData.html);

    const response = await fetch(`https://api.mailgun.net/v3/${domain}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + btoa('api:' + apiKey),
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      return { success: false, error: error.message || 'Mailgun API error' };
    }

    const data = await response.json();
    return { success: true, messageId: data.id };
  } catch (error) {
    console.error('Mailgun error:', error);
    return { success: false, error: error.message };
  }
}

export const onRequest = async (context) => {
  const { request, env } = context;
  const method = request.method;

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }

  try {
    // Verify authentication
    const authHeader = request.headers.get('Authorization') || '';
    const token = authHeader.replace('Bearer ', '').trim();

    if (!token) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    if (!env || !env.SPORTS_KV) {
      return new Response(
        JSON.stringify({ error: 'KV not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    // Verify token
    const tokenValue = await env.SPORTS_KV.get(`token:${token}`);
    if (!tokenValue) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    let emailFromToken = tokenValue;
    let roleFromToken = 'user';

    if (tokenValue.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(tokenValue);
        if (parsed && typeof parsed.email === 'string') {
          emailFromToken = parsed.email;
        }
        if (parsed && typeof parsed.role === 'string') {
          roleFromToken = parsed.role;
        }
      } catch (e) {
        // fall back to raw tokenValue
      }
    }

    const adminUserData = await env.SPORTS_KV.get(`user:${emailFromToken}`);
    if (!adminUserData) {
      return new Response(
        JSON.stringify({ error: 'User not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    const adminUser = JSON.parse(adminUserData);
    const effectiveRole = adminUser.role || roleFromToken;

    if (effectiveRole !== 'admin' && effectiveRole !== 'super_admin') {
      return new Response(
        JSON.stringify({ error: 'Access denied' }),
        { status: 403, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    // Parse request body
    const body = await request.json();
    const { templateId, subject, body: emailBody, recipientIds, emailType, matchId, newsId, newsData } = body;

    if (!subject || !emailBody || !recipientIds || recipientIds.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    // Get user emails from recipient IDs
    let usersIndexRaw = await env.SPORTS_KV.get('users-index');
    let emails = [];
    if (usersIndexRaw) {
      try {
        emails = JSON.parse(usersIndexRaw) || [];
      } catch (e) {
        emails = [];
      }
    }

    const users = [];
    for (const email of emails) {
      try {
        const userData = await env.SPORTS_KV.get(`user:${email}`);
        if (!userData) continue;
        const user = JSON.parse(userData);
        users.push(user);
      } catch (e) {
        // skip invalid user
      }
    }

    // Filter users by recipient IDs and email notifications enabled
    const recipients = users.filter((user) => {
      const userId = user.id || user.email;
      const userEmail = user.email;
      return (
        (recipientIds.includes(userId) || recipientIds.includes(userEmail)) &&
        user.emailNotificationsEnabled !== false &&
        !user.unsubscribedAt
      );
    });

    if (recipients.length === 0) {
      // Check if users exist but don't have notifications enabled
      const allMatchingUsers = users.filter((user) => {
        const userId = user.id || user.email;
        const userEmail = user.email;
        return recipientIds.includes(userId) || recipientIds.includes(userEmail);
      });

      if (allMatchingUsers.length === 0) {
        return new Response(
          JSON.stringify({ error: 'No users found matching the selected recipients. Please ensure users exist and try again.' }),
          { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      } else {
        const disabledCount = allMatchingUsers.filter((u) => u.emailNotificationsEnabled === false).length;
        const unsubscribedCount = allMatchingUsers.filter((u) => u.unsubscribedAt).length;

        let errorMsg = `No valid recipients found. ${allMatchingUsers.length} user(s) matched but: `;
        const issues = [];
        if (disabledCount > 0) issues.push(`${disabledCount} have email notifications disabled`);
        if (unsubscribedCount > 0) issues.push(`${unsubscribedCount} have unsubscribed`);
        errorMsg += issues.join(' and ') + '.';

        return new Response(
          JSON.stringify({ error: errorMsg }),
          { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      }
    }

    // Get origin for logo URL
    const url = new URL(request.url);
    const origin = url.origin;
    const logoUrl = `${origin}/favicon.svg`;

    // Process and send emails
    const sentEmails = [];

    for (const recipient of recipients) {
      try {
        let processedBody = emailBody;
        let processedSubject = subject;

        // Replace common variables
        processedBody = processedBody.replace(/\{\{userName\}\}/g, recipient.name || 'User');
        processedBody = processedBody.replace(/\{\{userEmail\}\}/g, recipient.email);
        processedBody = processedBody.replace(/\{\{logoUrl\}\}/g, logoUrl);
        processedSubject = processedSubject.replace(/\{\{userName\}\}/g, recipient.name || 'User');
        processedSubject = processedSubject.replace(/\{\{userEmail\}\}/g, recipient.email);

        // If match email, add match-specific variables
        if (emailType === 'match' && matchId) {
          processedBody = processedBody.replace(/\{\{matchDate\}\}/g, new Date().toLocaleString());
          processedBody = processedBody.replace(/\{\{matchTime\}\}/g, new Date().toLocaleTimeString());
        }

        // If news email, add news-specific variables
        if (emailType === 'news' && newsId && newsData) {
          const newsItem = Array.isArray(newsData) ? newsData.find((n) => n.id === newsId) : null;
          const newsTitle = newsItem?.title || 'Latest Cricket News';
          const newsSummary = newsItem?.summary || newsItem?.description || 'Stay updated with the latest cricket news and updates!';
          processedBody = processedBody.replace(/\{\{newsTitle\}\}/g, newsTitle);
          processedBody = processedBody.replace(/\{\{newsSummary\}\}/g, newsSummary);
        }

        // Ensure logo is ALWAYS included in ALL emails
        if (processedBody.includes('<!DOCTYPE') || processedBody.includes('<html>')) {
          if (!processedBody.includes('<img') || (!processedBody.includes(logoUrl) && !processedBody.includes('{{logoUrl}}'))) {
            const logoHtml = `<div style="text-align: center; margin-bottom: 30px; padding: 30px 20px; background: linear-gradient(135deg, #0D1120 0%, #1A2035 100%); border-radius: 12px 12px 0 0;">
  <img src="${logoUrl}" alt="CricDeck18 Logo" style="max-width: 72px; height: auto; display: block; margin: 0 auto;" />
</div>`;

            if (processedBody.includes('<body')) {
              processedBody = processedBody.replace(/<body[^>]*>/i, `$&${logoHtml}`);
            } else {
              processedBody = logoHtml + processedBody;
            }
          }
        } else {
          const logoHeader = `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     🏏 CRICDECK18 — Your IPL &amp; WPL 2027 Match Centre 🏏
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[View Logo: ${logoUrl}]

`;
          if (!processedBody.startsWith('━━') && !processedBody.includes(logoUrl)) {
            processedBody = logoHeader + processedBody;
          }
        }

        // Determine the "from" address based on configured email service
        // For Resend, use the verified domain or onboarding domain
        let fromAddress = 'CricDeck18 <noreply@cricdeck18.pages.dev>';
        
        // If RESEND_FROM_ADDRESS is configured, use it (e.g., "onboarding@resend.dev" or your verified domain)
        if (env.RESEND_FROM_ADDRESS) {
          fromAddress = env.RESEND_FROM_ADDRESS;
        } else if (env.RESEND_API_KEY) {
          // Default Resend onboarding email (works without domain verification)
          fromAddress = 'CricDeck18 <onboarding@resend.dev>';
        } else if (env.MAILGUN_DOMAIN) {
          fromAddress = `CricDeck18 <noreply@${env.MAILGUN_DOMAIN.replace('mg.', '')}>`;
        }

        // Actually send email using email service providers
        const emailResult = await sendEmailViaProvider(
          {
            from: fromAddress,
            to: recipient.email,
            subject: processedSubject,
            html: processedBody,
          },
          env
        );

        // Log email to KV for tracking
        const emailLog = {
          id: `email-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          templateId: templateId || '',
          recipientEmail: recipient.email,
          recipientName: recipient.name || 'User',
          subject: processedSubject,
          status: emailResult.success ? 'sent' : 'failed',
          sentAt: new Date().toISOString(),
          emailType: emailType || 'custom',
          messageId: emailResult.messageId || null,
          error: emailResult.error || null,
        };

        // Store email log
        const logsKey = `email-logs:${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        await env.SPORTS_KV.put(logsKey, JSON.stringify(emailLog), {
          expirationTtl: 31536000, // 1 year
        });

        sentEmails.push({
          email: recipient.email,
          name: recipient.name,
          success: emailResult.success,
          error: emailResult.error || undefined,
          messageId: emailResult.messageId || undefined,
        });
      } catch (error) {
        console.error(`Failed to send email to ${recipient.email}:`, error);
        sentEmails.push({
          email: recipient.email,
          name: recipient.name,
          success: false,
          error: error.message,
        });
      }
    }

    const successCount = sentEmails.filter((e) => e.success).length;
    const failedCount = sentEmails.filter((e) => !e.success).length;

    // Check if no email service is configured (all failed with same error)
    const allFailedWithConfigError = failedCount === recipients.length && 
      sentEmails.every(e => !e.success && e.error && e.error.includes('not configured'));

    if (allFailedWithConfigError) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Email service not configured. Please configure an email service API key (Resend, Elastic Email, SendGrid, or Mailgun) in Cloudflare Pages environment variables.',
          sentCount: 0,
          totalCount: recipients.length,
          failedCount: failedCount,
          sentEmails,
        }),
        { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    // Return success even if some failed, but include details
    return new Response(
      JSON.stringify({
        success: successCount > 0,
        sentCount: successCount,
        totalCount: recipients.length,
        failedCount: failedCount,
        sentEmails,
        message: successCount === recipients.length 
          ? `All ${successCount} email(s) sent successfully!`
          : `Sent ${successCount} email(s). ${failedCount} failed.`,
      }),
      { 
        status: successCount > 0 ? 200 : 500, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      }
    );
  } catch (error) {
    console.error('Bulk email send error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to send emails' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }
};

