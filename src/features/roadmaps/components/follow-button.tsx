"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  startRoadmapAction,
  stopRoadmapAction,
} from "@/features/roadmaps/actions";

type FollowButtonProps = { roadmapId: string; isStarted: boolean };

/** Following a roadmap puts it on the dashboard. It never touches progress. */
export function FollowButton({ roadmapId, isStarted }: FollowButtonProps) {
  const [isPending, startTransition] = useTransition();

  function change() {
    startTransition(async () => {
      const action = isStarted ? stopRoadmapAction : startRoadmapAction;
      const result = await action(roadmapId).catch(() => null);
      if (!result?.ok) {
        toast.error(result?.error ?? "The change was not saved. Try again.");
        return;
      }
      toast.success(
        isStarted
          ? "Removed from your dashboard. Your progress is kept."
          : "Roadmap started",
      );
    });
  }

  return (
    <Button
      variant={isStarted ? "outline" : "default"}
      size="lg"
      disabled={isPending}
      onClick={change}
    >
      {isStarted ? "Stop following" : "Start roadmap"}
    </Button>
  );
}
