import { Suspense } from "react";

import { AccountMenu } from "@/components/layout/account-menu";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <AppShell
        account={
          <Suspense
            fallback={<Skeleton className="mx-0.5 size-8 rounded-full" />}
          >
            <AccountMenu />
          </Suspense>
        }
      >
        {children}
      </AppShell>
      <Toaster />
    </>
  );
}
