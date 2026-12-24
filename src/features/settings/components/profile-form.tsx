"use client";

import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { saveProfileAction } from "@/features/settings/actions";
import {
  profileSchema,
  type ProfileFormValues,
  type ProfileInput,
} from "@/features/settings/schema";
import { useHydrated } from "@/hooks/use-hydrated";

type ProfileFormProps = { email: string; profile: ProfileFormValues };

export function ProfileForm({ email, profile }: ProfileFormProps) {
  const hydrated = useHydrated();
  const { register, handleSubmit, reset, getValues, formState } = useForm<
    ProfileFormValues,
    unknown,
    ProfileInput
  >({ resolver: zodResolver(profileSchema), defaultValues: profile });
  const { errors, isSubmitting, isDirty } = formState;

  // Server and browser know different zones, so the full list waits.
  const timeZones = useMemo(() => {
    const zones = hydrated ? Intl.supportedValuesOf("timeZone") : [];
    return [...new Set([profile.timeZone, "UTC", ...zones])].sort();
  }, [hydrated, profile.timeZone]);

  async function save() {
    // The server parses the fields again, so it gets them as they were typed.
    const values = getValues();
    const result = await saveProfileAction(values).catch(() => null);
    if (!result?.ok) {
      toast.error(result?.error ?? "Your profile was not saved. Try again.");
      return;
    }
    reset(values);
    toast.success("Profile saved");
  }

  return (
    <form noValidate onSubmit={handleSubmit(save)} className="space-y-4">
      <SectionCard title="About you">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="profile-name"
            label="Display name"
            error={errors.name?.message}
          >
            {(control) => (
              <Input
                {...control}
                {...register("name")}
                autoComplete="name"
                className="h-9"
              />
            )}
          </FormField>
          <FormField
            id="profile-email"
            label="Email"
            hint="Used to log in. It cannot be changed yet."
          >
            {(control) => (
              <Input {...control} value={email} readOnly className="h-9" />
            )}
          </FormField>
          <FormField
            id="profile-college"
            label="College (optional)"
            error={errors.college?.message}
          >
            {(control) => (
              <Input
                {...control}
                {...register("college")}
                autoComplete="organization"
                className="h-9"
              />
            )}
          </FormField>
          <FormField
            id="profile-graduation"
            label="Graduation year (optional)"
            error={errors.graduationYear?.message}
          >
            {(control) => (
              <Input
                {...control}
                {...register("graduationYear")}
                inputMode="numeric"
                className="h-9"
              />
            )}
          </FormField>
          <FormField
            id="profile-image"
            label="Profile image link (optional)"
            hint="A link to a picture that is already online."
            error={errors.image?.message}
            className="sm:col-span-2"
          >
            {(control) => (
              <Input
                {...control}
                {...register("image")}
                type="url"
                placeholder="https://"
                className="h-9"
              />
            )}
          </FormField>
        </div>
      </SectionCard>
      <SectionCard title="Study preferences">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="profile-target"
            label="Daily study target"
            hint="Problems to solve each day, from 1 to 50."
            error={errors.dailyTarget?.message}
          >
            {(control) => (
              <Input
                {...control}
                {...register("dailyTarget")}
                inputMode="numeric"
                className="h-9"
              />
            )}
          </FormField>
          <FormField
            id="profile-time-zone"
            label="Time zone"
            hint="Decides when your day starts, for streaks and revisions."
            error={errors.timeZone?.message}
          >
            {(control) => (
              <NativeSelect
                {...control}
                {...register("timeZone")}
                className="w-full [&>select]:h-9"
              >
                {timeZones.map((zone) => (
                  <NativeSelectOption key={zone} value={zone}>
                    {zone.replaceAll("_", " ")}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
          </FormField>
        </div>
      </SectionCard>
      <Button type="submit" size="lg" disabled={isSubmitting || !isDirty}>
        {isSubmitting ? "Saving" : "Save profile"}
      </Button>
    </form>
  );
}
