import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfessionalSetup } from "@/components/features/professional-setup";
import { AuthShell } from "@/components/shells/auth-shell";
import { accountHome, requireProfile } from "@/lib/identity/server";

export const metadata: Metadata = { title: "Set up your workspace" };

export default async function ProfessionalSetupPage() {
  const account = await requireProfile();
  if (account?.user.profile?.type !== "professional") redirect("/onboarding");
  // Setup is done once. A professional who already has a workspace opens it instead.
  if (account.workspaces[0]) redirect(accountHome(account));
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
