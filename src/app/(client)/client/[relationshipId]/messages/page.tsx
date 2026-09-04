import { MessageWorkspace } from "@/components/features/message-workspace";
import { PageHeading } from "@/components/ui/page-heading";

export default function ClientMessagesPage() {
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
