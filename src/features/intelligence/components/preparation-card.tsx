import type { ReactNode } from "react";
import Link from "next/link";

import { ButtonLink } from "@/components/shared/button-link";
import { DetailList } from "@/components/shared/detail-list";
import { SectionCard } from "@/components/shared/section-card";
import type { Readiness } from "@/features/intelligence/readiness";
import type { MistakeStatistics } from "@/features/mistakes/service";
import { mistakeCategoryLabels } from "@/features/mistakes/types";

type PreparationCardProps = {
  readiness: Readiness;
  mistakes: MistakeStatistics;
};

const TextLink = ({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) => (
  <Link
    href={href}
    className="font-medium text-primary underline underline-offset-4"
  >
    {children}
  </Link>
);

/** The most useful finding of each preparation tool, for the dashboard. */
export function PreparationCard({ readiness, mistakes }: PreparationCardProps) {
  const { result, requirements, weakAreas } = readiness;
  const met = requirements.filter(({ value, target }) => value >= target);
  const weakest = weakAreas.find(({ kind }) => kind === "pattern");
  const [repeated] = mistakes.repeated;

  return (
    <SectionCard
      title="Interview preparation"
      action={
        <ButtonLink href="/preparation" variant="link" size="sm">
          Open preparation
        </ButtonLink>
      }
    >
      <DetailList
        items={[
          {
            label: "Readiness",
            value: (
              <TextLink href="/preparation/interview-readiness">
                {result
                  ? `${result.score} of 100, ${result.label.toLowerCase()}`
                  : `${met.length} of ${requirements.length} requirements for a score`}
              </TextLink>
            ),
          },
          {
            label: "Weakest pattern",
            value: weakest ? (
              <TextLink href={`/preparation/pattern-mastery/${weakest.slug}`}>
                {weakest.name}, {weakest.score} of 100
              </TextLink>
            ) : (
              <span className="text-muted-foreground">None found</span>
            ),
          },
          {
            label: "Repeated mistake",
            value: repeated ? (
              <TextLink
                href={`/preparation/mistake-journal?category=${repeated.category}&topic=${repeated.slug}`}
              >
                {mistakeCategoryLabels[repeated.category]} in{" "}
                {repeated.topicName}
              </TextLink>
            ) : (
              <span className="text-muted-foreground">None found</span>
            ),
          },
        ]}
      />
    </SectionCard>
  );
}
