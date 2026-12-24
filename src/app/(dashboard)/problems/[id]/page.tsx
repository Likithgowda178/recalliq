import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Brain,
  ExternalLink,
  NotebookPen,
  NotebookText,
  Pencil,
} from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { DeleteButton } from "@/components/shared/delete-button";
import { DetailList } from "@/components/shared/detail-list";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { ProblemAiNotes } from "@/features/ai-revision/components/problem-ai-notes";
import { listVersions } from "@/features/ai-revision/service";
import { RecommendationLinks } from "@/features/intelligence/components/recommendation-items";
import { getRecommendations } from "@/features/intelligence/service";
import { MistakeItems } from "@/features/mistakes/components/mistake-items";
import { listMistakes } from "@/features/mistakes/service";
import { listNotes } from "@/features/notes/service";
import { deleteProblemAction } from "@/features/problems/actions";
import { DifficultyBadge } from "@/features/problems/components/problem-badges";
import { SolveMethodSelect } from "@/features/problems/components/solve-method-select";
import { StatusSelect } from "@/features/problems/components/status-select";
import { getProblem } from "@/features/problems/service";
import { platformLabels } from "@/features/problems/types";
import { HistoryList } from "@/features/revision/components/history-list";
import { listHistory } from "@/features/revision/service";
import { requireUserContext } from "@/lib/auth/session";
import { formatDay, formatMoment } from "@/lib/utils/dates";
import { requireIdParam } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Problem" };

