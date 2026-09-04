import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { AuthShell } from "@/components/shells/auth-shell";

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
        <div className="auth-demo">
          <p>Account creation activates after Clerk credentials are configured.</p>
          <Link className="button button-secondary" href="/">
            Return home
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
