export type ClerkLifecycleEvent = {
  id: string;
  type:
    | "user.created"
    | "user.updated"
    | "user.deleted"
    | "organization.created"
    | "organization.updated"
    | "organization.deleted"
    | string;
  data: Record<string, unknown>;
};

export function clerkEventOperation(event: ClerkLifecycleEvent) {
  const [entity, action] = event.type.split(".");
  if (!entity || !action) throw new Error("Invalid Clerk event type");
  return { providerEventId: event.id, entity, action, payload: event.data };
}
