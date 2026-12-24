"use client";

import type { ReactNode } from "react";

import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useSidebarPreference } from "@/hooks/use-sidebar-preference";

export function AppShell({ children }: { children: ReactNode }) {
  const isDesktop = useMediaQuery("(min-width: 1024px)", true);
  const [preference, setPreference] = useSidebarPreference();
  const open = preference === "auto" ? isDesktop : preference === "expanded";

  function handleOpenChange(next: boolean) {
    // Returning to the default for this width restores automatic behaviour.
    if (next === isDesktop) setPreference("auto");
    else setPreference(next ? "expanded" : "collapsed");
  }

  return (
    <TooltipProvider>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <SidebarProvider open={open} onOpenChange={handleOpenChange}>
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader />
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-page flex-1 px-page py-6 outline-none lg:py-8"
          >
            {children}
          </main>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  );
}
