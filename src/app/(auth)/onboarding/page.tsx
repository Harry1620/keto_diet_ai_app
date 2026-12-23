import { currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/features/onboarding-form";
import { AuthShell } from "@/components/shells/auth-shell";
import { clerkConfigured } from "@/lib/identity/clerk";
import { accountHome, currentAccount } from "@/lib/identity/server";

export const metadata: Metadata = { title: "Set up your profile" };

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const configured = clerkConfigured();
  const user = configured ? await currentUser() : null;
  const account = configured ? await currentAccount() : null;
  // Onboarding is done once, so a set-up account opens the place /account would send it.
  // Clients are the exception, connected or not: this is the only page that takes an
  // invitation code, and a client can add a second professional in another care role.
  if (account && account.user.profile.type !== "client") redirect(accountHome(account));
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
