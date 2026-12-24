"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { ButtonLink } from "@/components/shared/button-link";
import { FormError, FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { createNoteAction, updateNoteAction } from "@/features/notes/actions";
import { MarkdownEditor } from "@/features/notes/components/markdown-editor";
import { noteSchema, type NoteFormValues } from "@/features/notes/schema";
import { ProblemPicker } from "@/features/problems/components/problem-picker";
import type { ReferenceOption } from "@/features/problems/types";
import { useLeaveWarning } from "@/hooks/use-leave-warning";

type NoteFormProps = {
  /** Left out for a new note. */
  noteId?: string;
  topics: ReferenceOption[];
  defaultValues: NoteFormValues;
  /** Title of the problem in `defaultValues.problemId`. */
  problemTitle?: string | null;
};

export function NoteForm({
  noteId,
  topics,
  defaultValues,
  problemTitle: initialProblemTitle = null,
}: NoteFormProps) {
  const router = useRouter();
  const [failure, setFailure] = useState<string>();
  const [problemTitle, setProblemTitle] = useState(initialProblemTitle);
  const { register, handleSubmit, control, setValue, reset, formState } =
    useForm<NoteFormValues>({
      resolver: zodResolver(noteSchema, undefined, { raw: true }),
      defaultValues,
    });
  const { errors, isSubmitting, isDirty } = formState;
  useLeaveWarning(isDirty && !isSubmitting);

  function setProblem(problem: { id: string; title: string } | null) {
    setValue("problemId", problem?.id ?? "", { shouldDirty: true });
    setProblemTitle(problem?.title ?? null);
  }

  async function save(values: NoteFormValues) {
    setFailure(undefined);
    const result = await (
      noteId
        ? updateNoteAction({ noteId, note: values })
        : createNoteAction(values)
    ).catch(() => null);
    if (!result?.ok) {
      setFailure(
        result?.error ??
          "The note was not saved. Your text is still here, so try again.",
      );
      return;
    }
    // The browser keeps this page in memory, so leave it clean for next time.
    reset(noteId ? values : defaultValues);
    if (!noteId) setProblemTitle(initialProblemTitle);
    toast.success(noteId ? "Note saved" : "Note created");
    router.push(`/notes/${noteId ?? result.data?.noteId ?? ""}`);
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(save)}
      className="max-w-3xl space-y-4"
    >
      <Card>
        <CardContent className="space-y-4">
          <FormField
            id="note-title"
            label="Title"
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

          <Controller
            control={control}
            name="content"
            render={({ field: { value, onChange } }) => (
              <FormField
                id="note-content"
                label="Note"
                hint="Markdown works here, including code blocks and tables."
                error={errors.content?.message}
              >
                {(field) => (
                  <MarkdownEditor
                    {...field}
                    value={value}
                    onValueChange={onChange}
                  />
                )}
              </FormField>
            )}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="note-topic"
              label="Topic (optional)"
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
              id="note-tags"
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

          <fieldset>
            <legend className="mb-1.5 text-sm leading-none font-medium">
              Problem (optional)
            </legend>
            {problemTitle ? (
              <div className="flex items-center gap-2 rounded-lg border py-1 pr-1 pl-3">
                <span className="min-w-0 flex-1 text-sm break-words">
                  {problemTitle}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Remove the problem from this note"
                  onClick={() => setProblem(null)}
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
            ) : (
              <ProblemPicker label="Find a problem" onPick={setProblem} />
            )}
          </fieldset>

          <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              {...register("isFavorite")}
              className="size-4 accent-primary"
            />
            Mark as favourite
          </label>
        </CardContent>
      </Card>

      {failure ? <FormError>{failure}</FormError> : null}
      <div className="flex gap-2">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? "Saving" : noteId ? "Save changes" : "Create note"}
        </Button>
        <ButtonLink
          href={noteId ? `/notes/${noteId}` : "/notes"}
          variant="outline"
          size="lg"
        >
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
