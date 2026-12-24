"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormError, FormField } from "@/components/shared/form-field";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { getAuthErrorMessage } from "@/features/auth/auth-error";
import { PasswordInput } from "@/features/auth/components/password-input";
import {
  changePasswordSchema,
  type ChangePasswordValues,
} from "@/features/settings/schema";
import { authClient } from "@/lib/auth/client";
import { loadPage } from "@/lib/utils/leave-page";

export function AccountSettings() {
  return (
    <div className="space-y-4">
      <ChangePassword />
      <OtherDevices />
      <DeleteAccount />
    </div>
  );
}

function ChangePassword() {
  const [failure, setFailure] = useState<string>();
  const { register, handleSubmit, reset, formState } =
    useForm<ChangePasswordValues>({
      resolver: zodResolver(changePasswordSchema),
      defaultValues: {
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      },
    });
  const { errors, isSubmitting } = formState;

  async function submit({
    currentPassword,
    newPassword,
  }: ChangePasswordValues) {
    setFailure(undefined);
    const { error } = await authClient
      .changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      })
      .catch(() => ({ error: {} }));
    if (error) {
      setFailure(getAuthErrorMessage(error));
      return;
    }
    reset();
    toast.success("Password changed");
  }

  return (
    <SectionCard
      title="Password"
      description="Changing it logs you out on every other device."
    >
      <form
        method="post"
        noValidate
        onSubmit={handleSubmit(submit)}
        className="max-w-sm space-y-4"
      >
        {failure ? <FormError>{failure}</FormError> : null}
        <FormField
          id="current-password"
          label="Current password"
          error={errors.currentPassword?.message}
        >
          {(control) => (
            <PasswordInput
              {...control}
              {...register("currentPassword")}
              autoComplete="current-password"
            />
          )}
        </FormField>
        <FormField
          id="new-password"
          label="New password"
          hint="At least 8 characters."
          error={errors.newPassword?.message}
        >
          {(control) => (
            <PasswordInput
              {...control}
              {...register("newPassword")}
              autoComplete="new-password"
            />
          )}
        </FormField>
        <FormField
          id="confirm-new-password"
          label="Confirm new password"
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
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? "Changing" : "Change password"}
        </Button>
      </form>
    </SectionCard>
  );
}

function OtherDevices() {
  async function logOutOthers() {
    const { error } = await authClient
      .revokeOtherSessions()
      .catch(() => ({ error: {} }));
    if (error) toast.error("Other devices were not logged out. Try again.");
    else toast.success("Logged out on all other devices");
  }

  return (
    <SectionCard
      title="Other devices"
      description="Use this if you forgot to log out on a shared computer."
    >
      <ConfirmDialog
        trigger={
          <Button variant="outline" size="lg">
            Log out other devices
          </Button>
        }
        title="Log out other devices?"
        description="You stay logged in here. Every other browser has to log in again."
        confirmLabel="Log out others"
        onConfirm={logOutOthers}
      />
    </SectionCard>
  );
}

function DeleteAccount() {
  const [password, setPassword] = useState("");
  const [failure, setFailure] = useState<string>();

  async function deleteAccount() {
    setFailure(undefined);
    const { error } = await authClient
      .deleteUser({ password })
      .catch(() => ({ error: {} }));
    if (error) {
      setFailure(getAuthErrorMessage(error));
      return;
    }
    loadPage("/");
  }

  return (
    <SectionCard
      title="Delete account"
      description="Removes your profile, problems, notes and roadmaps for good."
    >
      <div className="max-w-sm space-y-4">
        {failure ? <FormError>{failure}</FormError> : null}
        <FormField id="delete-password" label="Your password">
          {(control) => (
            <PasswordInput
              {...control}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </FormField>
        <ConfirmDialog
          trigger={
            <Button variant="destructive" size="lg" disabled={!password}>
              Delete account
            </Button>
          }
          title="Delete your account?"
          description="Everything you have saved in RecallIQ is deleted. This cannot be undone."
          confirmLabel="Delete account"
          destructive
          onConfirm={deleteAccount}
        />
      </div>
    </SectionCard>
  );
}
