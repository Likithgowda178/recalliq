import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { ProblemTracker } from "@/features/problems/components/problem-tracker";

export const metadata: Metadata = { title: "Problems" };

export default function ProblemsPage() {
  return (
    <>
      <PageHeader
        title="Problems"
        description="Every problem you are working on, in one list."
      />
      {/* Empty until the problem tracker stage loads the user's records. */}
      <ProblemTracker problems={[]} />
    </>
  );
}
