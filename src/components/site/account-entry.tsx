"use client";

import { useAuth } from "@clerk/nextjs";

type AccountEntryProps = { signedIn: React.ReactNode; signedOut: React.ReactNode };

function ClerkAccountEntry({ signedIn, signedOut }: AccountEntryProps) {
  // ClerkProvider runs in dynamic mode, so the session is already known on the
  // server render and the signed-in control does not flash in after hydration.
  const { isSignedIn } = useAuth();
  return isSignedIn ? signedIn : signedOut;
}

// Public pages offer "Sign in" to visitors and a way back to their own workspace
// once they have a session. Without Clerk there is no session to check.
export function AccountEntry(props: AccountEntryProps) {
  return process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
    <ClerkAccountEntry {...props} />
  ) : (
    props.signedOut
  );
}
