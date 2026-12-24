import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { DeleteButton } from "@/components/shared/delete-button";
import { DetailList } from "@/components/shared/detail-list";
import { GuideLayout } from "@/components/shared/guide-layout";
import { Markdown } from "@/components/shared/markdown";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Card, CardContent } from "@/components/ui/card";
import { deleteNoteAction } from "@/features/notes/actions";
import { FavoriteButton } from "@/features/notes/components/favorite-button";
import { getNote } from "@/features/notes/service";
import { requireUserContext } from "@/lib/auth/session";
import { formatMoment } from "@/lib/utils/dates";
import { requireIdParam } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Note" };

export default async function NotePage({ params }: PageProps<"/notes/[id]">) {
  const { db, user, profile } = await requireUserContext();
  const id = await requireIdParam(params);
  const note = await getNote(db, user.id, id);
  if (!note) notFound();

  return (
    <>
      <PageHeader
        title={note.title}
        actions={
          <>
            <FavoriteButton
              noteId={id}
              title={note.title}
              isFavorite={note.isFavorite}
            />
            <ButtonLink href={`/notes/${id}/edit`} variant="outline" size="lg">
              <Pencil aria-hidden="true" />
              Edit
            </ButtonLink>
            <DeleteButton
              id={id}
              action={deleteNoteAction}
              title="Delete this note?"
              description="The note is deleted for good. The problem it belongs to is not affected."
              successMessage="Note deleted"
              redirectTo="/notes"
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
                  value: note.problemId && (
                    <Link
                      href={`/problems/${note.problemId}`}
                      className="text-primary underline underline-offset-4"
                    >
                      {note.problemTitle}
                    </Link>
                  ),
                },
                { label: "Topic", value: note.topicName },
                { label: "Tags", value: note.tags.join(", ") },
                {
                  label: "Created",
                  value: formatMoment(note.createdAt, profile.timeZone),
                },
                {
                  label: "Updated",
                  value: formatMoment(note.updatedAt, profile.timeZone),
                },
              ]}
            />
          </SectionCard>
        }
      >
        <Card>
          <CardContent>
            {note.content.trim() ? (
              <Markdown>{note.content}</Markdown>
            ) : (
              <p className="text-muted-foreground">This note is empty.</p>
            )}
          </CardContent>
        </Card>
      </GuideLayout>
    </>
  );
}
