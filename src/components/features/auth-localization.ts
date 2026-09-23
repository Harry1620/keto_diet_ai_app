import type { ClerkProvider } from "@clerk/nextjs";
import type { ComponentProps } from "react";

// Clerk fills {{applicationName}} from the dashboard, which still says the old
// product name. Spell out Nourish in the strings that use it.
export const authLocalization = {
  signIn: {
    start: { title: "Sign in to Nourish", titleCombined: "Continue to Nourish" },
    emailCode: { subtitle: "to continue to Nourish" },
    emailLink: { subtitle: "to continue to Nourish" },
    phoneCode: { subtitle: "to continue to Nourish" },
  },
  signUp: {
    start: { title: "Create your Nourish account" },
    emailCode: { subtitle: "to continue to Nourish" },
    emailLink: { subtitle: "to continue to Nourish" },
    phoneCode: { subtitle: "to continue to Nourish" },
  },
} satisfies NonNullable<ComponentProps<typeof ClerkProvider>["localization"]>;
