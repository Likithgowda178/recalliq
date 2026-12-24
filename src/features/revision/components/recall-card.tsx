"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Eye } from "lucide-react";
import { toast } from "sonner";

import { ButtonLink } from "@/components/shared/button-link";
import { DetailList } from "@/components/shared/detail-list";
import { FormError, FormField } from "@/components/shared/form-field";
import { Markdown } from "@/components/shared/markdown";
import { ProgressMeter } from "@/components/shared/progress-meter";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { TextList } from "@/features/ai-revision/components/note-content";
import { MistakeItems } from "@/features/mistakes/components/mistake-items";
import { DifficultyBadge } from "@/features/problems/components/problem-badges";
import { platformLabels } from "@/features/problems/types";
import {
  completeRevisionAction,
  getAnswersAction,
} from "@/features/revision/actions";
import { confidenceIcons } from "@/features/revision/components/confidence-badge";
import type { Answers, Recall } from "@/features/revision/service";
import {
  confidenceDescriptions,
  confidenceLabels,
  confidenceRatings,
  type Confidence,
} from "@/features/revision/types";
import { formatDay } from "@/lib/utils/dates";

type RecallCardProps = {
  recall: Recall;
  doneToday: number;
  /** For example "Due today". */
  dueText: string;
};

const inDays = (days: number) => (days === 1 ? "tomorrow" : `in ${days} days`);

export function RecallCard({ recall, doneToday, dueText }: RecallCardProps) {
  const { problem, remaining, skipTo, intervals } = recall;
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers>();
  const [failure, setFailure] = useState<string>();
  const [isRevealing, startReveal] = useTransition();
  const [isSaving, startSave] = useTransition();

  function reveal() {
    startReveal(async () => {
      const result = await getAnswersAction(problem.id).catch(() => null);
      if (result?.ok) {
        setAnswers(result.data);
        setFailure(undefined);
      } else {
        setFailure(result?.error ?? "Your notes did not load. Try again.");
      }
    });
  }

  function rate(confidence: Confidence) {
    startSave(async () => {
      setFailure(undefined);
      const result = await completeRevisionAction({
        problemId: problem.id,
        dueOn: problem.reviseOn,
        confidence,
      }).catch(() => null);
      if (!result?.ok) {
        setFailure(result?.error ?? "The revision was not saved. Try again.");
        return;
      }
      const { saved, nextOn } = result.data;
      toast.success(
        saved
          ? `Saved. Next revision on ${formatDay(nextOn)}`
          : `Already saved. The next revision is on ${formatDay(nextOn)}`,
      );
      // Without a problem in the address, the page shows the next one due.
      router.replace("/revision/recall");
    });
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-4">
        <SectionCard
          title={problem.title}
          description={dueText}
          action={<DifficultyBadge difficulty={problem.difficulty} />}
        >
          <div className="space-y-4">
            {problem.url ? (
              <a
                href={problem.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
                Open on {platformLabels[problem.platform]}
              </a>
            ) : null}
            <FormField
              id="recall-attempt"
              label="Your approach (optional)"
              hint="Only for thinking it through. It is not saved."
            >
              {(field) => (
                <Textarea
                  {...field}
                  rows={5}
                  placeholder="Which pattern fits? What are the steps, and what do they cost?"
                />
              )}
            </FormField>
          </div>
        </SectionCard>
        {answers ? (
          <SavedAnswers answers={answers} problemId={problem.id} />
        ) : (
          <SectionCard
            title="Your saved solution"
            description="Topics, pattern, complexity, remarks and notes. Try the problem first."
          >
            <Button
              variant="outline"
              size="lg"
              onClick={reveal}
              disabled={isRevealing}
            >
              <Eye aria-hidden="true" />
              {isRevealing ? "Loading" : "Show my notes"}
            </Button>
          </SectionCard>
        )}
      </div>
      <div className="grid gap-4">
        <SectionCard
          title="How did it go?"
          description="Your answer sets the next date."
        >
          <div className="grid gap-2" aria-busy={isSaving}>
            {confidenceRatings.map((rating) => {
              const Icon = confidenceIcons[rating];
              return (
                <button
                  key={rating}
                  type="button"
                  disabled={isSaving}
                  onClick={() => rate(rating)}
                  className="flex gap-3 rounded-lg border p-3 text-left text-sm transition-colors outline-none hover:border-primary hover:bg-primary/5 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                >
                  <Icon
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block font-medium">
                      {confidenceLabels[rating]}
                    </span>
                    <span className="block text-muted-foreground">
                      {confidenceDescriptions[rating]} Again{" "}
                      {inDays(intervals[rating])}.
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {failure ? (
            <div className="mt-3">
              <FormError>{failure}</FormError>
            </div>
          ) : null}
        </SectionCard>
        <SectionCard
          title="Today"
          action={
            skipTo ? (
              <ButtonLink
                href={`/revision/recall?problem=${skipTo}`}
                variant="link"
                size="sm"
              >
                Skip for now
              </ButtonLink>
            ) : null
          }
        >
          <ProgressMeter
            label="Revisions done"
            value={doneToday}
            max={doneToday + remaining}
          />
        </SectionCard>
      </div>
    </div>
  );
}

function SavedAnswers({
  answers,
  problemId,
}: {
  answers: Answers;
  problemId: string;
}) {
  return (
    <SectionCard
      title="Your saved solution"
      action={
        <ButtonLink
          href={`/preparation/mistake-journal/new?problem=${problemId}`}
          variant="link"
          size="sm"
        >
          Record a mistake
        </ButtonLink>
      }
    >
      <div className="space-y-6">
        <DetailList
          items={[
            { label: "Topics", value: answers.topics.join(", ") },
            { label: "Primary pattern", value: answers.patternName },
            { label: "Time complexity", value: answers.timeComplexity },
            { label: "Space complexity", value: answers.spaceComplexity },
          ]}
        />
        {answers.remarks ? (
          <section>
            <h3 className="mb-1 font-medium">Your remarks</h3>
            <p className="break-words whitespace-pre-wrap">{answers.remarks}</p>
          </section>
        ) : null}
        {answers.mistakes.length ? (
          <section>
            <h3 className="mb-1 font-medium">Mistakes you made here</h3>
            <MistakeItems mistakes={answers.mistakes} />
          </section>
        ) : null}
        {answers.notes.map((note) => (
          <section key={note.id}>
            <h3 className="mb-1 font-medium">{note.title}</h3>
            {note.content.trim() ? (
              <Markdown>{note.content}</Markdown>
            ) : (
              <p className="text-muted-foreground">This note is empty.</p>
            )}
          </section>
        ))}
        {answers.aiNote ? (
          <section className="rounded-lg border p-3">
            <h3 className="mb-1 font-medium">AI quick revision summary</h3>
            <TextList items={answers.aiNote.quickRevision} />
            <ButtonLink
              href={`/ai-studio/${answers.aiNote.id}`}
              variant="link"
              size="sm"
              className="mt-1 px-0"
            >
              Open the AI notes
            </ButtonLink>
          </section>
        ) : null}
        {!answers.remarks && answers.notes.length === 0 ? (
          <p className="text-muted-foreground">
            You have not written remarks or notes for this problem.
          </p>
        ) : null}
      </div>
    </SectionCard>
  );
}
