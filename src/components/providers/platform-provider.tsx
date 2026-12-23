"use client";

import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { useMemo, useState } from "react";
import { authLocalization } from "@/components/features/auth-localization";
import { withConvexTemplate } from "@/lib/identity/convex-token";
import { ReflectionProvider } from "./reflection-provider";

const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

function useClerkAuthForConvex() {
  const auth = useAuth();
  const getToken = useMemo(() => withConvexTemplate(auth.getToken), [auth.getToken]);
  return { ...auth, getToken };
}

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [convex] = useState(() => (convexUrl ? new ConvexReactClient(convexUrl) : null));

  const content = <ReflectionProvider>{children}</ReflectionProvider>;
  if (!clerkKey) return content;

  return (
    <ClerkProvider
      appearance={{ cssLayerName: "clerk" }}
      localization={authLocalization}
      publishableKey={clerkKey}
      dynamic
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/account"
      signUpForceRedirectUrl="/onboarding"
      afterSignOutUrl="/sign-in"
    >
      {convex ? (
        <ConvexProviderWithClerk client={convex} useAuth={useClerkAuthForConvex}>
          {content}
        </ConvexProviderWithClerk>
      ) : (
        content
      )}
    </ClerkProvider>
  );
}
