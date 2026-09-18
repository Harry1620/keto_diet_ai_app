import { UserPlus } from "lucide-react";
import { ClientInvitationDialog } from "@/components/features/client-invitation-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeading } from "@/components/ui/page-heading";

// Every professional page renders for one client, so an empty caseload leaves all of
// them with the same single next action.
export function NoClients({
  workspaceSlug,
  demo = false,
}: {
  workspaceSlug: string;
  demo?: boolean;
}) {
  return (
    <>
      <PageHeading
        title="Invite your first client."
        description="The dashboard works one client at a time. Pick who you are looking at from the control in the header."
      />
      <EmptyState
        icon={UserPlus}
        title="No clients yet"
        body="Invite a client with a single-use code. They enter it after signing up, and they become selectable in the header."
        action={
          <ClientInvitationDialog demo={demo} label="Invite client" workspaceSlug={workspaceSlug} />
        }
      />
    </>
  );
}
