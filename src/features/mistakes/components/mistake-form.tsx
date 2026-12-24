"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ButtonLink } from "@/components/shared/button-link";
import { FormError, FormField } from "@/components/shared/form-field";
import { Notice } from "@/components/shared/notice";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  createMistakeAction,
  updateMistakeAction,
} from "@/features/mistakes/actions";
import {
  mistakeSchema,
  type MistakeFormValues,
} from "@/features/mistakes/schema";
import {
  mistakeCategories,
  mistakeCategoryLabels,
} from "@/features/mistakes/types";
import { ProblemField } from "@/features/problems/components/problem-field";
import type { ReferenceOption } from "@/features/problems/types";
import { useLeaveWarning } from "@/hooks/use-leave-warning";

/** An empty category lets the form start without a choice. */
export type MistakeDefaults = Omit<MistakeFormValues, "category"> & {
  category: MistakeFormValues["category"] | "";
};

type MistakeFormProps = {
  /** Left out for a new mistake. */
  mistakeId?: string;
  topics: ReferenceOption[];
  defaultValues: MistakeDefaults;
  /** Title of the problem in `defaultValues.problemId`. */
  problemTitle?: string | null;
  /** Title of a problem that was deleted. The record keeps it. */
  deletedProblemTitle?: string | null;
  /** The last day that can be chosen. */
  today: string;
};

export function MistakeForm({
  mistakeId,
  topics,
  defaultValues,
  problemTitle: initialProblemTitle = null,
  deletedProblemTitle,
  today,
}: MistakeFormProps) {
  const router = useRouter();
  const [failure, setFailure] = useState<string>();
  const [problemTitle, setProblemTitle] = useState(initialProblemTitle);
  const { register, handleSubmit, setValue, reset, formState } =
    useForm<MistakeFormValues>({
      resolver: zodResolver(mistakeSchema, undefined, { raw: true }),
      defaultValues: defaultValues as MistakeFormValues,
    });
  const { errors, isSubmitting, isDirty } = formState;
  useLeaveWarning(isDirty && !isSubmitting);

  function setProblem(problem: { id: string; title: string } | null) {
    setValue("problemId", problem?.id ?? "", { shouldDirty: true });
    setProblemTitle(problem?.title ?? null);
  }

  async function save(values: MistakeFormValues) {
    setFailure(undefined);
    const result = await (
      mistakeId
        ? updateMistakeAction({ mistakeId, mistake: values })
        : createMistakeAction(values)
    ).catch(() => null);
    if (!result?.ok) {
      setFailure(
        result?.error ??
          "The mistake was not saved. Your text is still here, so try again.",
      );
      return;
    }
    // The browser keeps this page in memory, so leave it clean for next time.
    reset(mistakeId ? values : (defaultValues as MistakeFormValues));
    if (!mistakeId) setProblemTitle(initialProblemTitle);
    toast.success(mistakeId ? "Mistake saved" : "Mistake recorded");
    router.push(
      `/preparation/mistake-journal/${mistakeId ?? result.data?.mistakeId ?? ""}`,
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(save)}
      className="max-w-3xl space-y-4"
    >
      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="mistake-category"
              label="Kind of mistake"
              error={errors.category?.message}
            >
              {(field) => (
                <NativeSelect
                  {...field}
                  {...register("category")}
                  className="w-full [&>select]:h-9"
                >
                  <NativeSelectOption value="">Choose one</NativeSelectOption>
                  {mistakeCategories.map((category) => (
                    <NativeSelectOption key={category} value={category}>
                      {mistakeCategoryLabels[category]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}
            </FormField>
            <FormField
              id="mistake-date"
              label="Date"
              error={errors.occurredOn?.message}
            >
              {(field) => (
                <Input
                  {...field}
                  {...register("occurredOn")}
                  type="date"
                  max={today}
                  className="h-9"
                />
              )}
            </FormField>
          </div>

          <FormField
            id="mistake-description"
            label="What went wrong"
            error={errors.description?.message}
          >
            {(field) => (
              <Textarea {...field} {...register("description")} rows={4} />
            )}
          </FormField>
          <FormField
            id="mistake-understanding"
            label="Correct understanding (optional)"
            hint="What you know now that you did not know then."
            error={errors.understanding?.message}
          >
            {(field) => (
              <Textarea {...field} {...register("understanding")} rows={4} />
            )}
          </FormField>
          <FormField
            id="mistake-prevention"
            label="Prevention tip (optional)"
            hint="One thing to check next time."
            error={errors.prevention?.message}
          >
            {(field) => (
              <Textarea {...field} {...register("prevention")} rows={2} />
            )}
          </FormField>

          {deletedProblemTitle && !problemTitle ? (
            <Notice>
              This mistake belongs to “{deletedProblemTitle}”, which was
              deleted. The title stays with it unless you choose another
              problem.
            </Notice>
          ) : null}
          <ProblemField
            title={problemTitle}
            removeLabel="Remove the problem from this mistake"
            onChange={setProblem}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="mistake-topic"
              label="Topic (optional)"
              hint="Without one, the topics of the problem count."
              error={errors.topicId?.message}
            >
              {(field) => (
                <NativeSelect
                  {...field}
                  {...register("topicId")}
                  className="w-full [&>select]:h-9"
                >
                  <NativeSelectOption value="">Not set</NativeSelectOption>
                  {topics.map(({ id, name }) => (
                    <NativeSelectOption key={id} value={id}>
                      {name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}
            </FormField>
            <FormField
              id="mistake-tags"
              label="Tags (optional)"
              hint="Separate tags with commas."
              error={errors.tags?.message}
            >
              {(field) => (
                <Input
                  {...field}
                  {...register("tags")}
                  autoComplete="off"
                  className="h-9"
                />
              )}
            </FormField>
          </div>
        </CardContent>
      </Card>

      {failure ? <FormError>{failure}</FormError> : null}
      <div className="flex gap-2">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting
            ? "Saving"
            : mistakeId
              ? "Save changes"
              : "Record mistake"}
        </Button>
        <ButtonLink
          href={`/preparation/mistake-journal${mistakeId ? `/${mistakeId}` : ""}`}
          variant="outline"
          size="lg"
        >
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
