import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { RoadmapForm } from "@/features/roadmaps/components/roadmap-form";
import { getRoadmap } from "@/features/roadmaps/service";
import { requireUserContext } from "@/lib/auth/session";
import { requireIdParam } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Edit roadmap" };

export default async function EditRoadmapPage({
  params,
}: PageProps<"/roadmaps/[id]/edit">) {
  const { db, user } = await requireUserContext();
  const id = await requireIdParam(params);
  const roadmap = await getRoadmap(db, user.id, id);
  if (!roadmap?.isOwn) notFound();

  return (
    <>
      <PageHeader title={`Edit ${roadmap.title}`} />
      <RoadmapForm
        // Start again from the saved values if they changed elsewhere.
        key={roadmap.updatedAt.getTime()}
        roadmapId={id}
        defaultValues={{
          title: roadmap.title,
          description: roadmap.description ?? "",
          sections: roadmap.sections.map((section) => ({
            key: section.id,
            title: section.title,
            problems: section.problems.map(({ id: problemId, title }) => ({
              id: problemId,
              title,
            })),
          })),
        }}
      />
    </>
  );
}
