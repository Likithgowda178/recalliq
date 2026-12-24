"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { scheduleUnscheduledAction } from "@/features/revision/actions";

export function ScheduleButton({
  count,
  perDay,
}: {
  count: number;
  perDay: number;
}) {
  async function schedule() {
    const result = await scheduleUnscheduledAction().catch(() => null);
    if (!result?.ok) {
      toast.error(result?.error ?? "Nothing was scheduled. Try again.");
      return;
    }
    const { scheduled } = result.data;
    toast.success(
      `${scheduled} ${scheduled === 1 ? "problem" : "problems"} scheduled`,
    );
  }

  return (
    <ConfirmDialog
      trigger={<Button variant="outline">Schedule them</Button>}
      title={`Schedule ${count} ${count === 1 ? "problem" : "problems"}?`}
      description={`Starting tomorrow, ${perDay} a day until all have a date. That is your daily study target. Problems whose date you removed yourself are included.`}
      confirmLabel="Schedule"
      onConfirm={schedule}
    />
  );
}
