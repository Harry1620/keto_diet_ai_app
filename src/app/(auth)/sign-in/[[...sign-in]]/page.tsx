import { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { AuthShell } from "@/components/shells/auth-shell";

export default function SignInPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  return (
    <AuthShell title="Welcome back." description="Sign in to your private Nourish workspace.">
      {configured ? (
        <SignIn />
      ) : (
        <div className="auth-demo">
          <p>Authentication is in demo mode. Add Clerk keys when integration begins.</p>
          <Link className="button button-primary" href="/personal">
            Enter personal demo
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
