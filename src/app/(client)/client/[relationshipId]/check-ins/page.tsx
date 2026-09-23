import type { Metadata } from "next";
import { CheckInForm } from "@/components/features/check-in-form";
import { PageHeading } from "@/components/ui/page-heading";

export const metadata: Metadata = { title: "Check-in" };

export default function CheckInsPage() {
  return (
    <>
      <PageHeading
        title="Tell us what the numbers miss."
        description="A short weekly update helps your professional adjust support with context."
      />
      <div className="max-w-[760px]">
        <CheckInForm />
      </div>
    </>
  );
}
