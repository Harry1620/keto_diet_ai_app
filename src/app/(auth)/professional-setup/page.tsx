import { redirect } from "next/navigation";
import { ProfessionalSetup } from "@/components/features/professional-setup";
import { AuthShell } from "@/components/shells/auth-shell";
import { requireProfile } from "@/lib/identity/server";

export default async function ProfessionalSetupPage() {
  const account = await requireProfile();
  if (account?.user.profile?.type !== "professional") redirect("/onboarding");
  return (
    <AuthShell
      stage="workspace"
      title="Your professional workspace."
      description="Give your practice a name. You can invite clients once setup is complete."
    >
      <ProfessionalSetup />
    </AuthShell>
  );
}
