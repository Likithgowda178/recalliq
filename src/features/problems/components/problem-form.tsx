"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useForm,
  useWatch,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form";
import { toast } from "sonner";

import { ButtonLink } from "@/components/shared/button-link";
import {
  FieldError,
  FormError,
  FormField,
} from "@/components/shared/form-field";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  createProblemAction,
  updateProblemAction,
  updateTrackingAction,
} from "@/features/problems/actions";
import { detectPlatform } from "@/features/problems/problem-url";
import {
  problemSchema,
  trackingSchema,
  type ProblemFormValues,
} from "@/features/problems/schema";
import type { SimilarProblem } from "@/features/problems/service";
import {
  difficulties,
  difficultyLabels,
  platformLabels,
  platforms,
  problemStatuses,
  solveMethodLabels,
  solveMethods,
  statusLabels,
  type ReferenceOption,
} from "@/features/problems/types";

export const emptyProblem: ProblemFormValues = {
  title: "",
  url: "",
  platform: "leetcode",
  difficulty: "easy",
  topicIds: [],
  status: "not_started",
  solvedOn: "",
  reviseOn: "",
  solvedHow: "",
  attempts: "",
  patternId: "",
  timeComplexity: "",
  spaceComplexity: "",
  remarks: "",
};

type ProblemFormProps = {
  topics: ReferenceOption[];
  patterns: ReferenceOption[];
  /**
   * "tracking" is for catalogue problems, whose title and link are shared and
   * cannot be edited.
   */
  mode: { kind: "create" } | { kind: "edit" | "tracking"; problemId: string };
  defaultValues?: ProblemFormValues;
};

