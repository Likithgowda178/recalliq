import Link from "next/link";
import {
  CalendarCheck,
  ChartNoAxesColumn,
  ListChecks,
  Map,
  NotebookPen,
  Target,
  type LucideIcon,
} from "lucide-react";

import { SiteHeader } from "@/components/layout/site-header";
import { ButtonLink } from "@/components/shared/button-link";
import { siteConfig } from "@/config/site";
import { RecallCurve } from "@/features/landing/components/recall-curve";

const features: {
  title: string;
  description: string;
  icon: LucideIcon;
  href: string;
}[] = [
  {
    title: "Follow a roadmap",
    description:
      "Work through DSA topics in a sensible order and see how far you have come.",
    icon: Map,
    href: "/roadmaps",
  },
  {
    title: "Track every problem",
    description: "Record what you solved, how hard it was, and what is left.",
    icon: ListChecks,
    href: "/problems",
  },
  {
    title: "Revise on schedule",
    description:
      "Get a daily list of problems to revisit, spaced so that they stay with you.",
    icon: CalendarCheck,
    href: "/revision",
  },
  {
    title: "Keep your own notes",
    description:
      "Write down the key idea in your words, next to the problem it belongs to.",
    icon: NotebookPen,
    href: "/notes",
  },
  {
    title: "See your progress",
    description: "Find out which topics you practise and which you avoid.",
    icon: ChartNoAxesColumn,
    href: "/analytics",
  },
  {
    title: "Prepare for interviews",
    description:
      "Spot weak patterns and repeated mistakes before an interviewer does.",
    icon: Target,
    href: "/preparation",
  },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-page flex-1 px-page">
        <section className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:gap-14 lg:py-20">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Remember the problems you have already solved
            </h1>
            <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">
              {siteConfig.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/register" size="lg" className="h-11 px-5">
                Create account
              </ButtonLink>
              <ButtonLink
                href="/login"
                variant="outline"
                size="lg"
                className="h-11 px-5"
              >
                Log in
              </ButtonLink>
            </div>
          </div>
          <RecallCurve />
        </section>

        <section
          aria-labelledby="features-heading"
          className="border-t py-12 sm:py-16"
        >
          <h2
            id="features-heading"
            className="text-2xl font-semibold tracking-tight"
          >
            What RecallIQ helps you do
          </h2>
          <p className="mt-2 max-w-reading text-muted-foreground">
            Tracking, roadmaps and notes work today. Automatic revision
            schedules, analytics and interview preparation are still being
            built.
          </p>
          <ul className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ title, description, icon: Icon, href }) => (
              <li key={title}>
                <Icon className="size-6 text-primary" aria-hidden="true" />
                <h3 className="mt-3 font-medium">
                  <Link
                    href={href}
                    className="underline-offset-4 hover:underline"
                  >
                    {title}
                  </Link>
                </h3>
                <p className="mt-1 text-pretty text-muted-foreground">
                  {description}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <footer className="border-t">
        <p className="mx-auto w-full max-w-page px-page py-6 text-sm text-muted-foreground">
          {siteConfig.name} is free and in development.
        </p>
      </footer>
    </>
  );
}
