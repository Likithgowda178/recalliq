import Link from "next/link";

import { ThemeToggle } from "@/components/shared/theme-toggle";
import { siteConfig } from "@/config/site";

export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="rounded-md text-lg font-semibold tracking-tight"
        >
          {siteConfig.name}
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
