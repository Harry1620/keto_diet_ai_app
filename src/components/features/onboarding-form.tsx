"use client";

import { ArrowRight, HeartHandshake, LoaderCircle, Stethoscope, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { completeProfile, previewInvitation } from "@/app/(auth)/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { languages, type ProfileInput } from "@/features/identity/profile";

const selectClass = "min-h-11 w-full rounded-md border border-line bg-paper px-3 py-2 text-ink";

export function OnboardingForm({
  initialName = "",
  initialCode = "",
}: {
  initialName?: string;
  initialCode?: string;
}) {
  const router = useRouter();
  const [role, setRole] = useState<ProfileInput["role"]>(initialCode ? "client" : "personal");
  const [code, setCode] = useState(initialCode);
  const [preview, setPreview] = useState<{
    professionalName: string;
    workspaceName: string;
  } | null>(null);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="auth-profile-form grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setError("");
        startTransition(async () => {
          try {
            const result = await completeProfile(
              {
                displayName: String(data.get("displayName")),
                age: Number(data.get("age")),
                gender: data.get("gender") as ProfileInput["gender"],
                language: data.get("language") as ProfileInput["language"],
                role,
                professionalRole:
                  role === "professional"
                    ? (data.get("professionalRole") as ProfileInput["professionalRole"])
                    : undefined,
              },
              code,
              consent && preview !== null,
            );
            if (result.error) setError(result.error);
            else if (result.destination) {
              router.push(result.destination);
              router.refresh();
            }
          } catch {
            setError("Connection interrupted. Your entries are still here. Please try again.");
          }
        });
      }}
    >
      <fieldset disabled={pending} className="grid gap-5">
        <legend className="mb-3 font-semibold">How will you use Nourish?</legend>
        <div className="auth-role-options">
          {(
            [
              ["personal", "Personal", "Build and track my own routines."],
              ["professional", "Professional", "Create a workspace for my clients."],
              ["client", "Client", "Connect with my professional."],
            ] as const
          ).map(([value, label, description]) => (
            <label key={value} className="auth-role-option" data-selected={role === value}>
              <input
                type="radio"
                name="role"
                value={value}
                checked={role === value}
                onChange={() => {
                  setRole(value);
                  setError("");
                }}
                className="size-4 accent-leaf"
              />
              {value === "personal" ? (
                <UserRound aria-hidden="true" />
              ) : value === "professional" ? (
                <Stethoscope aria-hidden="true" />
              ) : (
                <HeartHandshake aria-hidden="true" />
              )}
              <span className="auth-role-title">{label}</span>
              <span className="sr-only">{description}</span>
            </label>
          ))}
        </div>
        <p className="auth-role-description" aria-live="polite">
          {role === "personal"
            ? "Your own space for meals, movement and wellbeing."
            : role === "professional"
              ? "Your practice, your clients, your care."
              : "A shared space with your dietitian or coach."}
        </p>
        {role === "professional" && (
          <label className="grid gap-2 text-sm font-semibold">
            Professional role
            <select name="professionalRole" required defaultValue="" className={selectClass}>
              <option value="" disabled>
                Select your role
              </option>
              <option value="dietitian">Dietitian</option>
              <option value="coach">Coach</option>
            </select>
          </label>
        )}
        <label className="grid gap-2 text-sm font-semibold">
          Your name
          <Input
            name="displayName"
            autoComplete="name"
            defaultValue={initialName}
            required
            minLength={2}
            maxLength={100}
          />
        </label>
        <div className="grid grid-cols-[1fr_2fr] gap-4">
          <label className="grid gap-2 text-sm font-semibold">
            Age
            <Input name="age" type="number" inputMode="numeric" min={1} max={120} required />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Gender
            <select name="gender" required defaultValue="" className={selectClass}>
              <option value="" disabled>
                Select gender
              </option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="nonbinary">Nonbinary</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </label>
        </div>
        <label className="grid gap-2 text-sm font-semibold">
          Preferred language
          <select name="language" className={selectClass} defaultValue="en">
            {Object.entries(languages).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
          <span className="font-normal text-ink-soft">
            Saved for your care preferences. The app currently uses English.
          </span>
        </label>
        {role === "client" && (
          <div className="grid gap-3 border-t border-line pt-5">
            <label className="grid gap-2 text-sm font-semibold">
              Professional invitation code
              <Input
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setPreview(null);
                  setConsent(false);
                }}
                required
                autoComplete="off"
                maxLength={48}
                spellCheck={false}
                aria-describedby="invite-help"
              />
            </label>
            <p id="invite-help" className="text-sm text-ink-soft">
              Ask your professional for a code sent for the email you signed up with.
            </p>
            <Button
              type="button"
              variant="secondary"
              disabled={!code.trim()}
              onClick={() => {
                setError("");
                setPreview(null);
                setConsent(false);
                startTransition(async () => {
                  try {
                    const result = await previewInvitation(code);
                    if (result.error) setError(result.error);
                    else if (result.preview) setPreview(result.preview);
                  } catch {
                    setError("Couldn't check the code. Please try again.");
                  }
                });
              }}
            >
              Check professional
            </Button>
            {preview && (
              <div className="grid gap-3 rounded-lg bg-surface-strong p-4" aria-live="polite">
                <p>
                  <strong>{preview.professionalName}</strong>
                  <span className="block text-sm text-ink-soft">{preview.workspaceName}</span>
                </p>
                <label className="flex items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                    required
                    className="mt-1 size-4 shrink-0 accent-leaf"
                  />
                  <span>
                    I agree to connect with this professional and share the information I submit in
                    their client program.
                  </span>
                </label>
              </div>
            )}
          </div>
        )}
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending || (role === "client" && (!preview || !consent))}>
        {pending && <LoaderCircle aria-hidden="true" className="animate-spin" />}
        {pending
          ? "Please wait…"
          : role === "professional"
            ? "Continue to workspace setup"
            : "Complete profile"}
        {!pending && <ArrowRight aria-hidden="true" />}
      </Button>
    </form>
  );
}
