import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { AuthShell } from "@/components/shells/auth-shell";
import { Button } from "@/components/ui/button";

export default function SignUpPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  return (
    <AuthShell
      title="Begin with one workspace."
      description="Create a personal account. Professional workspaces are added after onboarding."
    >
      {configured ? (
        <SignUp />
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