export default async function ProblemPage({
  params,
}: PageProps<"/problems/[id]">) {
  const { db, user, profile, today } = await requireUserContext();
  const id = await requireIdParam(params);
  const [problem, notes, aiNotes, revisions, mistakes, similar] =
    await Promise.all([
      getProblem(db, user.id, id),
      listNotes(db, user.id, { problemId: id }),
      listVersions(db, user.id, id),
      listHistory(db, user.id, { problemId: id }),
      listMistakes(db, user.id, { problemId: id }),
      getRecommendations(db, user.id, today, { problemId: id }),
    ]);
  if (!problem) notFound();

  return (
    <>
      <PageHeader
        title={problem.title}
        actions={
          <>
            {problem.url ? (
              <a
                href={problem.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
                Open on {platformLabels[problem.platform]}
              </a>
            ) : null}
            {problem.reviseOn && problem.reviseOn <= today ? (
              <ButtonLink href={`/revision/recall?problem=${id}`} size="lg">
                <Brain aria-hidden="true" />
                Revise
              </ButtonLink>
            ) : null}
            <ButtonLink
              href={`/problems/${id}/edit`}
              variant="outline"
              size="lg"
            >
              <Pencil aria-hidden="true" />
              Edit
            </ButtonLink>
            {problem.isTracked ? (
              <DeleteButton
                id={id}
                action={deleteProblemAction}
                label={problem.isOwn ? "Delete" : "Remove"}
                title={
                  problem.isOwn
                    ? "Delete this problem?"
                    : "Remove this problem from your list?"
                }
                description={
                  problem.isOwn
                    ? "The problem and your progress on it are deleted, and it leaves your roadmaps. Your notes and revision history are kept."
                    : "Your progress on it is deleted. The problem stays in the catalogue. Your notes and revision history are kept."
                }
                successMessage={
                  problem.isOwn ? "Problem deleted" : "Problem removed"
                }
                redirectTo="/problems"
              />
            ) : null}
          </>
        }
      />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          <SectionCard title="Your remarks">
            {problem.remarks ? (
              <p className="break-words whitespace-pre-wrap">
                {problem.remarks}
              </p>
            ) : (
              <p className="text-muted-foreground">
                Nothing written yet. Use Edit to add a short remark.
              </p>
            )}
          </SectionCard>
          <SectionCard
            title="My personal notes"
            action={
              <ButtonLink
                href={`/notes/new?problem=${id}`}
                variant="link"
                size="sm"
              >
                Add note
              </ButtonLink>
            }
          >
            {notes.items.length ? (
              <ul className="divide-y">
                {notes.items.map((note) => (
                  <li key={note.id} className="py-2.5 first:pt-0 last:pb-0">
                    <Link
                      href={`/notes/${note.id}`}
                      className="font-medium break-words underline-offset-4 hover:underline"
                    >
                      {note.title}
                    </Link>
                    <p className="text-muted-foreground">
                      Updated {formatMoment(note.updatedAt, profile.timeZone)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={NotebookPen}
                title="No notes for this problem"
                description="Write down the key idea while it is fresh."
              />
            )}
          </SectionCard>
          <ProblemAiNotes
            problemId={id}
            versions={aiNotes}
            timeZone={profile.timeZone}
          />
          <SectionCard
            title="Mistakes"
            description={
              mistakes.total > mistakes.items.length
                ? `The latest ${mistakes.items.length} of ${mistakes.total}.`
                : undefined
            }
            action={
              <ButtonLink
                href={`/preparation/mistake-journal/new?problem=${id}`}
                variant="link"
                size="sm"
              >
                Record a mistake
              </ButtonLink>
            }
          >
            {mistakes.items.length ? (
              <MistakeItems mistakes={mistakes.items} />
            ) : (
              <EmptyState
                icon={NotebookText}
                title="No mistakes recorded"
                description="If something went wrong, write down why, so it does not happen twice."
              />
            )}
          </SectionCard>
          {similar?.items.length ? (
            <SectionCard
              title="Similar problems"
              description="The closest ones that you have not solved."
              action={
                <ButtonLink
                  href={`/preparation/similar-problems?problem=${id}`}
                  variant="link"
                  size="sm"
                >
                  Show more
                </ButtonLink>
              }
            >
              <RecommendationLinks items={similar.items.slice(0, 3)} />
            </SectionCard>
          ) : null}
          {revisions.items.length ? (
            <SectionCard
              title="Revision history"
              description={
                revisions.total > revisions.items.length
                  ? `The latest ${revisions.items.length} of ${revisions.total}.`
                  : undefined
              }
            >
              <HistoryList entries={revisions.items} showTitle={false} />
            </SectionCard>
          ) : null}
        </div>
        <SectionCard title="Details">
          <DetailList
            items={[
              {
                label: "Status",
                value: (
                  <StatusSelect
                    problemId={id}
                    title={problem.title}
                    status={problem.status}
                  />
                ),
              },
              {
                label: "Difficulty",
                value: <DifficultyBadge difficulty={problem.difficulty} />,
              },
              ...(problem.status === "solved"
                ? [
                    {
                      label: "How you solved it",
                      value: (
                        <SolveMethodSelect
                          problemId={id}
                          title={problem.title}
                          solvedHow={problem.solvedHow}
                        />
                      ),
                    },
                  ]
                : []),
              ...(problem.status === "not_started"
                ? []
                : [{ label: "Attempts", value: problem.attempts }]),
              { label: "Platform", value: platformLabels[problem.platform] },
              {
                label: "Topics",
                value: problem.topics.map(({ name }) => name).join(", "),
              },
              { label: "Primary pattern", value: problem.patternName },
              {
                label: "Mastery patterns",
                value: similar?.anchorPatterns
                  .map(({ name }) => name)
                  .join(", ") || (
                  <span className="text-muted-foreground">None</span>
                ),
              },
              { label: "Time complexity", value: problem.timeComplexity },
              { label: "Space complexity", value: problem.spaceComplexity },
              {
                label: "Date added",
                value:
                  problem.addedAt &&
                  formatMoment(problem.addedAt, profile.timeZone),
              },
              {
                label: "Date solved",
                value: problem.solvedOn && formatDay(problem.solvedOn),
              },
              {
                label: "Next revision",
                value: problem.reviseOn && formatDay(problem.reviseOn),
              },
            ]}
          />
        </SectionCard>
      </div>
    </>
  );
}
