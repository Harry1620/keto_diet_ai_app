import { MessageWorkspace } from "@/components/features/message-workspace";
import { PageHeading } from "@/components/ui/page-heading";

export default function ProfessionalMessagesPage() {
  return (
    <>
      <PageHeading
        title="Conversation in context."
        description="Keep plan questions and progress notes attached to the right care relationship."
      />
      <MessageWorkspace professional />
    </>
  );
}
