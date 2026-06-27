import { describe, expect, it } from 'vitest';
import {
  decodeTimestampCursor,
  encodeTimestampCursor,
  pageFromRows,
  parsePaginationLimit,
} from './cursorPagination';

describe('cursor pagination', () => {
  it('clamps page limits', () => {
    expect(parsePaginationLimit(undefined)).toBe(25);
    expect(parsePaginationLimit('0')).toBe(1);
    expect(parsePaginationLimit('250')).toBe(100);
    expect(parsePaginationLimit('12.8')).toBe(12);
  });

  it('round-trips timestamp cursors and creates a next cursor', () => {
    const cursor = encodeTimestampCursor({
      timestamp: '2026-06-27T10:00:00.000Z',
      id: 'row-1',
    });

    expect(decodeTimestampCursor(cursor)).toEqual({
      timestamp: '2026-06-27T10:00:00.000Z',
      id: 'row-1',
    });

    const page = pageFromRows(
      [
        { id: 'row-1', created_at: '2026-06-27T10:00:00.000Z' },
        { id: 'row-2', created_at: '2026-06-27T09:00:00.000Z' },
      ],
      1,
      'created_at',
    );

    expect(page.items).toEqual([
      { id: 'row-1', created_at: '2026-06-27T10:00:00.000Z' },
    ]);
    expect(decodeTimestampCursor(page.nextCursor)).toEqual({
      timestamp: '2026-06-27T10:00:00.000Z',
      id: 'row-1',
    });
  });
});
