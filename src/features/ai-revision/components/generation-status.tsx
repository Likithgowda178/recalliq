"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { FormError } from "@/components/shared/form-field";
import { getGenerationAction } from "@/features/ai-revision/actions";
import type { LatestGeneration } from "@/features/ai-revision/service";

const POLL_EVERY_MS = 2500;

type GenerationStatusProps = {
  generation: LatestGeneration | null;
  /** Goes to the new draft as soon as it is ready. */
  openWhenReady?: boolean;
};

/** Shows a generation in progress, or why the last one failed. */
export function GenerationStatus({
  generation,
  openWhenReady = false,
}: GenerationStatusProps) {
  const router = useRouter();
  const isRunning = generation?.status === "running";
  const isAsking = useRef(false);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(async () => {
      // A slow answer must not pile up more requests.
      if (isAsking.current) return;
      isAsking.current = true;
      const result = await getGenerationAction().catch(() => null);
      isAsking.current = false;
      if (!result?.ok || result.data?.status === "running") return;

      clearInterval(timer);
      const noteId = result.data?.noteId;
      if (noteId) toast.success("Your AI notes are ready to review");
      if (noteId && openWhenReady) router.push(`/ai-studio/${noteId}`);
      else router.refresh();
    }, POLL_EVERY_MS);
    return () => clearInterval(timer);
  }, [isRunning, openWhenReady, router]);

  if (!generation) return null;
  if (isRunning) {
    return (
      <div
        role="status"
        className="mb-4 flex items-start gap-2.5 rounded-lg border bg-muted px-3 py-2.5 text-sm"
      >
        <LoaderCircle
          className="mt-0.5 size-4 shrink-0 animate-spin text-info"
          aria-hidden="true"
        />
        <p>
          Writing AI notes
          {generation.problemTitle ? ` for “${generation.problemTitle}”` : ""}.
          This can take up to two minutes. You can leave this page, and the
          draft will be waiting in the studio.
        </p>
      </div>
    );
  }
  if (generation.status === "failed" && generation.isRecent) {
    return (
      <div className="mb-4">
        <FormError>
          {generation.problemTitle
            ? `No notes were made for “${generation.problemTitle}”. `
            : ""}
          {generation.message}
        </FormError>
      </div>
    );
  }
  return null;
}
