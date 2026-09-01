export const workspaceRoles = ["owner", "admin", "practitioner", "assistant"] as const;
export type WorkspaceRole = (typeof workspaceRoles)[number];

export const permissions = [
  "workspace:manage",
  "members:manage",
  "clients:read",
  "clients:write",
  "plans:draft",
  "plans:publish",
  "knowledge:manage",
  "messages:write",
] as const;
export type Permission = (typeof permissions)[number];

const rolePermissions: Record<WorkspaceRole, ReadonlySet<Permission>> = {
  owner: new Set(permissions),
  admin: new Set(permissions),
  practitioner: new Set([
    "clients:read",
    "clients:write",
    "plans:draft",
    "plans:publish",
    "knowledge:manage",
    "messages:write",
  ]),
  assistant: new Set(["clients:read", "plans:draft", "messages:write"]),
};

export function can(role: WorkspaceRole, permission: Permission) {
  return rolePermissions[role].has(permission);
}

export function assertPermission(role: WorkspaceRole, permission: Permission) {
  if (!can(role, permission)) throw new Error(`Role ${role} lacks ${permission}`);
}
