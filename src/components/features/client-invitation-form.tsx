"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy } from "lucide-react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { createInvitation } from "@/app/(auth)/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clientInvitationSchema } from "@/features/clients/invitations";
import { AuthFieldError } from "./auth-form-controls";

export function ClientInvitationForm({
  workspaceSlug,
  onCreated,
}: {
  workspaceSlug: string;
  onCreated?: () => void;
}) {
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const codeRef = useRef<HTMLElement>(null);
  const showCode = (next: string) => {
    setCode(next);
    setCopied(false);
    setCopyFailed(false);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard access can be missing (insecure context) or denied. Selecting the
      // code leaves the professional one keystroke or long-press away from copying it.
      if (codeRef.current) window.getSelection()?.selectAllChildren(codeRef.current);
      setCopyFailed(true);
    }
  };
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
    showCode("");
    try {
      const result = await createInvitation(workspaceSlug, email);
      if (result.error) setError("root", { message: result.error });
      else if (result.code) {
        showCode(result.code);
        onCreated?.();
      }
    } catch {
      setError("root", { message: "Couldn't create the invitation. Please try again." });
    }
  });
  return (
    <div>
      <form className="grid gap-3" onSubmit={submit} noValidate aria-busy={isSubmitting}>
        <label className="grid gap-2 text-sm font-semibold">
          Client email
          <Input
            {...register("email", { onChange: () => showCode("") })}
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
          <p className="text-sm font-semibold">Invitation code</p>
          {/* A plain block rather than an input: the code wraps, so all 48 characters stay
              visible on a phone instead of scrolling out of a single-line field. */}
          <code
            ref={codeRef}
            className="select-all break-all rounded-lg border border-line bg-paper px-3 py-2.5 font-mono text-sm"
          >
            {code}
          </code>
          <Button type="button" variant="secondary" onClick={copy} className="justify-self-start">
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copied ? "Copied" : "Copy code"}
          </Button>
          {copyFailed && (
            <p className="text-sm text-ink-soft">
              Couldn't copy automatically. The code is selected, so copy it from there.
            </p>
          )}
          <p className="text-sm text-ink-soft">
            They can enter it after signing up and selecting Client.
          </p>
        </div>
      )}
    </div>
  );
}
