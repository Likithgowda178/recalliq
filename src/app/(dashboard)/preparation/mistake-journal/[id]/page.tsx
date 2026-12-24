import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { DeleteButton } from "@/components/shared/delete-button";
import { DetailList } from "@/components/shared/detail-list";
import { GuideLayout } from "@/components/shared/guide-layout";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { deleteMistakeAction } from "@/features/mistakes/actions";
import { getMistake } from "@/features/mistakes/service";
import { mistakeCategoryLabels } from "@/features/mistakes/types";
import { listNotes } from "@/features/notes/service";
import { requireUserContext } from "@/lib/auth/session";
import { formatDay, formatMoment } from "@/lib/utils/dates";
import { requireIdParam } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Mistake" };

const LINK = "text-primary underline underline-offset-4";

export default async function MistakePage({
  params,
}: PageProps<"/preparation/mistake-journal/[id]">) {
  const { db, user, profile } = await requireUserContext();
  const id = await requireIdParam(params);
  const mistake = await getMistake(db, user.id, id);
  if (!mistake) notFound();
  const { problemId, versions } = mistake;
  const notes = problemId
    ? (await listNotes(db, user.id, { problemId })).items
    : [];

  return (
    <>
      <PageHeader
        title={mistakeCategoryLabels[mistake.category]}
        actions={
          <>
            <ButtonLink
              href={`/preparation/mistake-journal/${id}/edit`}
              variant="outline"
              size="lg"
            >
              <Pencil aria-hidden="true" />
              Edit
            </ButtonLink>
            <DeleteButton
              id={id}
              action={deleteMistakeAction}
              title="Delete this mistake?"
              description="The mistake and its earlier versions are deleted for good, and it no longer counts in your statistics."
              successMessage="Mistake deleted"
              redirectTo="/preparation/mistake-journal"
            />
          </>
        }
      />
      <GuideLayout
        guide={
          <SectionCard title="Details">
            <DetailList
              items={[
                {
                  label: "Problem",
                  value: problemId ? (
                    <Link href={`/problems/${problemId}`} className={LINK}>
                      {mistake.problemTitle}
                    </Link>
                  ) : (
                    mistake.problemTitle && `${mistake.problemTitle} (deleted)`
                  ),
                },
                { label: "Topic", value: mistake.topicName },
                { label: "Tags", value: mistake.tags.join(", ") },
                { label: "Date", value: formatDay(mistake.occurredOn) },
                {
                  label: "Updated",
                  value: formatMoment(mistake.updatedAt, profile.timeZone),
                },
              ]}
            />
            {problemId ? (
              <div className="mt-4 border-t pt-4">
                {notes.length ? (
                  <>
                    <h3 className="font-medium">Notes for this problem</h3>
                    <ul className="mt-1 space-y-1">
                      {notes.map((note) => (
                        <li key={note.id}>
                          <Link href={`/notes/${note.id}`} className={LINK}>
                            {note.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <ButtonLink
                    href={`/notes/new?problem=${problemId}`}
                    variant="outline"
                    size="sm"
                  >
                    Write a note
                  </ButtonLink>
                  <ButtonLink
                    href={`/preparation/similar-problems?problem=${problemId}`}
                    variant="outline"
                    size="sm"
                  >
                    Find similar problems
                  </ButtonLink>
                </div>
              </div>
            ) : null}
          </SectionCard>
        }
      >
        <div className="space-y-4">
          <SectionCard title="What happened">
            <MistakeText mistake={mistake} />
          </SectionCard>
          {versions.length ? (
            <SectionCard
              title="Earlier versions"
              description="What you wrote before you edited this mistake."
            >
              <ul className="space-y-2">
                {versions.map((version) => (
                  <li key={version.id}>
                    <details className="rounded-lg border px-3 py-2.5">
                      <summary className="cursor-pointer font-medium">
                        {mistakeCategoryLabels[version.category]}, until{" "}
                        {formatMoment(version.replacedAt, profile.timeZone)}
                      </summary>
                      <div className="mt-3">
                        <MistakeText mistake={version} />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </SectionCard>
          ) : null}
        </div>
      </GuideLayout>
    </>
  );
}

function MistakeText({
  mistake,
}: {
  mistake: {
    description: string;
    understanding: string | null;
    prevention: string | null;
  };
}) {
  const parts = [
    { label: "What went wrong", text: mistake.description },
    { label: "Correct understanding", text: mistake.understanding },
    { label: "Prevention tip", text: mistake.prevention },
  ];
  return (
    <dl className="space-y-4">
      {parts.map(({ label, text }) => (
        <div key={label}>
          <dt className="font-medium">{label}</dt>
          <dd className="mt-1 break-words whitespace-pre-wrap">
            {text ?? (
              <span className="text-muted-foreground">Not written yet.</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
