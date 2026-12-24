import type { Metadata } from "next";

import { GuideLayout } from "@/components/shared/guide-layout";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { ImportWizard } from "@/features/data-transfer/components/import-wizard";
import { listPatterns, listTopics } from "@/features/problems/service";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Import" };

export default async function ImportPage() {
  const { db } = await requireUserContext();
  const [topics, patterns] = await Promise.all([
    listTopics(db),
    listPatterns(db),
  ]);

  return (
    <>
      <PageHeader
        title="Import problems"
        description="Add many problems at once from a CSV file. You see what will happen before anything is saved."
      />
      <GuideLayout
        guide={
          <SectionCard title="Accepted values">
            <dl className="space-y-3">
              <Values name="Difficulty">Easy, Medium or Hard</Values>
              <Values name="Status">
                Not started, Attempted or Solved. Empty means Not started.
              </Values>
              <Values name="Platform">
                LeetCode, GeeksforGeeks, Codeforces, CodeChef, HackerRank or
                Other. Empty means it is taken from the link.
              </Values>
              <Values name="Topics">
                One or more, separated by semicolons:{" "}
                {topics.map(({ name }) => name).join("; ")}
              </Values>
              <Values name="Pattern">
                {patterns.map(({ name }) => name).join("; ")}
              </Values>
            </dl>
          </SectionCard>
        }
      >
        <ImportWizard />
      </GuideLayout>
    </>
  );
}

function Values({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="font-medium">{name}</dt>
      <dd className="mt-0.5 text-pretty text-muted-foreground">{children}</dd>
    </div>
  );
}
