"use client";

import { useParams } from "next/navigation";
import { ErrorView } from "@/components/shells/error-view";

// Sits below the portal layout so the nav stays on screen. Next clears the boundary
// when the pathname changes, so any nav link gets the user out of a crashed view.
export default function ProfessionalError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const { workspaceSlug } = useParams<{ workspaceSlug: string }>();
  return (
    <ErrorView retry={retry} homeHref={`/pro/${workspaceSlug}`} homeLabel="Back to overview" />
  );
}
