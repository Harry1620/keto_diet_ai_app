"use client";

import { ErrorView } from "@/components/shells/error-view";

export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main>
      <ErrorView className="min-h-screen" retry={retry} homeHref="/" homeLabel="Return home" />
    </main>
  );
}
