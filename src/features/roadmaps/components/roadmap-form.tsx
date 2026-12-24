"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { ProblemPicker } from "@/features/problems/components/problem-picker";
import {
  createRoadmapAction,
  updateRoadmapAction,
} from "@/features/roadmaps/actions";
import { roadmapSchema } from "@/features/roadmaps/schema";
import { useLeaveWarning } from "@/hooks/use-leave-warning";

type DraftSection = {
  key: string;
  title: string;
  problems: { id: string; title: string }[];
};

export type RoadmapDraft = {
  title: string;
  description: string;
  sections: DraftSection[];
};

export const emptyRoadmap: RoadmapDraft = {
  title: "",
  description: "",
  sections: [{ key: "first", title: "", problems: [] }],
};

function move<Item>(items: Item[], from: number, to: number) {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

type RoadmapFormProps = {
  /** Left out for a new roadmap. */
  roadmapId?: string;
  defaultValues?: RoadmapDraft;
};

export function RoadmapForm({
  roadmapId,
  defaultValues = emptyRoadmap,
}: RoadmapFormProps) {
  const router = useRouter();
  const [initial] = useState(defaultValues);
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  useLeaveWarning(draft !== initial && !isSaving);

  const { sections } = draft;
  const usedIds = new Set(
    sections.flatMap(({ problems }) => problems.map(({ id }) => id)),
  );

  function setSections(next: DraftSection[]) {
    setDraft({ ...draft, sections: next });
  }

  function changeSection(index: number, changes: Partial<DraftSection>) {
    setSections(
      sections.map((section, position) =>
        position === index ? { ...section, ...changes } : section,
      ),
    );
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const roadmap = {
      title: draft.title,
      description: draft.description,
      sections: sections.map(({ title, problems }) => ({
        title,
        problemIds: problems.map(({ id }) => id),
      })),
    };

    const checked = roadmapSchema.safeParse(roadmap);
    if (!checked.success) {
      setErrors(
        Object.fromEntries(
          checked.error.issues.map(({ path, message }) => [
            path.join("."),
            message,
          ]),
        ),
      );
      // The fields are marked invalid once React has rendered the errors.
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(),
      );
      return;
    }

    setErrors({});
    setFailure(undefined);
    setIsSaving(true);
    const result = await (
      roadmapId
        ? updateRoadmapAction({ roadmapId, roadmap })
        : createRoadmapAction(roadmap)
    ).catch(() => null);
    setIsSaving(false);
    if (!result?.ok) {
      setFailure(result?.error ?? "The roadmap was not saved. Try again.");
      return;
    }
    // The browser keeps this page in memory, so leave it clean for next time.
    if (!roadmapId) setDraft(initial);
    toast.success(roadmapId ? "Roadmap saved" : "Roadmap created");
    router.push(`/roadmaps/${roadmapId ?? result.data?.roadmapId ?? ""}`);
  }

  return (
    <form noValidate onSubmit={save} className="max-w-3xl space-y-4">
      <SectionCard title="About">
        <div className="space-y-4">
          <FormField id="roadmap-title" label="Name" error={errors.title}>
            {(field) => (
              <Input
                {...field}
                value={draft.title}
                onChange={(event) =>
                  setDraft({ ...draft, title: event.target.value })
                }
                autoComplete="off"
                className="h-9"
              />
            )}
          </FormField>
          <FormField
            id="roadmap-description"
            label="Description (optional)"
            error={errors.description}
          >
            {(field) => (
              <Textarea
                {...field}
                value={draft.description}
                onChange={(event) =>
                  setDraft({ ...draft, description: event.target.value })
                }
                rows={2}
              />
            )}
          </FormField>
        </div>
      </SectionCard>

      {sections.map((section, index) => {
        const name = section.title.trim() || `topic ${index + 1}`;
        return (
          <SectionCard
            key={section.key}
            title={`Topic ${index + 1}`}
            action={
              <div className="flex">
                <IconButton
                  icon={ArrowUp}
                  label={`Move ${name} up`}
                  disabled={index === 0}
                  onClick={() => setSections(move(sections, index, index - 1))}
                />
                <IconButton
                  icon={ArrowDown}
                  label={`Move ${name} down`}
                  disabled={index === sections.length - 1}
                  onClick={() => setSections(move(sections, index, index + 1))}
                />
                <IconButton
                  icon={X}
                  label={`Remove ${name}`}
                  disabled={sections.length === 1}
                  onClick={() =>
                    setSections(
                      sections.filter((_, position) => position !== index),
                    )
                  }
                />
              </div>
            }
          >
            <div className="space-y-4">
              <FormField
                id={`section-${section.key}`}
                label="Topic name"
                error={errors[`sections.${index}.title`]}
              >
                {(field) => (
                  <Input
                    {...field}
                    value={section.title}
                    onChange={(event) =>
                      changeSection(index, { title: event.target.value })
                    }
                    autoComplete="off"
                    className="h-9"
                  />
                )}
              </FormField>
              {section.problems.length ? (
                <ol
                  aria-label={`Problems in ${name}`}
                  className="divide-y rounded-lg border"
                >
                  {section.problems.map((problem, position) => (
                    <li
                      key={problem.id}
                      className="flex items-center gap-1 py-1 pr-1 pl-3"
                    >
                      <span className="min-w-0 flex-1 break-words">
                        {problem.title}
                      </span>
                      <IconButton
                        icon={ArrowUp}
                        label={`Move ${problem.title} up`}
                        disabled={position === 0}
                        onClick={() =>
                          changeSection(index, {
                            problems: move(
                              section.problems,
                              position,
                              position - 1,
                            ),
                          })
                        }
                      />
                      <IconButton
                        icon={ArrowDown}
                        label={`Move ${problem.title} down`}
                        disabled={position === section.problems.length - 1}
                        onClick={() =>
                          changeSection(index, {
                            problems: move(
                              section.problems,
                              position,
                              position + 1,
                            ),
                          })
                        }
                      />
                      <IconButton
                        icon={X}
                        label={`Remove ${problem.title}`}
                        onClick={() =>
                          changeSection(index, {
                            problems: section.problems.filter(
                              ({ id }) => id !== problem.id,
                            ),
                          })
                        }
                      />
                    </li>
                  ))}
                </ol>
              ) : null}
              <ProblemPicker
                label={`Add a problem to ${name}`}
                excludeIds={usedIds}
                onPick={({ id, title }) =>
                  changeSection(index, {
                    problems: [...section.problems, { id, title }],
                  })
                }
              />
            </div>
          </SectionCard>
        );
      })}

      <Button
        variant="outline"
        size="lg"
        onClick={() =>
          setSections([
            ...sections,
            { key: crypto.randomUUID(), title: "", problems: [] },
          ])
        }
      >
        <Plus aria-hidden="true" />
        Add topic
      </Button>
      {errors.sections ? <FieldError>{errors.sections}</FieldError> : null}

      {failure ? <FormError>{failure}</FormError> : null}
      <div className="flex gap-2 border-t pt-4">
        <Button type="submit" size="lg" disabled={isSaving}>
          {isSaving ? "Saving" : roadmapId ? "Save changes" : "Create roadmap"}
        </Button>
        <ButtonLink
          href={roadmapId ? `/roadmaps/${roadmapId}` : "/roadmaps"}
          variant="outline"
          size="lg"
        >
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}

function IconButton({
  icon: Icon,
  label,
  disabled,
  onClick,
}: {
  icon: typeof X;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}
