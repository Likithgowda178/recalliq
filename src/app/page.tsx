import { CalendarCheck, ListChecks, Map, type LucideIcon } from "lucide-react";

import { SiteHeader } from "@/components/layout/site-header";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

const plannedFeatures: {
  title: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    title: "Follow a roadmap",
    description:
      "Work through DSA topics in a sensible order and see how far you have come.",
    icon: Map,
  },
  {
    title: "Track every problem",
    description:
      "Record what you solved, how hard it was, and the notes you want to keep.",
    icon: ListChecks,
  },
  {
    title: "Revise on schedule",
    description:
      "Get a daily list of problems to revisit, spaced so that they stay with you.",
    icon: CalendarCheck,
  },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6">
        <section className="py-16 sm:py-24">
          <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Remember the problems you have already solved
          </h1>
          <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">
            {siteConfig.description}
          </p>
          <a
            href="#planned"
            className={buttonVariants({
              size: "lg",
              className: "mt-8 h-11 px-5",
            })}
          >
            See what is coming
          </a>
        </section>

        <section
          id="planned"
          aria-labelledby="planned-heading"
          className="border-t py-12 sm:py-16"
        >
          <h2
            id="planned-heading"
            className="text-2xl font-semibold tracking-tight"
          >
            Planned for the first release
          </h2>
          <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {plannedFeatures.map(({ title, description, icon: Icon }) => (
              <li key={title}>
                <Icon className="size-6 text-primary" aria-hidden="true" />
                <h3 className="mt-4 font-medium">{title}</h3>
                <p className="mt-2 text-muted-foreground">{description}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <footer className="border-t">
        <p className="mx-auto w-full max-w-5xl px-4 py-6 text-sm text-muted-foreground sm:px-6">
          {siteConfig.name} is in development.
        </p>
      </footer>
    </>
  );
}
