import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { MonthCalendar } from "@/features/calendar/components/month-calendar";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Study Calendar" };

export default async function CalendarPage() {
  await requireUser();

  return (
    <>
      <PageHeader
        title="Study Calendar"
        description="A month at a glance. Adding study sessions is not available yet."
      />
      <MonthCalendar />
    </>
  );
}
