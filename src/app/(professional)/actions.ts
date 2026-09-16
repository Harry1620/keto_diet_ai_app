"use server";

import { cookies } from "next/headers";
import { ACTIVE_CLIENT_COOKIE } from "@/lib/identity/active-client";

// Storing the id grants nothing: every read validates it against the caseload the
// signed-in professional is allowed to see.
export async function selectClient(clientId: string | null) {
  const store = await cookies();
  if (!clientId) {
    store.delete(ACTIVE_CLIENT_COOKIE);
    return;
  }
  store.set(ACTIVE_CLIENT_COOKIE, clientId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
}