export function ProblemForm({
  topics,
  patterns,
  mode,
  defaultValues = emptyProblem,
}: ProblemFormProps) {
  const router = useRouter();
  const topicsErrorId = useId();
  const [failure, setFailure] = useState<string>();
  const [similar, setSimilar] = useState<{
    exact: boolean;
    problem: SimilarProblem;
  }>();
  const { register, handleSubmit, control, setValue, reset, formState } =
    useForm<ProblemFormValues>({
      resolver:
        mode.kind === "tracking"
          ? // Only the fields this form shows are checked.
            async (values, context, options) => {
              const result = await zodResolver(trackingSchema)(
                values,
                context,
                options as never,
              );
              return Object.keys(result.errors).length
                ? { values: {}, errors: result.errors as FieldErrors }
                : { values, errors: {} };
            }
          : zodResolver(problemSchema, undefined, { raw: true }),
      defaultValues,
    });
  const { errors, isSubmitting } = formState;
  const status = useWatch({ control, name: "status" });

  async function save(values: ProblemFormValues, allowSimilar = false) {
    setFailure(undefined);
    setSimilar(undefined);

    let problemId: string;
    if (mode.kind === "create") {
      const result = await createProblemAction({
        problem: values,
        allowSimilar,
      }).catch(() => null);
      if (!result?.ok) return fail(result?.error);
      if (result.data.kind === "duplicate") {
        setSimilar(result.data);
        return;
      }
      problemId = result.data.problemId;
    } else {
      problemId = mode.problemId;
      const result = await (
        mode.kind === "edit"
          ? updateProblemAction({ problemId, problem: values })
          : updateTrackingAction({ problemId, tracking: values })
      ).catch(() => null);
      if (!result?.ok) return fail(result?.error);
    }

    // The browser keeps this page in memory, so leave it clean for next time.
    reset(mode.kind === "create" ? defaultValues : values);
    toast.success(mode.kind === "create" ? "Problem added" : "Problem saved");
    router.push(`/problems/${problemId}`);
  }

  function fail(message = "The problem was not saved. Try again.") {
    setFailure(message);
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => save(values))}
      className="max-w-3xl space-y-4"
    >
      {mode.kind === "tracking" ? null : (
        <SectionCard title="Problem">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="problem-title"
              label="Title"
              error={errors.title?.message}
              className="sm:col-span-2"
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
            <FormField
              id="problem-url"
              label="Link (optional)"
              hint="A known site sets the platform for you."
              error={errors.url?.message}
              className="sm:col-span-2"
            >
              {(field) => (
                <Input
                  {...field}
                  {...register("url", {
                    onChange: (event) => {
                      const platform = detectPlatform(event.target.value);
                      if (platform) {
                        setValue("platform", platform, {
                          shouldValidate: formState.isSubmitted,
                        });
                      }
                    },
                  })}
                  type="url"
                  autoComplete="off"
                  placeholder="https://"
                  className="h-9"
                />
              )}
            </FormField>
            <SelectField
              id="problem-platform"
              label="Platform"
              name="platform"
              register={register}
              error={errors.platform?.message}
            >
              {platforms.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {platformLabels[value]}
                </NativeSelectOption>
              ))}
            </SelectField>
            <SelectField
              id="problem-difficulty"
              label="Difficulty"
              name="difficulty"
              register={register}
              error={errors.difficulty?.message}
            >
              {difficulties.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {difficultyLabels[value]}
                </NativeSelectOption>
              ))}
            </SelectField>
            <fieldset
              className="sm:col-span-2"
              aria-describedby={errors.topicIds ? topicsErrorId : undefined}
            >
              <legend className="mb-2 text-sm leading-none font-medium">
                Topics
              </legend>
              <div className="flex flex-wrap gap-2">
                {topics.map(({ id, name }) => (
                  <label
                    key={id}
                    className="cursor-pointer rounded-full border px-3 py-1.5 text-sm transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
                  >
                    <input
                      type="checkbox"
                      value={id}
                      {...register("topicIds")}
                      className="sr-only"
                    />
                    {name}
                  </label>
                ))}
              </div>
              {errors.topicIds ? (
                <div className="mt-1.5">
                  <FieldError id={topicsErrorId}>
                    {errors.topicIds.message}
                  </FieldError>
                </div>
              ) : null}
            </fieldset>
          </div>
        </SectionCard>
      )}

      <SectionCard
        title="Your progress"
        description="Only you can see this part."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            id="problem-status"
            label="Status"
            name="status"
            register={register}
            error={errors.status?.message}
          >
            {problemStatuses.map((value) => (
              <NativeSelectOption key={value} value={value}>
                {statusLabels[value]}
              </NativeSelectOption>
            ))}
          </SelectField>
          <SelectField
            id="problem-pattern"
            label="Primary pattern (optional)"
            name="patternId"
            register={register}
            error={errors.patternId?.message}
          >
            <NativeSelectOption value="">Not set</NativeSelectOption>
            {patterns.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </SelectField>
          {status === "solved" ? (
            <>
              <SelectField
                id="problem-solved-how"
                label="How you solved it (optional)"
                hint="Used for your mastery and readiness scores."
                name="solvedHow"
                register={register}
                error={errors.solvedHow?.message}
              >
                <NativeSelectOption value="">Not set</NativeSelectOption>
                {solveMethods.map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    {solveMethodLabels[value]}
                  </NativeSelectOption>
                ))}
              </SelectField>
              <FormField
                id="problem-attempts"
                label="Attempts (optional)"
                hint="How many tries it took."
                error={errors.attempts?.message}
              >
                {(field) => (
                  <Input
                    {...field}
                    {...register("attempts")}
                    inputMode="numeric"
                    autoComplete="off"
                    className="h-9"
                  />
                )}
              </FormField>
              <FormField
                id="problem-solved-on"
                label="Date solved"
                hint="Left empty, today is used."
                error={errors.solvedOn?.message}
              >
                {(field) => (
                  <Input
                    {...field}
                    {...register("solvedOn")}
                    type="date"
                    className="h-9"
                  />
                )}
              </FormField>
              <FormField
                id="problem-revise-on"
                label="Revise on (optional)"
                hint={
                  defaultValues.status === "solved"
                    ? "Left empty, the problem is not revised."
                    : "Left empty, a first date is set for you."
                }
                error={errors.reviseOn?.message}
              >
                {(field) => (
                  <Input
                    {...field}
                    {...register("reviseOn")}
                    type="date"
                    className="h-9"
                  />
                )}
              </FormField>
            </>
          ) : null}
          <FormField
            id="problem-time"
            label="Time complexity (optional)"
            error={errors.timeComplexity?.message}
          >
            {(field) => (
              <Input
                {...field}
                {...register("timeComplexity")}
                autoComplete="off"
                placeholder="O(n log n)"
                className="h-9"
              />
            )}
          </FormField>
          <FormField
            id="problem-space"
            label="Space complexity (optional)"
            error={errors.spaceComplexity?.message}
          >
            {(field) => (
              <Input
                {...field}
                {...register("spaceComplexity")}
                autoComplete="off"
                placeholder="O(1)"
                className="h-9"
              />
            )}
          </FormField>
          <FormField
            id="problem-remarks"
            label="Personal remarks (optional)"
            hint="A line or two. Longer thoughts fit better in a note."
            error={errors.remarks?.message}
            className="sm:col-span-2"
          >
            {(field) => (
              <Textarea {...field} {...register("remarks")} rows={4} />
            )}
          </FormField>
        </div>
      </SectionCard>

      {failure ? <FormError>{failure}</FormError> : null}
      {similar ? (
        <SimilarNotice
          {...similar}
          onAddAnyway={handleSubmit((values) => save(values, true))}
        />
      ) : null}

      <div className="flex gap-2">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting
            ? "Saving"
            : mode.kind === "create"
              ? "Add problem"
              : "Save changes"}
        </Button>
        <ButtonLink
          href={
            mode.kind === "create" ? "/problems" : `/problems/${mode.problemId}`
          }
          variant="outline"
          size="lg"
        >
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}

function SimilarNotice({
  exact,
  problem,
  onAddAnyway,
}: {
  exact: boolean;
  problem: SimilarProblem;
  onAddAnyway: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-warning/40 bg-warning/10 px-3 py-2.5 text-sm"
    >
      <p>
        {exact
          ? "This link is already in your list: "
          : problem.isTracked
            ? "Your list already has a problem with this title: "
            : "The catalogue already has a problem with this title: "}
        <Link
          href={`/problems/${problem.id}`}
          className="font-medium text-primary underline underline-offset-4"
        >
          {problem.title}
        </Link>
      </p>
      {exact ? null : (
        <Button
          variant="outline"
          className="mt-2.5"
          onClick={() => onAddAnyway()}
        >
          Add as a separate problem
        </Button>
      )}
    </div>
  );
}

type SelectFieldProps = {
  id: string;
  label: string;
  hint?: string;
  name: "platform" | "difficulty" | "status" | "patternId" | "solvedHow";
  register: UseFormRegister<ProblemFormValues>;
  error?: string;
  children: ReactNode;
};

function SelectField({ name, register, children, ...field }: SelectFieldProps) {
  return (
    <FormField {...field}>
      {(control) => (
        <NativeSelect
          {...control}
          {...register(name)}
          className="w-full [&>select]:h-9"
        >
          {children}
        </NativeSelect>
      )}
    </FormField>
  );
}
