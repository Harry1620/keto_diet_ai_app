import { MessageSquareText } from "lucide-react";
import Link from "next/link";
import { MessageWorkspace } from "@/components/features/message-workspace";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeading } from "@/components/ui/page-heading";
import { requirePortal } from "@/lib/identity/server";

export default async function ClientMessagesPage({
  params,
}: {
  params: Promise<{ relationshipId: string }>;
}) {
  const { relationshipId } = await params;

  // MessageWorkspace carries the sample conversation, so it stays on the tour only.
  // A real client cannot start a conversation, so the page says so and points to the
  // check-in, which does reach the professional.
  const account = await requirePortal("client", relationshipId);

  if (account) {
    return (
      <>
        <PageHeading
          title="No conversation yet."
          description="Messages appear here once your professional starts a conversation with you."
        />
        <EmptyState
          icon={MessageSquareText}
          title="No messages yet"
          body="Until then, put non-urgent questions in a check-in and your professional will see them. For anything urgent, use the support page instead."
          action={
            <Button render={<Link href={`/client/${relationshipId}/check-ins`} />}>
              Submit a check-in
            </Button>
          }
        />
      </>
    );
  }

  return (
    <>
      <PageHeading
        title="Ask while it is fresh."
        description="Secure conversation linked to your active professional relationship."
      />
      <MessageWorkspace />
    </>
  );
}
