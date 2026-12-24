"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { setSolveMethodAction } from "@/features/problems/actions";
import {
  solveMethodLabels,
  solveMethods,
  type SolveMethod,
} from "@/features/problems/types";

type SolveMethodSelectProps = {
  problemId: string;
  title: string;
  solvedHow: SolveMethod | null;
};

/** Saves as soon as an answer is chosen. */
export function SolveMethodSelect({
  problemId,
  title,
  solvedHow,
}: SolveMethodSelectProps) {
  const [isPending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(solvedHow ?? "");

  function change(next: SolveMethod | "") {
    startTransition(async () => {
      setShown(next);
      const result = await setSolveMethodAction({
        problemId,
        solvedHow: next,
      }).catch(() => null);
      if (!result?.ok) {
        toast.error(result?.error ?? "The answer was not saved. Try again.");
      }
    });
  }

  return (
    <NativeSelect
      aria-label={`How you solved ${title}`}
      aria-busy={isPending}
      value={shown}
      onChange={(event) => change(event.target.value as SolveMethod | "")}
      className="w-40"
    >
      <NativeSelectOption value="">Not set</NativeSelectOption>
      {solveMethods.map((value) => (
        <NativeSelectOption key={value} value={value}>
          {solveMethodLabels[value]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
