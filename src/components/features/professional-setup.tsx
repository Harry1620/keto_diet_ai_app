"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { finishProfessionalSetup } from "@/app/(auth)/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { workspaceNameSchema } from "@/features/identity/workspace";
import { AuthFieldError, authControlClass, authLabelClass } from "./auth-form-controls";

const workspaceFormSchema = z.object({ name: workspaceNameSchema });

export function ProfessionalSetup() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<{ name: string }>({
    resolver: zodResolver(workspaceFormSchema),
    defaultValues: { name: "" },
  });
  const submit = handleSubmit(async ({ name }) => {
    clearErrors("root");
    try {
      const result = await finishProfessionalSetup(name);
      if (result.error) setError("root", { message: result.error });
      else if (result.slug) {
        router.push(`/pro/${result.slug}`);
        router.refresh();
      }
    } catch {
      setError("root", { message: "Couldn't finish setup. Please try again." });
    }
  });
  return (
    <form className="grid gap-5" onSubmit={submit} noValidate aria-busy={isSubmitting}>
      <label className={authLabelClass}>
        Practice name
        <Input
          {...register("name")}
          className={authControlClass}
          required
          autoComplete="organization"
          autoFocus
          disabled={isSubmitting}
          maxLength={100}
          placeholder="Nourish Studio"
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "workspace-name-error" : undefined}
        />
        <AuthFieldError id="workspace-name-error" message={errors.name?.message} />
      </label>
      <Button disabled={isSubmitting} type="submit">
        {isSubmitting ? "Setting up…" : "Open professional workspace"}
      </Button>
      {errors.root && (
        <p role="alert" className="text-sm text-danger">
          {errors.root.message}
        </p>
      )}
    </form>
  );
}
