"use client";

import { useTransition } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { saveAiNoteAction } from "@/features/ai-revision/actions";

/** Approves a draft, or brings back an earlier version. */
export function SaveNoteButton({
  noteId,
  label,
}: {
  noteId: string;
  label: string;
}) {
  const [isPending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const result = await saveAiNoteAction(noteId).catch(() => null);
      if (result?.ok) toast.success("AI notes saved");
      else toast.error(result?.error ?? "The notes were not saved. Try again.");
    });
  }

  return (
    <Button size="lg" disabled={isPending} onClick={save}>
      <Check aria-hidden="true" />
      {label}
    </Button>
  );
}
