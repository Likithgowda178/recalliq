import type { Metadata } from "next";
import { Map, Plus, SearchX } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { firstParam } from "@/features/problems/list-params";
import { RoadmapCard } from "@/features/roadmaps/components/roadmap-card";
import { RoadmapFilters } from "@/features/roadmaps/components/roadmap-filters";
import { listRoadmaps } from "@/features/roadmaps/service";
import { roadmapCategories } from "@/features/roadmaps/types";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Roadmaps" };

export default async function RoadmapsPage({
  searchParams,
}: PageProps<"/roadmaps">) {
  const { db, user } = await requireUserContext();
  const params = await searchParams;
  const search = firstParam(params.q).slice(0, 200);
  const category = roadmapCategories.find(
    (value) => value === firstParam(params.category),
  );
  const roadmaps = await listRoadmaps(db, user.id, { search, category });

  return (
    <>
      <PageHeader
        title="Roadmaps"
        description="Learn DSA topics in an order that makes sense. A problem you solve counts in every roadmap that includes it."
        actions={
          <ButtonLink href="/roadmaps/new" size="lg">
            <Plus aria-hidden="true" />
            New roadmap
          </ButtonLink>
        }
      />
      <RoadmapFilters search={search} category={category ?? ""} />
      {roadmaps.length ? (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {roadmaps.map((roadmap) => (
            <li key={roadmap.id} className="min-w-0">
              <RoadmapCard roadmap={roadmap} />
            </li>
          ))}
        </ul>
      ) : (
        <Card>
          {category === "custom" && !search ? (
            <EmptyState
              size="page"
              headingLevel={2}
              icon={Map}
              title="No roadmaps of your own"
              description="Put together your own topics and problems, in your own order."
              action={
                <ButtonLink href="/roadmaps/new" size="lg">
                  New roadmap
                </ButtonLink>
              }
            />
          ) : (
            <EmptyState
              size="page"
              headingLevel={2}
              icon={SearchX}
              title="No matching roadmaps"
              description="Try a different search or category."
              action={
                <ButtonLink href="/roadmaps" variant="outline" size="lg">
                  Show all roadmaps
                </ButtonLink>
              }
            />
          )}
        </Card>
      )}
    </>
  );
}
