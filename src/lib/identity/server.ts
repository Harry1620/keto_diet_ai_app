import "server-only";
import { auth } from "@clerk/nextjs/server";
import { api } from "@convex/_generated/api";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { notFound, redirect } from "next/navigation";
import { clerkConfigured } from "./clerk";

// The public tour. /pro/demo and /client/demo render sample data for visitors who
// have not signed in, so those routes never reach Clerk or Convex.
export const DEMO_SCOPE = "demo";

async function sessionToken() {
  const session = await auth();
  if (!session.userId) return null;
  const token = await session.getToken({ template: "convex" });
  if (!token) throw new Error("Could not establish your account session. Please sign in again.");
  return token;
}

export async function convexToken() {
  const token = await sessionToken();
  if (!token) redirect("/sign-in");
  return token;
}

export async function currentAccount() {
  return fetchQuery(api.accounts.current, {}, { token: await convexToken() });
}

export async function requireProfile() {
  if (!clerkConfigured()) return null;
  const account = await currentAccount();
  if (!account) redirect("/onboarding");
  // A professional is never asked to create a workspace. Onboarding provisions one,
  // and this covers accounts that predate that or whose provisioning did not land.
  if (account.user.profile.type === "professional" && !account.workspaces.length) {
    await fetchMutation(api.accounts.provisionWorkspace, {}, { token: await convexToken() });
    return (await currentAccount()) ?? account;
  }
  return account;
}

type Account = NonNullable<Awaited<ReturnType<typeof currentAccount>>>;

// Where a signed-in account belongs, based on the type it was set up with.
export function accountHome(account: Account) {
  // requireProfile provisions a workspace for any professional missing one, so the
  // fallback here only covers an account read that has not been through it.
  if (account.user.profile.type === "professional")
    return account.workspaces[0] ? `/pro/${account.workspaces[0].slug}` : "/onboarding";
  if (account.user.profile.type === "client")
    return account.relationships[0] ? `/client/${account.relationships[0]._id}` : "/onboarding";
  return "/personal";
}

// A null account means demo mode: the portal renders sample data instead of records.
export async function requirePortal(kind: "personal" | "professional" | "client", scope?: string) {
  if (!clerkConfigured() || scope === DEMO_SCOPE) return null;
  // Personal has no scope segment, so a signed-out visitor gets the demo rather than
  // a sign-in wall. The scoped portals only reach here with a real workspace or
  // relationship id, which does require an account.
  if (!(await sessionToken())) {
    if (kind === "personal") return null;
    redirect("/sign-in");
  }
  const account = await requireProfile();
  if (!account) return null;
  // Professional and client accounts never open the personal portal.
  if (kind === "personal" && account.user.profile.type !== "personal")
    redirect(accountHome(account));
  // Workspace membership lives in Convex, and account.workspaces is built from the
  // caller's own membership rows, so matching the slug is the access check.
  if (kind === "professional" && !account.workspaces.some((w) => w?.slug === scope)) notFound();
  if (kind === "client" && !account.relationships.some((r) => r._id === scope)) notFound();
  return account;
}
