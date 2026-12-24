"use client";

import { useState, type ReactElement } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormError, FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  createGoalAction,
  updateGoalAction,
} from "@/features/calendar/actions";
import {
  goalKindLabels,
  goalKinds,
  type Goal,
  type GoalPeriod,
} from "@/features/calendar/goals";
import { goalSchema, type GoalFormValues } from "@/features/calendar/schema";
import type { DayString } from "@/lib/utils/dates";

type GoalDialogProps = {
  trigger: ReactElement;
  /** The goal to change. Left out for a new one. */
  goal?: Goal;
  period: GoalPeriod;
  day: DayString;
  today: DayString;
};

export function GoalDialog({ trigger, ...form }: GoalDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{form.goal ? "Change goal" : "Add a goal"}</DialogTitle>
          <DialogDescription>
            {form.goal?.kind === "custom"
              ? "You tick this goal off yourself."
              : "Problems you solve or revise count on their own. You tick off anything else yourself."}
          </DialogDescription>
        </DialogHeader>
        {/* Mounted with the dialog, so it always starts from fresh values. */}
        <GoalForm {...form} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function GoalForm({
  goal,
  period: initialPeriod,
  day,
  today,
  onSaved,
}: Omit<GoalDialogProps, "trigger"> & { onSaved: () => void }) {
  const [failure, setFailure] = useState<string>();
  const { register, handleSubmit, control, formState } =
    useForm<GoalFormValues>({
      resolver: zodResolver(goalSchema, undefined, { raw: true }),
      defaultValues: {
        kind: goal?.kind ?? "solve",
        period: goal?.period ?? initialPeriod,
        day,
        target: goal?.target?.toString() ?? "",
        title: goal?.title ?? "",
        repeat: "",
      },
    });
  const { errors, isSubmitting } = formState;
  const [kind, period] = useWatch({ control, name: ["kind", "period"] });
  const isWeek = period === "week";

  async function save(values: GoalFormValues) {
    setFailure(undefined);
    if (goal) {
      const result = await updateGoalAction({
        goalId: goal.id,
        goal: values,
      }).catch(() => null);
      if (!result?.ok) return fail(result?.error);
      toast.success("Goal changed");
    } else {
      const result = await createGoalAction(values).catch(() => null);
      if (!result?.ok) return fail(result?.error);
      const { created, skipped } = result.data;
      toast.success(created === 1 ? "Goal added" : `${created} goals added`, {
        description: skipped
          ? `${skipped} already had a goal of this kind and kept it.`
          : undefined,
      });
    }
    onSaved();
  }
  const fail = (error?: string) =>
    setFailure(error ?? "The goal was not saved. Try again.");

  return (
    <form
      noValidate
      onSubmit={handleSubmit(save)}
      className="grid min-w-0 gap-4"
    >
      {goal ? null : (
        <div className="grid grid-cols-2 gap-3">
          <FormField id="goal-kind" label="Goal" error={errors.kind?.message}>
            {(field) => (
              <NativeSelect
                {...field}
                {...register("kind")}
                className="w-full [&>select]:h-9"
              >
                {goalKinds.map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    {goalKindLabels[value]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
          </FormField>
          <FormField
            id="goal-period"
            label="For"
            error={errors.period?.message}
          >
            {(field) => (
              <NativeSelect
                {...field}
                {...register("period")}
                className="w-full [&>select]:h-9"
              >
                <NativeSelectOption value="day">One day</NativeSelectOption>
                <NativeSelectOption value="week">A week</NativeSelectOption>
              </NativeSelect>
            )}
          </FormField>
        </div>
      )}
      {kind === "custom" ? (
        <FormField
          id="goal-title"
          label="What you want to do"
          error={errors.title?.message}
        >
          {(field) => (
            <Input
              {...field}
              {...register("title")}
              autoComplete="off"
              className="h-9"
            />
          )}
        </FormField>
      ) : (
        <FormField
          id="goal-target"
          label={kind === "solve" ? "Problems to solve" : "Problems to revise"}
          error={errors.target?.message}
        >
          {(field) => (
            <Input
              {...field}
              {...register("target")}
              inputMode="numeric"
              autoComplete="off"
              className="h-9"
            />
          )}
        </FormField>
      )}
      <div className={goal ? "grid gap-3" : "grid grid-cols-2 gap-3"}>
        <FormField
          id="goal-day"
          label={isWeek ? "Any day of the week" : "Day"}
          error={errors.day?.message}
        >
          {(field) => (
            <Input
              {...field}
              {...register("day")}
              type="date"
              // A week that has started can still get a goal.
              min={isWeek ? undefined : today}
              className="h-9"
            />
          )}
        </FormField>
        {goal ? null : (
          <FormField
            id="goal-repeat"
            label={isWeek ? "Weeks in a row" : "Days in a row"}
            error={errors.repeat?.message}
          >
            {(field) => (
              <Input
                {...field}
                {...register("repeat")}
                inputMode="numeric"
                placeholder="1"
                autoComplete="off"
                className="h-9"
              />
            )}
          </FormField>
        )}
      </div>
      {failure ? <FormError>{failure}</FormError> : null}
      <DialogFooter>
        <DialogClose render={<Button variant="outline" size="lg" />}>
          Cancel
        </DialogClose>
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? "Saving" : goal ? "Save changes" : "Add goal"}
        </Button>
      </DialogFooter>
    </form>
  );
}
