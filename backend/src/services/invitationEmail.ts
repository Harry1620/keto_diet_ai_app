interface InvitationEmailInput {
  recipientEmail: string;
  recipientName: string;
  organizationName: string;
  workspaceName: string;
  acceptanceUrl: string;
  expiresAt: Date;
}

interface InvitationEmailResult {
  sent: boolean;
  error?: string;
}

const DEFAULT_FRONTEND_URL = 'https://keto-diet-ai-app.vercel.app';
const INVITATION_PATH_PATTERN = /^\/(?:invite|team-invite)\/[A-Za-z0-9_-]+$/;

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
      })[character]!,
  );
}

function getFrontendUrl(): string {
  const configuredFrontendUrl = process.env.FRONTEND_URL?.trim();
  if (configuredFrontendUrl) {
    try {
      const url = new URL(configuredFrontendUrl);
      const isRoutableHost =
        url.hostname === 'localhost' || url.hostname.includes('.');
      if (['http:', 'https:'].includes(url.protocol) && isRoutableHost) {
        return `${url.protocol}//${url.host}`;
      }
    } catch {
      // Fall back to the stable production URL below.
    }
  }

  const candidates = [DEFAULT_FRONTEND_URL, process.env.FRONTEND_URLS ?? '']
    .join(',')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);

  const validUrls = candidates.flatMap((candidate) => {
    if (candidate.includes('*')) return [];

    try {
      const url = new URL(candidate);
      if (!['http:', 'https:'].includes(url.protocol)) return [];
      if (url.hostname !== 'localhost' && !url.hostname.includes('.')) return [];
      return [`${url.protocol}//${url.host}`];
    } catch {
      return [];
    }
  });

  return (
    validUrls.find((url) => url.startsWith('https://')) ??
    validUrls[0] ??
    ''
  );
}

export function buildInvitationUrl(acceptancePath: string): string | null {
  if (!INVITATION_PATH_PATTERN.test(acceptancePath)) return null;

  const frontendUrl = getFrontendUrl();
  if (!frontendUrl) return null;

  try {
    return new URL(acceptancePath, `${frontendUrl}/`).toString();
  } catch {
    return null;
  }
}

export async function sendInvitationEmail(
  input: InvitationEmailInput,
): Promise<InvitationEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.INVITATION_FROM_EMAIL?.trim();
  if (!apiKey || !from) {
    return {
      sent: false,
      error: 'Email delivery is not configured',
    };
  }

  const recipientName = escapeHtml(input.recipientName || 'there');
  const organizationName = escapeHtml(input.organizationName);
  const workspaceName = escapeHtml(input.workspaceName);
  const acceptanceUrl = escapeHtml(input.acceptanceUrl);
  const expiry = input.expiresAt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [input.recipientEmail],
        subject: `You are invited to ${input.organizationName}`,
        text: [
          `Hello ${input.recipientName || 'there'},`,
          '',
          `${input.organizationName} invited you to join ${input.workspaceName}.`,
          `Accept your invitation: ${input.acceptanceUrl}`,
          '',
          `This private invitation expires on ${expiry}.`,
        ].join('\n'),
        html: `
          <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#173f35">
            <p>Hello ${recipientName},</p>
            <h1 style="font-family:Georgia,serif;font-weight:400">Join ${organizationName}</h1>
            <p>You have been invited to connect with <strong>${workspaceName}</strong>.</p>
            <p style="margin:28px 0">
              <a href="${acceptanceUrl}" style="display:inline-block;padding:14px 20px;border-radius:10px;background:#194d3e;color:#fff;text-decoration:none;font-weight:700">
                Accept invitation
              </a>
            </p>
            <p style="color:#66756f;font-size:14px">This private invitation expires on ${expiry}.</p>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      console.error('Invitation email delivery failed:', response.status);
      return {
        sent: false,
        error: 'The invitation was created, but the email could not be sent',
      };
    }

    return { sent: true };
  } catch (error) {
    console.error('Invitation email delivery failed:', error);
    return {
      sent: false,
      error: 'The invitation was created, but the email could not be sent',
    };
  }
}
