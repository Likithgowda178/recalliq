import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, RefreshCw } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { DeleteButton } from "@/components/shared/delete-button";
import { DetailList } from "@/components/shared/detail-list";
import { GuideLayout } from "@/components/shared/guide-layout";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { deleteAiNoteAction } from "@/features/ai-revision/actions";
import { NoteContent } from "@/features/ai-revision/components/note-content";
import { NoteStatusBadge } from "@/features/ai-revision/components/note-status-badge";
import { VersionList } from "@/features/ai-revision/components/problem-ai-notes";
import { SaveNoteButton } from "@/features/ai-revision/components/save-note-button";
import { getAiConfig } from "@/features/ai-revision/openai";
import { getAiNote, listVersions } from "@/features/ai-revision/service";
import { listNotes } from "@/features/notes/service";
import { requireUserContext } from "@/lib/auth/session";
import { formatMoment } from "@/lib/utils/dates";
import { requireIdParam } from "@/lib/utils/params";

export const metadata: Metadata = { title: "AI notes" };

export default async function AiNotePage({
  params,
}: PageProps<"/ai-studio/[id]">) {
  const { db, user, profile } = await requireUserContext();
  const id = await requireIdParam(params);
  const note = await getAiNote(db, user.id, id);
  if (!note) notFound();
  const { problemId, status } = note;
  const [versions, personal] = problemId
    ? await Promise.all([
        listVersions(db, user.id, problemId),
        listNotes(db, user.id, { problemId }),
      ])
    : [[], null];
  const saved = versions.find((version) => version.status === "saved");

  return (
    <>
      <PageHeader
        title={note.title}
        description="Revision notes written by AI"
        actions={
          <>
            {status === "saved" ? null : (
              <SaveNoteButton
                noteId={id}
                label={
                  status === "archived"
                    ? "Use this version again"
                    : saved
                      ? "Approve and replace"
                      : "Save"
                }
              />
            )}
            {status === "archived" ? null : (
              <ButtonLink
                href={`/ai-studio/${id}/edit`}
                variant="outline"
                size="lg"
              >
                <Pencil aria-hidden="true" />
                Edit
              </ButtonLink>
            )}
            {problemId && status !== "archived" && getAiConfig() ? (
              <ButtonLink
                href={`/ai-studio/new?problem=${problemId}`}
                variant="outline"
                size="lg"
              >
                <RefreshCw aria-hidden="true" />
                Regenerate
              </ButtonLink>
            ) : null}
            <DeleteButton
              id={id}
              action={deleteAiNoteAction}
              label={status === "draft" ? "Discard" : "Delete"}
              title={
                status === "draft"
                  ? "Discard this draft?"
                  : "Delete these AI notes?"
              }
              description="They are deleted for good. Your personal notes and other versions are not affected."
              successMessage={
                status === "draft" ? "Draft discarded" : "AI notes deleted"
              }
              redirectTo="/ai-studio"
            />
          </>
        }
      />
      <Notice className="mb-4">
        {status === "draft" ? (
          saved ? (
            <>
              This is a draft.{" "}
              <Link
                href={`/ai-studio/${saved.id}`}
                className="font-medium underline underline-offset-4"
              >
                Your saved notes
              </Link>{" "}
              stay in use until you approve it. After that they are kept as an
              earlier version.
            </>
          ) : (
            "This is a draft. Review it, then save it to use it in your revision."
          )
        ) : status === "archived" ? (
          "This is an earlier version. Newer notes have replaced it."
        ) : (
          "AI can be wrong. Check complexities and edge cases yourself."
        )}
      </Notice>
      <GuideLayout
        guide={
          <div className="grid gap-4">
            <SectionCard title="Details">
              <DetailList
                items={[
                  {
                    label: "Status",
                    value: <NoteStatusBadge status={status} />,
                  },
                  {
                    label: "Problem",
                    value: problemId ? (
                      <Link
                        href={`/problems/${problemId}`}
                        className="text-primary underline underline-offset-4"
                      >
                        {note.title}
                      </Link>
                    ) : (
                      "No longer in your list"
                    ),
                  },
                  { label: "Model", value: note.aiModel },
                  {
                    label: "Generated",
                    value: formatMoment(note.createdAt, profile.timeZone),
                  },
                  {
                    label: "Edited by you",
                    value: note.editedAt
                      ? formatMoment(note.editedAt, profile.timeZone)
                      : "No",
                  },
                ]}
              />
            </SectionCard>
            {versions.length > 1 ? (
              <SectionCard title="Versions">
                <VersionList
                  versions={versions}
                  timeZone={profile.timeZone}
                  currentId={id}
                />
              </SectionCard>
            ) : null}
            {personal ? (
              <SectionCard
                title="My personal notes"
                description="On this problem, written by you."
                action={
                  <ButtonLink
                    href={`/notes/new?problem=${problemId}`}
                    variant="link"
                    size="sm"
                  >
                    Add note
                  </ButtonLink>
                }
              >
                {personal.items.length ? (
                  <ul className="space-y-1.5">
                    {personal.items.map(({ id: noteId, title }) => (
                      <li key={noteId}>
                        <Link
                          href={`/notes/${noteId}`}
                          className="font-medium break-words underline-offset-4 hover:underline"
                        >
                          {title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">Nothing written yet.</p>
                )}
              </SectionCard>
            ) : null}
          </div>
        }
      >
        <SectionCard title="AI revision notes">
          <NoteContent content={note.content} />
        </SectionCard>
      </GuideLayout>
    </>
  );
}
