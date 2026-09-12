"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { createInvitation } from "@/app/(auth)/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clientInvitationSchema } from "@/features/clients/invitations";
import { AuthFieldError } from "./auth-form-controls";

export function ClientInvitationForm({ workspaceSlug }: { workspaceSlug: string }) {
  const [code, setCode] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({
    resolver: zodResolver(clientInvitationSchema),
    defaultValues: { email: "" },
  });
  const submit = handleSubmit(async ({ email }) => {
    clearErrors("root");
    setCode("");
    try {
      const result = await createInvitation(workspaceSlug, email);
      if (result.error) setError("root", { message: result.error });
      else if (result.code) setCode(result.code);
    } catch {
      setError("root", { message: "Couldn't create the invitation. Please try again." });
    }
  });
  return (
    <section className="mb-8 max-w-xl rounded-xl border border-line bg-surface p-5">
      <h2 className="text-xl font-semibold">Invite a client</h2>
      <p className="mt-2 text-sm text-ink-soft">
        Create a single-use invitation for their email address. It expires in seven days.
      </p>
      <form className="mt-4 grid gap-3" onSubmit={submit} noValidate aria-busy={isSubmitting}>
        <label className="grid gap-2 text-sm font-semibold">
          Client email
          <Input
            {...register("email", { onChange: () => setCode("") })}
            type="email"
            required
            autoComplete="off"
            disabled={isSubmitting}
            maxLength={254}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "client-email-error" : undefined}
          />
          <AuthFieldError id="client-email-error" message={errors.email?.message} />
        </label>
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting ? "Creating…" : "Create invitation code"}
        </Button>
      </form>
      {errors.root && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {errors.root.message}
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
