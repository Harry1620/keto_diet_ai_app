import type { Metadata } from "next";
import { CheckInForm } from "@/components/features/check-in-form";
import { PageHeading } from "@/components/ui/page-heading";
import { requirePortal } from "@/lib/identity/server";

export const metadata: Metadata = { title: "Check-in" };

export default async function CheckInsPage({
  params,
}: {
  params: Promise<{ relationshipId: string }>;
}) {
  const { relationshipId } = await params;
  // The tour has no relationship to write to, so its form stays on the page.
  const account = await requirePortal("client", relationshipId);
  return (
    <>
      <PageHeading
        title="Tell us what the numbers miss."
        description="A short weekly update helps your professional adjust support with context."
      />
      <div className="max-w-[760px]">
        <CheckInForm relationshipId={account ? relationshipId : undefined} />
      </div>
    </>
  );
}
