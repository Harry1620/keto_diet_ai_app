import "server-only";
import { cookies } from "next/headers";

// The professional portal is scoped to one client at a time. The choice is a cookie
// rather than a path segment so every professional route keeps it without carrying
// an id, and it is always validated against the caseload the caller can actually see.
export const ACTIVE_CLIENT_COOKIE = "nourish-active-client";

export async function activeClientId(clients: { id: string }[]) {
  const stored = (await cookies()).get(ACTIVE_CLIENT_COOKIE)?.value;
  return clients.some((client) => client.id === stored) ? stored : undefined;
}
