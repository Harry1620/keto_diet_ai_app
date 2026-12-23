"use client";

import { useParams } from "next/navigation";
import { ErrorView } from "@/components/shells/error-view";

// Sits below the portal layout so the nav stays on screen. Next clears the boundary
// when the pathname changes, so any nav link gets the user out of a crashed view.
export default function ClientError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const { relationshipId } = useParams<{ relationshipId: string }>();
  return (
    <ErrorView retry={retry} homeHref={`/client/${relationshipId}`} homeLabel="Back to today" />
  );
}
