import type { Metadata } from "next";
import { NotebookPen } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { GuideLayout } from "@/components/shared/guide-layout";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "My Notes" };

const prompts = [
  {
    title: "The clue",
    description: "What in the question pointed to this approach?",
  },
  {
    title: "The key idea",
    description: "The one step you would need to rebuild the solution.",
  },
  {
    title: "The trap",
    description: "The edge case or mistake that cost you time.",
  },
  {
    title: "The cost",
    description: "Time and space complexity, and why.",
  },
];

export default function NotesPage() {
  return (
    <>
      <PageHeader
        title="My Notes"
        description="Your own words about the problems you solve."
      />
      <GuideLayout
        guide={
          <SectionCard title="What to write down">
            <dl className="space-y-4">
              {prompts.map(({ title, description }) => (
                <div key={title}>
                  <dt className="font-medium">{title}</dt>
                  <dd className="mt-0.5 text-pretty text-muted-foreground">
                    {description}
                  </dd>
                </div>
              ))}
            </dl>
          </SectionCard>
        }
      >
        <Card>
          <EmptyState
            size="page"
            headingLevel={2}
            icon={NotebookPen}
            title="No notes yet"
            description="Notes you write for a problem will be collected here. Writing notes is not available yet."
          />
        </Card>
      </GuideLayout>
    </>
  );
}
