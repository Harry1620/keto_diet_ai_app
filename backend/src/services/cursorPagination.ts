export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export interface TimestampCursor {
  timestamp: string;
  id: string;
}

export function parsePaginationLimit(value: unknown): number {
  const parsed =
    typeof value === 'string' && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(parsed)) return 25;
  return Math.max(1, Math.min(100, Math.floor(parsed)));
}

export function encodeTimestampCursor(cursor: TimestampCursor): string {
  return Buffer.from(JSON.stringify(cursor), 'utf8').toString('base64url');
}

export function decodeTimestampCursor(value: unknown): TimestampCursor | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(value, 'base64url').toString('utf8'),
    ) as Partial<TimestampCursor>;
    if (
      typeof parsed.timestamp === 'string' &&
      typeof parsed.id === 'string' &&
      parsed.timestamp &&
      parsed.id
    ) {
      return { timestamp: parsed.timestamp, id: parsed.id };
    }
  } catch {
    return null;
  }
  return null;
}

export function pageFromRows<T extends { id?: unknown }>(
  rows: T[],
  limit: number,
  timestampField: keyof T,
): CursorPage<T> {
  const items = rows.slice(0, limit);
  const hasNextPage = rows.length > limit;
  const last = items.at(-1);
  const timestamp = last?.[timestampField];
  const id = last?.id;
  return {
    items,
    nextCursor:
      hasNextPage && typeof timestamp === 'string' && typeof id === 'string'
        ? encodeTimestampCursor({ timestamp, id })
        : null,
  };
}
