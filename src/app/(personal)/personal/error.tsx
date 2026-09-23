"use client";

import { ErrorView } from "@/components/shells/error-view";

// Sits below the portal layout so the nav stays on screen. Next clears the boundary
// when the pathname changes, so any nav link gets the user out of a crashed view.
export default function PersonalError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return <ErrorView retry={retry} homeHref="/personal" homeLabel="Back to overview" />;
}
