import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const migration = fs.readFileSync(
  path.resolve(
    __dirname,
    '..',
    '..',
    '..',
    'supabase',
    'migrations',
    '202606250001_harden_plan_access_and_ingestion_metadata.sql',
  ),
  'utf8',
);

describe('tenant migration security contracts', () => {
  it('uses client-scoped access for plans, markers, exports and events', () => {
    expect(migration).toContain('public.can_access_client');
    expect(migration).toContain('status = \'released\'');
    expect(migration).toContain(
      'clients.assigned_practitioner_id = auth.uid()',
    );
  });

  it('keeps durable ingestion metadata for usage and review candidates', () => {
    expect(migration).toContain('usage_metadata jsonb');
    expect(migration).toContain('candidate jsonb');
  });
});
