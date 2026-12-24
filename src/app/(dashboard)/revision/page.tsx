import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, CalendarClock, CircleCheck } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { GuideLayout } from "@/components/shared/guide-layout";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StepsList } from "@/components/shared/steps-list";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DifficultyBadge } from "@/features/problems/components/problem-badges";
import { listRevisions } from "@/features/problems/service";
import { requireUserContext } from "@/lib/auth/session";
import { formatDay } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "Daily Revision" };

const steps = [
  {
    title: "Solve a problem",
    description: "Mark it as solved, then use Edit to pick a revision date.",
  },
  {
    title: "Try to recall it",
    description: "Explain the approach before you look at your notes.",
  },
  {
    title: "Pick the next date",
    description:
      "Go further ahead if it was easy, sooner if it was a struggle. Automatic scheduling is not available yet.",
  },
];

export default async function RevisionPage() {
  const { db, user, today } = await requireUserContext();
  const [due, upcoming] = await Promise.all([
    listRevisions(db, user.id, today, "due"),
    listRevisions(db, user.id, today, "upcoming"),
  ]);

  const queues = [
    {
      value: "due",
      label: "Due",
      icon: CalendarCheck,
      title: "Nothing due today",
      description:
        "Solved problems come back here on the revision date you give them.",
      problems: due,
    },
    {
      value: "upcoming",
      label: "Upcoming",
      icon: CalendarClock,
      title: "Nothing scheduled",
      description: "Problems with a later revision date are listed here.",
      problems: upcoming,
    },
    {
      value: "completed",
      label: "Completed",
      icon: CircleCheck,
      title: "Not available yet",
      description: "A history of the problems you have revised will be here.",
      problems: [],
    },
  ];

  return (
    <>
      <PageHeader
        title="Daily Revision"
        description="Revisit solved problems just before you would forget them."
      />
      <GuideLayout
        guide={
          <SectionCard title="How revision works">
            <StepsList steps={steps} />
          </SectionCard>
        }
      >
        <Tabs defaultValue="due" className="gap-3">
          <TabsList className="h-9!">
            {queues.map(({ value, label, problems }) => (
              <TabsTrigger key={value} value={value} className="px-3">
                {label}
                {problems.length ? (
                  <Badge variant="secondary">{problems.length}</Badge>
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>
          {queues.map(({ value, icon, title, description, problems }) => (
            <TabsContent key={value} value={value}>
              <Card className={problems.length ? "py-0" : undefined}>
                {problems.length ? (
                  <ul className="divide-y">
                    {problems.map((problem) => (
                      <li
                        key={problem.id}
                        className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
                      >
                        <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                          <Link
                            href={`/problems/${problem.id}`}
                            className="font-medium break-words underline-offset-4 hover:underline"
                          >
                            {problem.title}
                          </Link>
                          <p
                            className={
                              problem.reviseOn < today
                                ? "text-destructive"
                                : "text-muted-foreground"
                            }
                          >
                            {problem.reviseOn === today
                              ? "Today"
                              : `${problem.reviseOn < today ? "Overdue since " : ""}${formatDay(problem.reviseOn)}`}
                          </p>
                        </div>
                        <DifficultyBadge difficulty={problem.difficulty} />
                        <ButtonLink
                          href={`/problems/${problem.id}/edit`}
                          variant="outline"
                          aria-label={`Change the revision date of ${problem.title}`}
                          className="ml-auto sm:ml-0"
                        >
                          Change date
                        </ButtonLink>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    size="page"
                    headingLevel={2}
                    icon={icon}
                    title={title}
                    description={description}
                    action={
                      <ButtonLink href="/problems" variant="outline" size="lg">
                        Go to problems
                      </ButtonLink>
                    }
                  />
                )}
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </GuideLayout>
    </>
  );
}
