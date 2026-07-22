import { afterEach, describe, expect, it } from 'vitest';
import { buildInvitationUrl } from './invitationEmail';

const originalFrontendUrl = process.env.FRONTEND_URL;
const originalFrontendUrls = process.env.FRONTEND_URLS;

function restoreEnvironmentValue(key: 'FRONTEND_URL' | 'FRONTEND_URLS', value?: string) {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

afterEach(() => {
  restoreEnvironmentValue('FRONTEND_URL', originalFrontendUrl);
  restoreEnvironmentValue('FRONTEND_URLS', originalFrontendUrls);
});

describe('buildInvitationUrl', () => {
  it('joins a client invitation path to the configured frontend origin', () => {
    process.env.FRONTEND_URL = 'https://example.com/an-ignored-path';

    expect(buildInvitationUrl('/invite/token_123')).toBe(
      'https://example.com/invite/token_123',
    );
  });

  it('falls back to the production origin for a malformed single-label host', () => {
    process.env.FRONTEND_URL = 'https://invite';

    expect(buildInvitationUrl('/invite/token-123')).toBe(
      'https://keto-diet-ai-app.vercel.app/invite/token-123',
    );
  });

  it('builds team invitation links', () => {
    process.env.FRONTEND_URL = 'http://localhost:5173';

    expect(buildInvitationUrl('/team-invite/team_token')).toBe(
      'http://localhost:5173/team-invite/team_token',
    );
  });

  it('rejects paths that could replace the configured origin', () => {
    expect(buildInvitationUrl('https://malicious.example/invite/token')).toBeNull();
    expect(buildInvitationUrl('/clients/token')).toBeNull();
  });
});
