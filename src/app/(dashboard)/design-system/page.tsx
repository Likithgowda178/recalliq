import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ComponentGallery } from "@/app/(dashboard)/design-system/component-gallery";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = { title: "Design system" };

/** A development aid. Production builds answer with "not found". */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <>
      <PageHeader
        title="Design system"
        description="Every shared component, with sample content. This page exists only in development."
      />
      <ComponentGallery />
    </>
  );
}
