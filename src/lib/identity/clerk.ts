export const clerkConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);

export type AuthenticatedPrincipal = {
  userId: string;
  organizationId?: string;
  organizationRole?: string;
};

export function requireWorkspace(principal: AuthenticatedPrincipal, workspaceId: string) {
  if (!principal.organizationId || principal.organizationId !== workspaceId)
    throw new Error("Workspace access denied");
  return principal;
}
