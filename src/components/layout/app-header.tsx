"use client";

import { Suspense, type ReactNode } from "react";

import { AppBreadcrumbs } from "@/components/layout/app-breadcrumbs";
import { ThemeSelector } from "@/components/shared/theme-selector";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAccountTheme } from "@/features/settings/use-account-theme";

export function AppHeader({ account }: { account: ReactNode }) {
  const { setTheme } = useAccountTheme();

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-page">
      <SidebarTrigger
        size="icon-lg"
        className="-ml-2.5"
        title="Toggle navigation (Ctrl+B)"
      />
      <Separator orientation="vertical" className="my-auto h-4!" />
      <Suspense>
        <AppBreadcrumbs />
      </Suspense>
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <ThemeSelector onThemeChange={setTheme} />
        {account}
      </div>
    </header>
  );
}
