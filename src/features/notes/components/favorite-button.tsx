"use client";

import { useOptimistic, useTransition } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { setNoteFavoriteAction } from "@/features/notes/actions";
import { cn } from "@/lib/utils";

type FavoriteButtonProps = {
  noteId: string;
  title: string;
  isFavorite: boolean;
};

export function FavoriteButton({
  noteId,
  title,
  isFavorite,
}: FavoriteButtonProps) {
  const [, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(isFavorite);

  function toggle() {
    startTransition(async () => {
      setShown(!shown);
      const result = await setNoteFavoriteAction({
        noteId,
        isFavorite: !shown,
      }).catch(() => null);
      if (!result?.ok) {
        toast.error(result?.error ?? "The change was not saved. Try again.");
      }
    });
  }

  return (
    <Button
      variant="ghost"
      size="icon-lg"
      aria-label={`Favourite: ${title}`}
      aria-pressed={shown}
      onClick={toggle}
    >
      <Star
        aria-hidden="true"
        className={cn(shown && "fill-current text-warning")}
      />
    </Button>
  );
}
