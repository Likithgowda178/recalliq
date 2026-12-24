import type { Metadata } from "next";
import { Download } from "lucide-react";

import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { buttonVariants } from "@/components/ui/button";
import {
  countExports,
  type ExportKind,
} from "@/features/data-transfer/export-service";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Export" };

const files: {
  kind: ExportKind;
  title: string;
  description: string;
  unit: string;
}[] = [
  {
    kind: "problems",
    title: "Problems",
    description:
      "Every problem in your list with its details, status, dates, remarks and how often you revised it. You can import this file again.",
    unit: "problem",
  },
  {
    kind: "revisions",
    title: "Revision history",
    description:
      "Every revision you completed, with your rating, the date it was due and the next date.",
    unit: "revision",
  },
  {
    kind: "notes",
    title: "Personal notes",
    description: "Your notes as Markdown, with tags, topic and problem.",
    unit: "note",
  },
];

export default async function ExportPage() {
  const { db, user } = await requireUserContext();
  const counts = await countExports(db, user.id);

  return (
    <>
      <PageHeader
        title="Export your data"
        description="Download your records as CSV files, for a spreadsheet or a backup."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {files.map(({ kind, title, description, unit }) => (
          <SectionCard key={kind} title={title}>
            <div className="flex h-full flex-col gap-4">
              <p className="flex-1 text-pretty text-muted-foreground">
                {description}
              </p>
              {counts[kind] ? (
                <a
                  href={`/api/export/${kind}`}
                  download
                  className={buttonVariants({
                    variant: "outline",
                    size: "lg",
                    className: "w-fit",
                  })}
                >
                  <Download aria-hidden="true" />
                  Download {counts[kind]} {unit}
                  {counts[kind] === 1 ? "" : "s"}
                </a>
              ) : (
                <p className="flex h-9 items-center text-muted-foreground">
                  Nothing to export yet.
                </p>
              )}
            </div>
          </SectionCard>
        ))}
      </div>
      <Notice className="mt-4">
        Text that a spreadsheet could run as a formula starts with an apostrophe
        in these files. Importing the file here removes it again.
      </Notice>
    </>
  );
}
