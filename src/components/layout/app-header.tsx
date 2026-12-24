"use client";

import { AppBreadcrumbs } from "@/components/layout/app-breadcrumbs";
import { UserMenu } from "@/components/layout/user-menu";
import { ThemeSelector } from "@/components/shared/theme-selector";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-page">
      <SidebarTrigger
        size="icon-lg"
        className="-ml-2.5"
        title="Toggle navigation (Ctrl+B)"
      />
      <Separator orientation="vertical" className="my-auto h-4!" />
      <AppBreadcrumbs />
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <ThemeSelector />
        <UserMenu />
      </div>
    </header>
  );
}
