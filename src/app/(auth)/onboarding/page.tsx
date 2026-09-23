import { currentUser } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/features/onboarding-form";
import { AuthShell } from "@/components/shells/auth-shell";
import { clerkConfigured } from "@/lib/identity/clerk";
import { accountHome, currentAccount } from "@/lib/identity/server";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const configured = clerkConfigured();
  const user = configured ? await currentUser() : null;
  const account = configured ? await currentAccount() : null;
  // Onboarding is done once. Only a client still waiting on a first connection comes
  // back here, to enter a code; everyone else opens the place /account would send them.
  if (account) {
    const home = accountHome(account);
    if (home !== "/onboarding") redirect(home);
  }
  const { code } = await searchParams;
  return (
    <AuthShell
      stage="profile"
      title="Make Nourish yours."
      description="Tell us a little about yourself, then choose where to begin."
    >
      {configured ? (
        <OnboardingForm
          initialName={user?.fullName ?? ""}
          initialCode={code}
          initialProfile={
            account ? { ...account.user.profile, displayName: account.user.displayName } : undefined
          }
        />
      ) : (
        <p>
          Account setup is unavailable.{" "}
          <Link href="/sign-up" className="underline">
            Return to signup
          </Link>
          .
        </p>
      )}
    </AuthShell>
  );
}
