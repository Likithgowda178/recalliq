import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { preparationItems } from "@/config/navigation";
import { getInterviewReadiness } from "@/features/intelligence/service";
import { getMistakeStatistics } from "@/features/mistakes/service";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Intelligent Preparation" };

export default async function PreparationPage() {
  const { db, user, today } = await requireUserContext();
  const [{ patterns, result, requirements }, mistakes] = await Promise.all([
    getInterviewReadiness(db, user.id, today),
    getMistakeStatistics(db, user.id, today),
  ]);
  const scored = patterns.filter(({ assessment }) => assessment.score !== null);
  const met = requirements.filter(({ value, target }) => value >= target);
  /** Where the user stands with each tool. */
  const states: Record<string, string> = {
    "/preparation/pattern-mastery": `${scored.length} of ${patterns.length} patterns have a score`,
    "/preparation/mistake-journal":
      mistakes.total === 1
        ? "1 mistake recorded"
        : `${mistakes.total} mistakes recorded`,
    "/preparation/interview-readiness": result
      ? `Readiness ${result.score} of 100`
      : `${met.length} of ${requirements.length} requirements for a score met`,
  };

  return (
    <>
      <PageHeader
        title="Intelligent Preparation"
        description="Four tools that use your practice history to show what to work on next."
      />
      <ul className="grid gap-4 md:grid-cols-2">
        {preparationItems.map(({ title, href, description, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full items-start gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent/40"
            >
              <Icon
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="flex-1">
                <span className="block font-medium">{title}</span>
                <span className="mt-1 block text-sm text-pretty text-muted-foreground">
                  {description}
                </span>
                {states[href] ? (
                  <span className="mt-2 block text-sm font-medium">
                    {states[href]}
                  </span>
                ) : null}
              </span>
              <ChevronRight
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
