"use client";
import { useState, useTransition } from "react";
import { createInvitation } from "@/app/(auth)/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ClientInvitationForm({ workspaceSlug }: { workspaceSlug: string }) {
  const [pending, startTransition] = useTransition();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  return (
    <section className="mb-8 max-w-xl rounded-xl border border-line bg-surface p-5">
      <h2 className="text-xl font-semibold">Invite a client</h2>
      <p className="mt-2 text-sm text-ink-soft">
        Create a single-use invitation for their email address. It expires in seven days.
      </p>
      <form
        className="mt-4 grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setError("");
          setCode("");
          startTransition(async () => {
            try {
              const result = await createInvitation(workspaceSlug, String(data.get("email")));
              if (result.error) setError(result.error);
              else if (result.code) setCode(result.code);
            } catch {
              setError("Couldn't create the invitation. Please try again.");
            }
          });
        }}
      >
        <label className="grid gap-2 text-sm font-semibold">
          Client email
          <Input
            name="email"
            type="email"
            required
            autoComplete="off"
            disabled={pending}
            maxLength={254}
          />
        </label>
        <Button disabled={pending} type="submit">
          {pending ? "Creating…" : "Create invitation code"}
        </Button>
      </form>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      {code && (
        <div className="mt-4 grid gap-2" role="status">
          <p className="text-sm">Share this code with your client. No email has been sent.</p>
          <Input
            aria-label="Invitation code"
            readOnly
            value={code}
            onFocus={(event) => event.target.select()}
          />
          <p className="text-sm text-ink-soft">
            They can enter it after signing up and selecting Client.
          </p>
        </div>
      )}
    </section>
  );
}
