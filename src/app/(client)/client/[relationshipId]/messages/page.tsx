import { MessageSquareText } from "lucide-react";
import type { Metadata } from "next";
import { MessageWorkspace } from "@/components/features/message-workspace";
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
  const account = await requirePortal("client", relationshipId);

  if (account) {
    return (
      <>
        <PageHeading
          title="Ask while it is fresh."
          description="Secure conversation linked to your active professional relationship."
        />
        <EmptyState
          icon={MessageSquareText}
          title="No messages yet"
          body="Messaging opens once your professional starts the conversation. For anything urgent, use the support page instead."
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
