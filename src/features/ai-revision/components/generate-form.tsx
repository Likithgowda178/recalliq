"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Sparkles } from "lucide-react";
import { useForm } from "react-hook-form";

import { FormError, FormField } from "@/components/shared/form-field";
import { Notice } from "@/components/shared/notice";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { generateAiNoteAction } from "@/features/ai-revision/actions";
import { generateSchema } from "@/features/ai-revision/schema";
import { ProblemPicker } from "@/features/problems/components/problem-picker";
import type { z } from "zod";

type GenerateValues = z.input<typeof generateSchema>;

/** Chooses the problem by putting it in the address. */
export function ChooseProblem() {
  const router = useRouter();
  return (
    <ProblemPicker
      label="Find a problem by title"
      onPick={({ id }) => router.push(`/ai-studio/new?problem=${id}`)}
    />
  );
}

type GenerateFormProps = {
  problemId: string;
  /** Whether there are remarks or personal notes to send along. */
  hasObservations: boolean;
  isTracked: boolean;
  hasDraft: boolean;
  hasSaved: boolean;
  /** Why no note can be generated now. */
  blocked: string | null;
  isRunning: boolean;
  /** The company that runs the model and receives what is entered. */
  recipient: string;
};

export function GenerateForm({
  problemId,
  hasObservations,
  isTracked,
  hasDraft,
  hasSaved,
  blocked,
  isRunning,
  recipient,
}: GenerateFormProps) {
  const [failure, setFailure] = useState<string>();
  const { register, handleSubmit, formState } = useForm<GenerateValues>({
    resolver: zodResolver(generateSchema),
    defaultValues: {
      problemId,
      statement: "",
      constraints: "",
      approach: "",
      includeObservations: false,
    },
  });
  const { errors, isSubmitting } = formState;

  async function generate(values: GenerateValues) {
    setFailure(undefined);
    const result = await generateAiNoteAction(values).catch(() => null);
    if (!result?.ok) {
      setFailure(
        result?.error ?? "Generating did not start. Check your connection.",
      );
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(generate)} className="space-y-4">
      <Card>
        <CardContent className="space-y-4">
          <FormField
            id="ai-statement"
            label="Problem statement (optional)"
            hint="Paste it for more accurate notes. It is used once and not saved."
            error={errors.statement?.message}
          >
            {(field) => (
              <Textarea {...field} {...register("statement")} rows={6} />
            )}
          </FormField>
          <FormField
            id="ai-constraints"
            label="Constraints (optional)"
            hint="Without them, the notes will not state any limits on the input."
            error={errors.constraints?.message}
          >
            {(field) => (
              <Textarea {...field} {...register("constraints")} rows={3} />
            )}
          </FormField>
          <FormField
            id="ai-approach"
            label="Your approach (optional)"
            hint="The AI checks it and points out mistakes."
            error={errors.approach?.message}
          >
            {(field) => (
              <Textarea {...field} {...register("approach")} rows={4} />
            )}
          </FormField>
          {hasObservations ? (
            <label className="flex w-fit cursor-pointer items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                {...register("includeObservations")}
                className="mt-0.5 size-4 shrink-0 accent-primary"
              />
              Also send my remarks and personal notes on this problem. They are
              only read, never changed.
            </label>
          ) : null}
          <Notice>
            The problem details and what you enter here are sent to {recipient}.
            Do not include anything private.
          </Notice>
        </CardContent>
      </Card>

      {hasSaved ? (
        <p className="text-sm text-muted-foreground">
          Your saved AI notes stay as they are until you approve the new ones.
        </p>
      ) : null}
      {hasDraft ? (
        <p className="text-sm text-muted-foreground">
          The draft you have not saved yet will be replaced.
        </p>
      ) : null}
      {!isTracked ? (
        <p className="text-sm text-muted-foreground">
          This also adds the problem to your list as Not started.
        </p>
      ) : null}
      {blocked && !isRunning ? <Notice>{blocked}</Notice> : null}
      {failure ? <FormError>{failure}</FormError> : null}
      <Button
        type="submit"
        size="lg"
        disabled={isSubmitting || isRunning || blocked !== null}
      >
        <Sparkles aria-hidden="true" />
        {isRunning
          ? "Generating"
          : isSubmitting
            ? "Starting"
            : "Generate AI Revision Notes"}
      </Button>
    </form>
  );
}
