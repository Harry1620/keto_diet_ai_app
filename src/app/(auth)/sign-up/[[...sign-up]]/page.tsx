import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import Link from "next/link";
import { authAppearance } from "@/components/features/auth-appearance";
import { AuthShell } from "@/components/shells/auth-shell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  return (
    <AuthShell
      stage="sign-up"
      title="Start with Nourish."
      description="Sign up with Google or your email and password. Next, we'll set up your profile."
    >
      {configured ? (
        <SignUp
          appearance={authAppearance}
          routing="path"
          path="/sign-up"
          signInUrl="/sign-in"
          forceRedirectUrl="/onboarding"
        />
      ) : (
        <div className="rounded-xl border border-line bg-paper p-6">
          <p className="mb-4 text-ink-soft">
            Account creation activates after Clerk credentials are configured.
          </p>
          <Button variant="secondary" render={<Link href="/" />}>
            Return home
          </Button>
        </div>
      )}
    </AuthShell>
  );
}
