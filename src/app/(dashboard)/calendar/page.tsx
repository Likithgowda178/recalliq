import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { MonthCalendar } from "@/features/calendar/components/month-calendar";

export const metadata: Metadata = { title: "Study Calendar" };

export default function CalendarPage() {
  return (
    <>
      <PageHeader
        title="Study Calendar"
        description="Plan study sessions around the revisions already due."
      />
      <MonthCalendar />
    </>
  );
}
