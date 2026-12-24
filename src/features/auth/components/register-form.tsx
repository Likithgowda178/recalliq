"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormError, FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAuthErrorMessage } from "@/features/auth/auth-error";
import { PasswordInput } from "@/features/auth/components/password-input";
import {
  registrationSchema,
  type RegistrationValues,
} from "@/features/auth/schema";
import { setInitialTimeZoneAction } from "@/features/settings/actions";
import { useHydrated } from "@/hooks/use-hydrated";
import { authClient } from "@/lib/auth/client";
import { loadPage } from "@/lib/utils/leave-page";

export function RegisterForm() {
  const [failure, setFailure] = useState<string>();
  const [leaving, setLeaving] = useState(false);
  const ready = useHydrated();
  const { register, handleSubmit, formState } = useForm<RegistrationValues>({
    // No default values: they would replace what is typed, or filled in by the
    // browser, before the page is ready.
    resolver: zodResolver(registrationSchema),
  });
  const { errors, isSubmitting } = formState;

  async function submit({ name, email, password }: RegistrationValues) {
    setFailure(undefined);
    const { error } = await authClient.signUp
      .email({ name, email, password })
      .catch(() => ({ error: {} }));
    if (error) {
      setFailure(getAuthErrorMessage(error));
      return;
    }
    setLeaving(true);
    // The account works without this. The zone can also be set in settings.
    await setInitialTimeZoneAction(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    ).catch(() => undefined);
    loadPage("/dashboard");
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(submit)}
      className="mt-6 space-y-4"
    >
      {failure ? <FormError>{failure}</FormError> : null}
      <FormField id="name" label="Name" error={errors.name?.message}>
        {(control) => (
          <Input
            {...control}
            {...register("name")}
            autoComplete="name"
            className="h-10"
          />
        )}
      </FormField>
      <FormField id="email" label="Email" error={errors.email?.message}>
        {(control) => (
          <Input
            {...control}
            {...register("email")}
            type="email"
            autoComplete="email"
            className="h-10"
          />
        )}
      </FormField>
      <FormField
        id="password"
        label="Password"
        hint="At least 8 characters."
        error={errors.password?.message}
      >
        {(control) => (
          <PasswordInput
            {...control}
            {...register("password")}
            autoComplete="new-password"
          />
        )}
      </FormField>
      <FormField
        id="confirm-password"
        label="Confirm password"
        error={errors.confirmPassword?.message}
      >
        {(control) => (
          <PasswordInput
            {...control}
            {...register("confirmPassword")}
            autoComplete="new-password"
          />
        )}
      </FormField>
      <Button
        type="submit"
        // A click before the page is ready would only reload it.
        disabled={!ready || isSubmitting || leaving}
        className="h-10 w-full"
      >
        {isSubmitting || leaving ? "Creating account" : "Create account"}
      </Button>
    </form>
  );
}
