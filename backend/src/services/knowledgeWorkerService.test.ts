import { describe, expect, it } from 'vitest';
import { isClaimedJobRecord } from './knowledgeWorkerService';

describe('knowledge worker job claiming', () => {
  it('treats Supabase composite null records as no claimed job', () => {
    expect(
      isClaimedJobRecord({
        id: null,
        organization_id: null,
        source_id: null,
        attempt_count: null,
        max_attempts: null,
      }),
    ).toBe(false);
  });

  it('accepts a claimed job with required identifiers', () => {
    expect(
      isClaimedJobRecord({
        id: '11111111-1111-1111-1111-111111111111',
        organization_id: '22222222-2222-2222-2222-222222222222',
        source_id: '33333333-3333-3333-3333-333333333333',
        attempt_count: 1,
        max_attempts: 3,
      }),
    ).toBe(true);
  });
});
