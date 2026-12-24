import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { GuideLayout } from "@/components/shared/guide-layout";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StepsList } from "@/components/shared/steps-list";
import { GenerationStatus } from "@/features/ai-revision/components/generation-status";
import { AiNoteList } from "@/features/ai-revision/components/note-list";
import { parseAiNoteListParams } from "@/features/ai-revision/list-params";
import { getAiConfig } from "@/features/ai-revision/openai";
import {
  AI_NOTES_PAGE_SIZE,
  getLatestGeneration,
  getUsage,
  listAiNotes,
} from "@/features/ai-revision/service";
import { listNotes } from "@/features/notes/service";
import { requireUserContext } from "@/lib/auth/session";
import { formatMoment } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "AI Revision Studio" };

const steps = [
  {
    title: "Choose a problem",
    description: "Paste its statement if you want more accurate notes.",
  },
  {
    title: "Generate",
    description: "Nothing is sent to the AI until you press the button.",
  },
  {
    title: "Review and save",
    description: "Check the draft, change what is wrong, then save it.",
  },
];

export default async function AiStudioPage({
  searchParams,
}: PageProps<"/ai-studio">) {
  const { db, user, profile } = await requireUserContext();
  const params = parseAiNoteListParams(await searchParams);
  const [{ items, total, page }, generation, usage, personal] =
    await Promise.all([
      listAiNotes(db, user.id, params),
      getLatestGeneration(db, user.id),
      getUsage(db, user.id),
      listNotes(db, user.id),
    ]);
  const isConfigured = getAiConfig() !== null;

  return (
    <>
      <PageHeader
        title="AI Revision Studio"
        description="Revision notes written by AI, for problems you choose. Check them before you rely on them."
        actions={
          isConfigured ? (
            <ButtonLink href="/ai-studio/new" size="lg">
              <Sparkles aria-hidden="true" />
              Generate notes
            </ButtonLink>
          ) : null
        }
      />
      {isConfigured ? null : (
        <Notice className="mb-4">
          Generating is not set up on this server. AI notes you already have can
          still be read and edited here, and the rest of RecallIQ works without
          AI.
        </Notice>
      )}
      <GenerationStatus generation={generation} />
      <GuideLayout
        guide={
          <div className="grid gap-4">
            <SectionCard
              title="My personal notes"
              description="What you wrote yourself. AI never changes them."
              action={
                <ButtonLink href="/notes" variant="link" size="sm">
                  Open my notes
                </ButtonLink>
              }
            >
              {personal.items.length ? (
                <ul className="space-y-1.5">
                  {personal.items.slice(0, 3).map(({ id, title }) => (
                    <li key={id}>
                      <Link
                        href={`/notes/${id}`}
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
            <SectionCard title="How it works">
              <StepsList steps={steps} />
              {isConfigured ? (
                <p className="mt-4 border-t pt-4 text-muted-foreground">
                  {usage.today} of {usage.dailyLimit} generations used in the
                  last 24 hours. Reading saved notes uses none.
                </p>
              ) : null}
            </SectionCard>
          </div>
        }
      >
        <section aria-label="AI revision notes">
          <AiNoteList
            notes={items.map((note) => ({
              id: note.id,
              status: note.status,
              title: note.problemTitle,
              // Marks for code only make sense where they are rendered.
              summary: note.keyConcept.replaceAll("`", ""),
              updated: formatMoment(note.updatedAt, profile.timeZone),
            }))}
            total={total}
            pageSize={AI_NOTES_PAGE_SIZE}
            params={{ ...params, page }}
          />
        </section>
      </GuideLayout>
    </>
  );
}
