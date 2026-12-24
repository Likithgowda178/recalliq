"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveIntervalsAction } from "@/features/revision/actions";
import { defaultRules } from "@/features/revision/scheduling";
import {
  intervalsSchema,
  type IntervalsFormValues,
} from "@/features/revision/schema";

const defaultIntervals = defaultRules.intervals.join(", ");

export function RevisionSettings({ intervals }: { intervals: string }) {
  const { register, handleSubmit, reset, setValue, formState } =
    useForm<IntervalsFormValues>({
      resolver: zodResolver(intervalsSchema, undefined, { raw: true }),
      defaultValues: { intervals },
    });
  const { errors, isSubmitting } = formState;

  async function save(values: IntervalsFormValues) {
    const result = await saveIntervalsAction(values).catch(() => null);
    if (!result?.ok) {
      toast.error(result?.error ?? "The intervals were not saved. Try again.");
      return;
    }
    reset(values);
    toast.success("Intervals saved");
  }

  return (
    <SectionCard
      title="Revision intervals"
      description="How long a solved problem waits before you see it again."
    >
      <form noValidate onSubmit={handleSubmit(save)} className="space-y-4">
        <FormField
          id="revision-intervals"
          label="Days between revisions"
          hint="From the first revision to the longest gap. Easy moves to the next number, Needed hints goes back one, and Forgot starts again. Dates that are already set do not change."
          error={errors.intervals?.message}
        >
          {(field) => (
            <Input
              {...field}
              {...register("intervals")}
              autoComplete="off"
              className="h-9 max-w-sm"
            />
          )}
        </FormField>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Saving" : "Save intervals"}
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() =>
              setValue("intervals", defaultIntervals, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          >
            Use {defaultIntervals}
          </Button>
        </div>
      </form>
    </SectionCard>
  );
}
