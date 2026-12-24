import Link from "next/link";

import { BarList } from "@/components/shared/bar-list";
import { SectionCard } from "@/components/shared/section-card";
import {
  RECENT_DAYS,
  type MistakeStatistics,
} from "@/features/mistakes/service";
import { mistakeCategoryLabels } from "@/features/mistakes/types";
import { formatDay } from "@/lib/utils/dates";

const JOURNAL = "/preparation/mistake-journal";
const TOPIC_LIMIT = 6;
const REPEATED_LIMIT = 5;

/** The user's mistakes by kind, which other pages show as well. */
export function MistakeKinds({
  byCategory,
}: Pick<MistakeStatistics, "byCategory">) {
  return (
    <BarList
      items={byCategory.map(({ category, total, recent }) => ({
        key: category,
        label: mistakeCategoryLabels[category],
        value: total,
        detail: recent ? `${recent} recent` : undefined,
        href: `${JOURNAL}?category=${category}`,
      }))}
    />
  );
}

export function MistakeStatisticsCards({
  statistics: { byCategory, byTopic, repeated },
}: {
  statistics: MistakeStatistics;
}) {
  return (
    <div className="mb-6 grid items-start gap-4 lg:grid-cols-3">
      <SectionCard
        title="By kind"
        description={`Recent means the last ${RECENT_DAYS} days.`}
      >
        <MistakeKinds byCategory={byCategory} />
      </SectionCard>
      <SectionCard
        title="By topic"
        description="A mistake counts for each topic of its problem."
      >
        {byTopic.length ? (
          <BarList
            items={byTopic.slice(0, TOPIC_LIMIT).map((topic) => ({
              key: topic.slug,
              label: topic.name,
              value: topic.total,
              href: `${JOURNAL}?topic=${topic.slug}`,
            }))}
          />
        ) : (
          <p className="text-muted-foreground">
            Link mistakes to a problem or a topic to see this.
          </p>
        )}
      </SectionCard>
      <SectionCard
        title="Repeated mistakes"
        description="The same kind of mistake in the same topic."
      >
        {repeated.length ? (
          <ul className="space-y-3">
            {repeated
              .slice(0, REPEATED_LIMIT)
              .map(({ category, slug, topicName, total, lastOn }) => (
                <li key={`${category}-${slug}`}>
                  <Link
                    href={`${JOURNAL}?category=${category}&topic=${slug}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {mistakeCategoryLabels[category]} in {topicName}
                  </Link>
                  <p className="text-muted-foreground">
                    {total} times, last on {formatDay(lastOn)}
                  </p>
                </li>
              ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            None so far. Every mistake you recorded is a different one.
          </p>
        )}
      </SectionCard>
    </div>
  );
}
