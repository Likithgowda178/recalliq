import Link from "next/link";
import { Bot } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionCard } from "@/components/shared/section-card";
import { NoteStatusBadge } from "@/features/ai-revision/components/note-status-badge";
import type { AiNoteStatus } from "@/features/ai-revision/types";
import { formatMoment } from "@/lib/utils/dates";

type VersionListProps = {
  versions: { id: string; status: AiNoteStatus; createdAt: Date }[];
  timeZone: string;
  /** The version that is open. */
  currentId?: string;
};

export function VersionList({
  versions,
  timeZone,
  currentId,
}: VersionListProps) {
  return (
    <ul className="divide-y">
      {versions.map(({ id, status, createdAt }) => (
        <li
          key={id}
          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
        >
          {id === currentId ? (
            <span>Generated {formatMoment(createdAt, timeZone)} (open)</span>
          ) : (
            <Link
              href={`/ai-studio/${id}`}
              className="font-medium underline-offset-4 hover:underline"
            >
              Generated {formatMoment(createdAt, timeZone)}
            </Link>
          )}
          <NoteStatusBadge status={status} />
        </li>
      ))}
    </ul>
  );
}

/** The AI notes of one problem, shown apart from the user's own notes. */
export function ProblemAiNotes({
  problemId,
  versions,
  timeZone,
}: VersionListProps & { problemId: string }) {
  return (
    <SectionCard
      title="AI revision notes"
      action={
        <ButtonLink
          href={`/ai-studio/new?problem=${problemId}`}
          variant="link"
          size="sm"
        >
          {versions.length ? "Regenerate" : "Generate"}
        </ButtonLink>
      }
    >
      {versions.length ? (
        <VersionList versions={versions} timeZone={timeZone} />
      ) : (
        <EmptyState
          icon={Bot}
          title="No AI notes for this problem"
          description="Optional. They are kept apart from your personal notes."
        />
      )}
    </SectionCard>
  );
}
