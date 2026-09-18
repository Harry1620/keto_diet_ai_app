import "server-only";
import { cookies } from "next/headers";

// The professional portal shows one client at a time. The choice is a cookie rather
// than a path segment so every professional route keeps it without carrying an id,
// and it is always validated against the caseload the caller can actually see.
export const ACTIVE_CLIENT_COOKIE = "nourish-active-client";

export async function activeClient<T extends { id: string }>(clients: T[]) {
  const stored = (await cookies()).get(ACTIVE_CLIENT_COOKIE)?.value;
  // An unknown id means a stale or forged cookie, and there is no unscoped view to
  // fall back to, so the caseload picks for them.
  return clients.find((client) => client.id === stored) ?? clients[0];
}
