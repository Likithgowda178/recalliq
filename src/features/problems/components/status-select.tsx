"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { setProblemStatusAction } from "@/features/problems/actions";
import {
  problemStatuses,
  statusLabels,
  type ProblemStatus,
} from "@/features/problems/types";
import { cn } from "@/lib/utils";

type StatusSelectProps = {
  problemId: string;
  title: string;
  status: ProblemStatus;
  className?: string;
};

/** Saves as soon as a status is chosen. */
export function StatusSelect({
  problemId,
  title,
  status,
  className,
}: StatusSelectProps) {
  const [isPending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(status);

  function change(next: ProblemStatus) {
    startTransition(async () => {
      setShown(next);
      const result = await setProblemStatusAction({
        problemId,
        status: next,
      }).catch(() => null);
      if (!result?.ok) {
        toast.error(result?.error ?? "The status was not saved. Try again.");
      }
    });
  }

  return (
    <NativeSelect
      aria-label={`Status of ${title}`}
      aria-busy={isPending}
      value={shown}
      onChange={(event) => change(event.target.value as ProblemStatus)}
      className={cn(
        "w-34 shrink-0",
        shown === "solved" && "[&>select]:text-success",
        className,
      )}
    >
      {problemStatuses.map((value) => (
        <NativeSelectOption key={value} value={value}>
          {statusLabels[value]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
