import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { preparationItems } from "@/config/navigation";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Intelligent Preparation" };

export default async function PreparationPage() {
  await requireUser();

  return (
    <>
      <PageHeader
        title="Intelligent Preparation"
        description="Four tools that use your practice history to show what to work on next."
      />
      <ul className="grid gap-4 md:grid-cols-2">
        {preparationItems.map(({ title, href, description, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full items-start gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent/40"
            >
              <Icon
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="flex-1">
                <span className="block font-medium">{title}</span>
                <span className="mt-1 block text-sm text-pretty text-muted-foreground">
                  {description}
                </span>
              </span>
              <ChevronRight
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
