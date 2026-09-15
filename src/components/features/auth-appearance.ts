import type { SignIn } from "@clerk/nextjs";
import type { ComponentProps } from "react";

// Clerk renders these Tailwind classes in its own components. The provider's
// `clerk` CSS layer keeps utilities authoritative without a separate stylesheet.
export const authAppearance = {
  options: { elevation: "flush" },
  elements: {
    rootBox: "w-full max-w-none",
    cardBox: "w-full max-w-none overflow-visible rounded-none border-0 bg-transparent shadow-none",
    card: "gap-6 rounded-none border-0 bg-transparent p-0 shadow-none",
    headerTitle: "text-[17px] font-strong text-ink",
    headerSubtitle: "text-detail text-ink-soft",
    socialButtonsBlockButton:
      "min-h-12 rounded-[10px] border border-line bg-surface text-ink shadow-none transition-colors duration-200 hover:border-line-strong hover:bg-paper",
    socialButtonsBlockButtonText: "text-detail font-semibold",
    formFieldLabel: "text-detail font-semibold text-ink",
    formFieldInput:
      "min-h-12 rounded-[10px] border border-line bg-surface px-3.5 py-3 text-sm text-ink caret-leaf shadow-none focus:border-leaf focus:bg-surface",
    formButtonPrimary:
      "min-h-12 rounded-[10px] bg-leaf text-sm font-strong normal-case tracking-normal text-surface shadow-none hover:bg-leaf-deep hover:shadow-action",
    dividerLine: "bg-line",
    dividerText: "text-xs text-ink-soft",
    footerActionText: "text-xs text-ink-soft",
    footer: "border-t-0 bg-transparent px-0 pb-0 pt-[22px]",
    footerAction: "justify-center",
    footerActionLink: "font-semibold text-leaf-deep",
    formFieldAction: "font-semibold text-leaf-deep",
    formFieldErrorText: "text-danger",
  },
} satisfies NonNullable<ComponentProps<typeof SignIn>["appearance"]>;
