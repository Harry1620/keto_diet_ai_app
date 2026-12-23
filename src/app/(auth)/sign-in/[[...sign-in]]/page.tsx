import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import Link from "next/link";
import { authAppearance } from "@/components/features/auth-appearance";
import { AuthShell } from "@/components/shells/auth-shell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  return (
    <AuthShell title="Welcome back." description="Sign in to your private Nourish workspace.">
      {configured ? (
        <SignIn
          appearance={authAppearance}
          routing="path"
          path="/sign-in"
          signUpUrl="/sign-up"
          // A redirect_url from the proxy wins, so deep links survive sign-in.
          fallbackRedirectUrl="/account"
        />
      ) : (
        <div className="rounded-xl border border-line bg-paper p-6">
          <p className="mb-4 text-ink-soft">
            Authentication is in demo mode. Add Clerk keys when integration begins.
          </p>
          <Button render={<Link href="/personal" />}>Enter personal demo</Button>
        </div>
      )}
    </AuthShell>
  );
}
