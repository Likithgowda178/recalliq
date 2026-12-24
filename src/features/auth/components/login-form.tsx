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
  getSafeNextPath,
  loginSchema,
  type LoginValues,
} from "@/features/auth/schema";
import { useHydrated } from "@/hooks/use-hydrated";
import { authClient } from "@/lib/auth/client";
import { loadPage } from "@/lib/utils/leave-page";

export function LoginForm() {
  const [failure, setFailure] = useState<string>();
  const [leaving, setLeaving] = useState(false);
  const ready = useHydrated();
  const { register, handleSubmit, formState } = useForm<LoginValues>({
    // No default values: they would replace what is typed, or filled in by the
    // browser, before the page is ready.
    resolver: zodResolver(loginSchema),
  });
  const { errors, isSubmitting } = formState;

  async function submit(values: LoginValues) {
    setFailure(undefined);
    const { error } = await authClient.signIn
      .email(values)
      .catch(() => ({ error: {} }));
    if (error) {
      setFailure(getAuthErrorMessage(error));
      return;
    }
    setLeaving(true);
    const next = new URLSearchParams(window.location.search).get("next");
    loadPage(getSafeNextPath(next));
  }

  return (
    // "post" keeps the password out of the address if JavaScript is not ready.
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(submit)}
      className="mt-6 space-y-4"
    >
      {failure ? <FormError>{failure}</FormError> : null}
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
        error={errors.password?.message}
      >
        {(control) => (
          <PasswordInput
            {...control}
            {...register("password")}
            autoComplete="current-password"
          />
        )}
      </FormField>
      <Button
        type="submit"
        // A click before the page is ready would only reload it.
        disabled={!ready || isSubmitting || leaving}
        className="h-10 w-full"
      >
        {isSubmitting || leaving ? "Logging in" : "Log in"}
      </Button>
    </form>
  );
}
