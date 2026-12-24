"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, useForm, type Path } from "react-hook-form";
import { toast } from "sonner";

import { ButtonLink } from "@/components/shared/button-link";
import { FormError, FormField } from "@/components/shared/form-field";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { updateAiNoteAction } from "@/features/ai-revision/actions";
import {
  contentSchema,
  sections,
  type AiNoteContent,
  type ListField,
  type TextField,
} from "@/features/ai-revision/content";
import { useLeaveWarning } from "@/hooks/use-leave-warning";

/** Lists are edited as text, with one entry on each line. */
type FormValues = Record<TextField | ListField, string> &
  Pick<AiNoteContent, "selfAssessment">;

const parts = sections.flatMap((section) =>
  section.parts.map((part) => ({ ...part, title: section.title })),
);

const mapLists = (
  values: object,
  change: (value: unknown) => unknown,
): Record<string, unknown> => ({
  ...values,
  ...Object.fromEntries(
    parts
      .filter(({ kind }) => kind === "list" || kind === "steps")
      .map(({ field }) => [
        field,
        change((values as Record<string, unknown>)[field]),
      ]),
  ),
});

const toForm = (content: AiNoteContent) =>
  mapLists(content, (items) => (items as string[]).join("\n")) as FormValues;
const fromForm = (values: FormValues) =>
  mapLists(values, (text) => (text as string).split("\n"));

export function NoteForm({
  noteId,
  content,
}: {
  noteId: string;
  content: AiNoteContent;
}) {
  const router = useRouter();
  const [failure, setFailure] = useState<string>();
  const { register, handleSubmit, control, reset, setError, formState } =
    useForm<FormValues>({ defaultValues: toForm(content) });
  const { errors, isSubmitting, isDirty } = formState;
  const questions = useFieldArray({ control, name: "selfAssessment" });
  useLeaveWarning(isDirty && !isSubmitting);

  async function save(values: FormValues) {
    setFailure(undefined);
    const parsed = contentSchema.safeParse(fromForm(values));
    if (!parsed.success) {
      parsed.error.issues.forEach(({ path, message }, index) =>
        setError(
          path.join(".") as Path<FormValues>,
          { message },
          { shouldFocus: index === 0 },
        ),
      );
      setFailure("Some parts need a change. They are marked above.");
      return;
    }
    const result = await updateAiNoteAction({
      noteId,
      content: parsed.data,
    }).catch(() => null);
    if (!result?.ok) {
      setFailure(
        result?.error ??
          "The notes were not saved. Your text is still here, so try again.",
      );
      return;
    }
    // The browser keeps this page in memory, so leave it clean for next time.
    reset(toForm(parsed.data));
    toast.success("AI notes changed");
    router.push(`/ai-studio/${noteId}`);
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(save)}
      className="max-w-3xl space-y-4"
    >
      <SectionCard
        title="Notes"
        description="In lists, write one entry on each line. Put code between backticks."
      >
        <div className="space-y-4">
          {parts.map((part) =>
            part.kind === "questions" ? null : (
              <FormField
                key={part.field}
                id={`ai-note-${part.field}`}
                label={
                  part.label
                    ? `${part.title}: ${part.label.toLowerCase()}`
                    : part.title
                }
                error={errors[part.field]?.message}
              >
                {(field) => (
                  <Textarea
                    {...field}
                    {...register(part.field)}
                    rows={part.kind === "text" ? 3 : 5}
                  />
                )}
              </FormField>
            ),
          )}
        </div>
      </SectionCard>
      <SectionCard
        title="Self-assessment"
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => questions.append({ question: "", answer: "" })}
          >
            <Plus aria-hidden="true" />
            Add question
          </Button>
        }
      >
        <div className="space-y-4">
          {questions.fields.map((item, index) => {
            const problems = errors.selfAssessment?.[index];
            return (
              <div
                key={item.id}
                role="group"
                aria-label={`Question ${index + 1}`}
                className="space-y-3 rounded-lg border p-3"
              >
                <FormField
                  id={`ai-question-${index}`}
                  label={`Question ${index + 1}`}
                  error={problems?.question?.message}
                >
                  {(field) => (
                    <Textarea
                      {...field}
                      {...register(`selfAssessment.${index}.question`)}
                      rows={2}
                    />
                  )}
                </FormField>
                <FormField
                  id={`ai-answer-${index}`}
                  label={`Answer ${index + 1}`}
                  error={problems?.answer?.message}
                >
                  {(field) => (
                    <Textarea
                      {...field}
                      {...register(`selfAssessment.${index}.answer`)}
                      rows={3}
                    />
                  )}
                </FormField>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove question ${index + 1}`}
                  onClick={() => questions.remove(index)}
                >
                  <Trash2 aria-hidden="true" />
                  Remove
                </Button>
              </div>
            );
          })}
          {errors.selfAssessment?.message ? (
            <FormError>{errors.selfAssessment.message}</FormError>
          ) : null}
        </div>
      </SectionCard>
      {failure ? <FormError>{failure}</FormError> : null}
      <div className="flex gap-2">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? "Saving" : "Save changes"}
        </Button>
        <ButtonLink href={`/ai-studio/${noteId}`} variant="outline" size="lg">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
