import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ButtonLink } from "@/components/shared/button-link";
import { DetailList } from "@/components/shared/detail-list";
import { GuideLayout } from "@/components/shared/guide-layout";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import {
  ChooseProblem,
  GenerateForm,
} from "@/features/ai-revision/components/generate-form";
import { GenerationStatus } from "@/features/ai-revision/components/generation-status";
import { VersionList } from "@/features/ai-revision/components/problem-ai-notes";
import { getAiConfig } from "@/features/ai-revision/openai";
import {
  getLatestGeneration,
  getUsage,
  listVersions,
} from "@/features/ai-revision/service";
import { listNotes } from "@/features/notes/service";
import { firstParam } from "@/features/problems/list-params";
import { getProblem } from "@/features/problems/service";
import { difficultyLabels, platformLabels } from "@/features/problems/types";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Generate AI notes" };

/** Seconds the server may keep working for this page's actions. */
export const maxDuration = 120;

export default async function GenerateAiNotePage({
  searchParams,
}: PageProps<"/ai-studio/new">) {
  const { db, user, profile } = await requireUserContext();
  const requested = firstParam((await searchParams).problem);
  const generation = await getLatestGeneration(db, user.id);
  const config = getAiConfig();
  const header = (
    description = "Choose a problem, add what you know about it, and review the draft before you save it.",
  ) => (
    <>
      <PageHeader title="Generate AI notes" description={description} />
      <GenerationStatus generation={generation} openWhenReady />
    </>
  );

  if (!config) {
    return (
      <>
        {header()}
        <Notice>
          Generating is not set up on this server. The rest of RecallIQ works
          without AI.
        </Notice>
      </>
    );
  }
  if (!requested) {
    return (
      <>
        {header()}
        <SectionCard
          title="Choose a problem"
          description="From your list or the catalogue."
          className="max-w-3xl"
        >
          <ChooseProblem />
        </SectionCard>
      </>
    );
  }

  if (!z.uuid().safeParse(requested).success) notFound();
  const [problem, usage, versions, notes] = await Promise.all([
    getProblem(db, user.id, requested),
    getUsage(db, user.id),
    listVersions(db, user.id, requested),
    listNotes(db, user.id, { problemId: requested }),
  ]);
  if (!problem) notFound();

  return (
    <>
      {header(
        `For “${problem.title}”. Add what you know about it, and review the draft before you save it.`,
      )}
      <GuideLayout
        guide={
          <div className="grid gap-4">
            <SectionCard
              title={problem.title}
              action={
                <ButtonLink href="/ai-studio/new" variant="link" size="sm">
                  Change
                </ButtonLink>
              }
            >
              <DetailList
                items={[
                  {
                    label: "Difficulty",
                    value: difficultyLabels[problem.difficulty],
                  },
                  {
                    label: "Platform",
                    value: platformLabels[problem.platform],
                  },
                  {
                    label: "Topics",
                    value: problem.topics.map(({ name }) => name).join(", "),
                  },
                  { label: "Primary pattern", value: problem.patternName },
                ]}
              />
              <p className="mt-4 border-t pt-4 text-muted-foreground">
                {usage.today} of {usage.dailyLimit} generations used in the last
                24 hours.
              </p>
            </SectionCard>
            {versions.length ? (
              <SectionCard title="AI notes you already have">
                <VersionList versions={versions} timeZone={profile.timeZone} />
              </SectionCard>
            ) : null}
          </div>
        }
      >
        <GenerateForm
          // Another problem starts with an empty form.
          key={problem.id}
          problemId={problem.id}
          hasObservations={Boolean(problem.remarks) || notes.total > 0}
          isTracked={problem.isTracked}
          hasDraft={versions.some(({ status }) => status === "draft")}
          hasSaved={versions.some(({ status }) => status === "saved")}
          blocked={usage.blocked}
          isRunning={generation?.status === "running"}
          recipient={
            config.provider === "groq"
              ? "Groq, which runs an open-weight model from OpenAI"
              : "OpenAI"
          }
        />
      </GuideLayout>
    </>
  );
}
