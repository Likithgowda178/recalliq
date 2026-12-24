import type { Metadata } from "next";
import { Compass } from "lucide-react";

import { SiteHeader } from "@/components/layout/site-header";
import { ButtonLink } from "@/components/shared/button-link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col items-center justify-center px-page py-16 text-center">
        <Compass
          className="size-9 text-muted-foreground"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <h1 className="mt-3 text-page-title">Page not found</h1>
        <p className="mt-1 max-w-sm text-muted-foreground">
          The address may be mistyped, or the page may have moved.
        </p>
        <ButtonLink href="/dashboard" size="lg" className="mt-5">
          Go to dashboard
        </ButtonLink>
      </main>
    </>
  );
}
