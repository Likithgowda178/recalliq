import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ListPlus, Map, Pencil } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { DeleteButton } from "@/components/shared/delete-button";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ProgressMeter } from "@/components/shared/progress-meter";
import { Card, CardContent } from "@/components/ui/card";
import { deleteRoadmapAction } from "@/features/roadmaps/actions";
import { FollowButton } from "@/features/roadmaps/components/follow-button";
import { RoadmapSection } from "@/features/roadmaps/components/roadmap-section";
import { getRoadmap } from "@/features/roadmaps/service";
import { requireUserContext } from "@/lib/auth/session";
import { requireIdParam } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Roadmap" };

export default async function RoadmapPage({
  params,
}: PageProps<"/roadmaps/[id]">) {
  const { db, user } = await requireUserContext();
  const id = await requireIdParam(params);
  const roadmap = await getRoadmap(db, user.id, id);
  if (!roadmap) notFound();
  const { sections, total, solved, next, isOwn } = roadmap;

  return (
    <>
      <PageHeader
        title={roadmap.title}
        description={roadmap.description ?? undefined}
        actions={
          <>
            {total > 0 ? (
              <FollowButton
                roadmapId={id}
                isStarted={roadmap.startedAt !== null}
              />
            ) : null}
            {isOwn ? (
              <>
                <ButtonLink
                  href={`/roadmaps/${id}/edit`}
                  variant="outline"
                  size="lg"
                >
                  <Pencil aria-hidden="true" />
                  Edit
                </ButtonLink>
                <DeleteButton
                  id={id}
                  action={deleteRoadmapAction}
                  title="Delete this roadmap?"
                  description="The roadmap is deleted for good. Your problems and your progress on them are kept."
                  successMessage="Roadmap deleted"
                  redirectTo="/roadmaps"
                />
              </>
            ) : null}
          </>
        }
      />
      {total > 0 ? (
        <Card className="mb-4">
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
            <div className="flex-1">
              <ProgressMeter
                label={`${Math.floor((solved / total) * 100)}% complete`}
                value={solved}
                max={total}
              />
            </div>
            {next ? (
              <ButtonLink
                href={`/problems/${next.id}`}
                size="lg"
                className="h-auto min-h-9 py-1.5 whitespace-normal"
              >
                {solved > 0 ? "Continue with" : "Begin with"} {next.title}
                <ArrowRight aria-hidden="true" />
              </ButtonLink>
            ) : (
              <p className="font-medium text-success">
                Every problem is solved.
              </p>
            )}
          </CardContent>
        </Card>
      ) : null}

      {next ? (
        <p className="mb-4 text-sm text-muted-foreground">
          Not sure where to go on?{" "}
          <Link
            href={`/preparation/similar-problems?roadmap=${id}`}
            className="text-primary underline underline-offset-4"
          >
            See which of these problems suit you best
          </Link>
          .
        </p>
      ) : null}

      {total === 0 ? (
        <Card>
          {isOwn ? (
            <EmptyState
              size="page"
              headingLevel={2}
              icon={ListPlus}
              title="No problems in this roadmap"
              description="Edit the roadmap to add problems to its topics."
            />
          ) : (
            <EmptyState
              size="page"
              headingLevel={2}
              icon={Map}
              title="The problem list is not included yet"
              description={`RecallIQ adds a list only from a source that allows reuse. You can open this one at ${roadmap.sourceName}, and build your own copy as a custom roadmap.`}
              action={
                <>
                  {roadmap.sourceUrl ? (
                    <SourceLink url={roadmap.sourceUrl}>
                      Open {roadmap.sourceName}
                    </SourceLink>
                  ) : null}
                  <ButtonLink href="/roadmaps/new" variant="outline" size="lg">
                    New roadmap
                  </ButtonLink>
                </>
              }
            />
          )}
        </Card>
      ) : (
        <div className="space-y-3">
          {sections.map((section) => (
            <RoadmapSection
              key={section.id}
              section={section}
              initiallyOpen={
                sections.length === 1 ||
                section.problems.some((problem) => problem.id === next?.id)
              }
            />
          ))}
        </div>
      )}
      {total > 0 && roadmap.sourceUrl ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Original list:{" "}
          <SourceLink url={roadmap.sourceUrl}>{roadmap.sourceName}</SourceLink>
        </p>
      ) : null}
    </>
  );
}

function SourceLink({
  url,
  children,
}: {
  url: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-9 items-center px-2 font-medium text-primary underline underline-offset-4"
    >
      {children}
    </a>
  );
}
