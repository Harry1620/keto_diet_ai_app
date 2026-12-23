import { MessageSquareText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { MessageWorkspace } from "@/components/features/message-workspace";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeading } from "@/components/ui/page-heading";
import { requirePortal } from "@/lib/identity/server";

export const metadata: Metadata = { title: "Messages" };

export default async function ClientMessagesPage({
  params,
}: {
  params: Promise<{ relationshipId: string }>;
}) {
  const { relationshipId } = await params;

  // MessageWorkspace carries the sample conversation, so it stays on the tour only.
  // A real client cannot start a conversation, so the page says so. It does not point to
  // the check-in for questions, because no professional screen shows check-in answers yet.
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
          body="You cannot send a question from Nourish yet, so contact your professional the way you usually do. For anything urgent, use the support page."
          action={
            <Button render={<Link href={`/client/${relationshipId}/support`} />}>
              Open support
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
