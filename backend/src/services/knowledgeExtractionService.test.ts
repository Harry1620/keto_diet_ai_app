import { describe, expect, it } from 'vitest';
import { isPrivateAddress } from './knowledgeExtractionService';

describe('URL ingestion network safety', () => {
  it.each([
    '127.0.0.1',
    '10.0.0.4',
    '172.16.1.2',
    '192.168.1.1',
    '169.254.169.254',
    '::1',
    'fd00::1',
  ])('blocks private address %s', (address) => {
    expect(isPrivateAddress(address)).toBe(true);
  });

  it('allows a public address', () => {
    expect(isPrivateAddress('8.8.8.8')).toBe(false);
  });
});
