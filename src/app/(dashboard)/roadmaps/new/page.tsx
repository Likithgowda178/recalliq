import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { RoadmapForm } from "@/features/roadmaps/components/roadmap-form";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New roadmap" };

export default async function NewRoadmapPage() {
  await requireUser();

  return (
    <>
      <PageHeader
        title="New roadmap"
        description="Group problems into topics, in the order you want to learn them."
      />
      <RoadmapForm />
    </>
  );
}
