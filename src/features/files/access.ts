export type FileScope =
  | { type: "personal"; ownerId: string }
  | { type: "workspace"; workspaceId: string }
  | { type: "relationship"; workspaceId: string; clientId: string; relationshipId: string };

export type FilePrincipal = {
  userId: string;
  workspaceIds: readonly string[];
  relationshipIds: readonly string[];
};

export function canAccessFile(scope: FileScope, principal: FilePrincipal) {
  if (scope.type === "personal") return scope.ownerId === principal.userId;
  if (scope.type === "workspace") return principal.workspaceIds.includes(scope.workspaceId);
  return (
    principal.workspaceIds.includes(scope.workspaceId) &&
    principal.relationshipIds.includes(scope.relationshipId)
  );
}

export type AuthorizedFileReference = { storageKey: string; provider: "convex" | "uploadthing" };
export function requireFileAccess(
  scope: FileScope,
  principal: FilePrincipal,
  reference: AuthorizedFileReference,
) {
  if (!canAccessFile(scope, principal)) throw new Error("File access denied");
  return reference;
}
