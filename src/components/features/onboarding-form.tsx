"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, HeartHandshake, LoaderCircle, Stethoscope, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { completeProfile, previewInvitation } from "@/app/(auth)/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  languages,
  type OnboardingInput,
  onboardingSchema,
  type ProfileInput,
} from "@/features/identity/profile";
import { cn } from "@/lib/utils";
import { AuthFieldError, authControlClass, authLabelClass } from "./auth-form-controls";

const accountTypes = [
  {
    value: "personal",
    label: "Personal",
    description: "Build and track my own routines.",
    Icon: UserRound,
  },
  {
    value: "professional",
    label: "Professional",
    description: "Create a workspace for my clients.",
    Icon: Stethoscope,
  },
  {
    value: "client",
    label: "Client",
    description: "Connect with my professional.",
    Icon: HeartHandshake,
  },
] as const;

type InvitationPreview = { code: string; professionalName: string; workspaceName: string };

export function OnboardingForm({
  initialName = "",
  initialCode = "",
  initialProfile,
}: {
  initialName?: string;
  initialCode?: string;
  initialProfile?: ProfileInput;
}) {
  const router = useRouter();
  const [preview, setPreview] = useState<InvitationPreview | null>(null);
  const [checking, setChecking] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    setError,
    clearErrors,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
    shouldUnregister: true,
    defaultValues: {
      displayName: initialName,
      type: initialCode ? "client" : "personal",
      language: "en",
      invitationCode: initialCode,
      consent: false,
      ...initialProfile,
    },
  });
  const [userType, invitationCode, consent] = useWatch({
    control,
    name: ["type", "invitationCode", "consent"],
  });
  const verifiedPreview = preview && preview.code === invitationCode?.trim() ? preview : null;
  const pending = isSubmitting || checking;

  function clearConnection() {
    setPreview(null);
    setValue("consent", false);
    clearErrors(["invitationCode", "consent"]);
    clearErrors("root");
  }

  async function checkProfessional() {
    clearConnection();
    if (!(await trigger("invitationCode", { shouldFocus: true }))) return;
    const code = getValues("invitationCode")?.trim() ?? "";
    setChecking(true);
    try {
      const result = await previewInvitation(code);
      if (result.error) setError("invitationCode", { message: result.error });
      else if (result.preview) setPreview({ ...result.preview, code });
    } catch {
      setError("invitationCode", { message: "Couldn't check the code. Please try again." });
    } finally {
      setChecking(false);
    }
  }

  const submit = handleSubmit(async ({ invitationCode: code, consent: accepted, ...profile }) => {
    clearErrors("root");
    if (profile.type === "client" && (!verifiedPreview || verifiedPreview.code !== code)) {
      setError(
        "invitationCode",
        { message: "Check your professional before completing setup." },
        { shouldFocus: true },
      );
      return;
    }
    try {
      const result = await completeProfile(
        profile,
        code ?? "",
        accepted === true && verifiedPreview !== null,
      );
      if (result.error) setError("root", { message: result.error });
      else if (result.destination) {
        router.push(result.destination);
        router.refresh();
      }
    } catch {
      setError("root", {
        message: "Connection interrupted. Your entries are still here. Please try again.",
      });
    }
  });

  return (
    <form className="grid gap-6" onSubmit={submit} noValidate aria-busy={pending}>
      <fieldset disabled={pending} className="grid gap-5">
        <legend className="mb-3 font-semibold">
          {initialProfile ? "Your account type" : "How will you use Nourish?"}
        </legend>
        {initialProfile ? (
          <div className="rounded-xl border border-leaf bg-leaf-soft p-4 text-leaf-deep">
            <input type="hidden" {...register("type")} />
            <p className="font-semibold">
              {accountTypes.find(({ value }) => value === initialProfile.type)?.label}
            </p>
            <p className="mt-1 text-xs">Your account type is fixed after setup.</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-[7px] min-[421px]:gap-2.5">
            {accountTypes.map(({ value, label, description, Icon }) => (
              <label
                key={value}
                className={cn(
                  "relative flex min-h-[98px] cursor-pointer flex-col items-start justify-center gap-[13px] rounded-xl border px-[9px] py-3 transition-colors duration-200 focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-leaf min-[421px]:p-3.5",
                  userType === value
                    ? "border-leaf bg-leaf-soft text-leaf-deep"
                    : "border-line bg-surface hover:border-line-strong hover:bg-paper",
                )}
              >
                <input
                  type="radio"
                  value={value}
                  {...register("type", {
                    onChange: () => {
                      clearConnection();
                      clearErrors("role");
                    },
                  })}
                  className="absolute right-[9px] top-[15px] size-3.5 accent-leaf focus-visible:outline-none min-[421px]:right-3"
                />
                <Icon aria-hidden="true" className="size-[21px] stroke-[1.6]" />
                <span className="text-caption font-bold min-[421px]:text-xs">{label}</span>
                <span className="sr-only">{description}</span>
              </label>
            ))}
          </div>
        )}
        <p className="-mt-2 min-h-[21px] text-xs text-ink-soft" aria-live="polite">
          {userType === "personal"
            ? "Your own space for meals, movement and wellbeing."
            : userType === "professional"
              ? "Your practice, your clients, your care."
              : "A shared space with your dietitian or coach."}
        </p>
        {userType === "professional" && (
          <label className={authLabelClass}>
            Professional role
            <select
              {...register("role", { setValueAs: (value) => value || undefined })}
              required
              defaultValue=""
              className={authControlClass}
              aria-invalid={!!errors.role}
              aria-describedby={errors.role ? "role-error" : undefined}
            >
              <option value="" disabled>
                Select your role
              </option>
              <option value="dietitian">Dietitian</option>
              <option value="coach">Coach</option>
            </select>
            <AuthFieldError id="role-error" message={errors.role?.message} />
          </label>
        )}
        <label className={authLabelClass}>
          Your name
          <Input
            {...register("displayName")}
            className={authControlClass}
            autoComplete="name"
            required
            maxLength={100}
            aria-invalid={!!errors.displayName}
            aria-describedby={errors.displayName ? "name-error" : undefined}
          />
          <AuthFieldError id="name-error" message={errors.displayName?.message} />
        </label>
        <div className="grid grid-cols-[1fr_2fr] items-start gap-4">
          <label className={authLabelClass}>
            Age
            <Input
              {...register("age", { valueAsNumber: true })}
              className={authControlClass}
              type="number"
              inputMode="numeric"
              min={1}
              max={120}
              required
              aria-invalid={!!errors.age}
              aria-describedby={errors.age ? "age-error" : undefined}
            />
            <AuthFieldError id="age-error" message={errors.age?.message} />
          </label>
          <label className={authLabelClass}>
            Gender
            <select
              {...register("gender")}
              required
              defaultValue=""
              className={authControlClass}
              aria-invalid={!!errors.gender}
              aria-describedby={errors.gender ? "gender-error" : undefined}
            >
              <option value="" disabled>
                Select gender
              </option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="nonbinary">Nonbinary</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
            <AuthFieldError id="gender-error" message={errors.gender?.message} />
          </label>
        </div>
        <label className={authLabelClass}>
          Preferred language
          <select
            {...register("language")}
            className={authControlClass}
            aria-invalid={!!errors.language}
            aria-describedby="language-help language-error"
          >
            {Object.entries(languages).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
          <span id="language-help" className="font-normal text-ink-soft">
            Saved for your care preferences. The app currently uses English.
          </span>
          <AuthFieldError id="language-error" message={errors.language?.message} />
        </label>
        {userType === "client" && (
          <div className="grid gap-3 border-t border-line pt-5">
            <label className={authLabelClass}>
              Professional invitation code
              <Input
                {...register("invitationCode", { onChange: clearConnection })}
                className={authControlClass}
                required
                autoComplete="off"
                maxLength={48}
                spellCheck={false}
                aria-invalid={!!errors.invitationCode}
                aria-describedby="invite-help invite-error"
              />
              <AuthFieldError id="invite-error" message={errors.invitationCode?.message} />
            </label>
            <p id="invite-help" className="text-sm text-ink-soft">
              Ask your professional for a code sent for the email you signed up with.
            </p>
            <Button
              type="button"
              variant="secondary"
              disabled={!invitationCode?.trim() || pending}
              onClick={checkProfessional}
            >
              {checking ? "Checking…" : "Check professional"}
            </Button>
            {verifiedPreview && (
              <div className="grid gap-3 rounded-lg bg-surface-strong p-4" aria-live="polite">
                <p>
                  <strong>{verifiedPreview.professionalName}</strong>
                  <span className="block text-sm text-ink-soft">
                    {verifiedPreview.workspaceName}
                  </span>
                </p>
                <label className="flex items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    {...register("consent")}
                    required
                    className="mt-1 size-4 shrink-0 accent-leaf"
                    aria-invalid={!!errors.consent}
                    aria-describedby={errors.consent ? "consent-error" : undefined}
                  />
                  <span>
                    I agree to connect with this professional and share the information I submit in
                    their client program.
                  </span>
                </label>
                <AuthFieldError id="consent-error" message={errors.consent?.message} />
              </div>
            )}
          </div>
        )}
      </fieldset>
      {errors.root && (
        <p
          role="alert"
          className="rounded-[10px] bg-[color-mix(in_srgb,var(--danger)_7%,var(--surface))] px-3.5 py-3 text-sm text-danger"
        >
          {errors.root.message}
        </p>
      )}
      <Button
        type="submit"
        className="min-h-[50px] rounded-[10px] text-sm shadow-none hover:shadow-action [&_svg]:size-4"
        disabled={pending || (userType === "client" && (!verifiedPreview || !consent))}
      >
        {pending && <LoaderCircle aria-hidden="true" className="animate-spin" />}
        {pending
          ? "Please wait…"
          : userType === "professional"
            ? "Continue to workspace setup"
            : "Complete profile"}
        {!pending && <ArrowRight aria-hidden="true" />}
      </Button>
    </form>
  );
}
