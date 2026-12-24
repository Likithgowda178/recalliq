"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/actions/result";

type DeleteButtonProps = {
  id: string;
  action: (id: string) => Promise<ActionResult<unknown>>;
  label?: string;
  title: string;
  description: string;
  successMessage: string;
  /** Where to go afterwards, since the current page no longer exists. */
  redirectTo: string;
};

export function DeleteButton({
  id,
  action,
  label = "Delete",
  title,
  description,
  successMessage,
  redirectTo,
}: DeleteButtonProps) {
  const router = useRouter();

  async function remove() {
    const result = await action(id).catch(() => null);
    if (!result?.ok) {
      toast.error(result?.error ?? "Nothing was deleted. Try again.");
      return;
    }
    toast.success(successMessage);
    router.replace(redirectTo);
  }

  return (
    <ConfirmDialog
      trigger={
        <Button variant="destructive" size="lg">
          <Trash2 aria-hidden="true" />
          {label}
        </Button>
      }
      title={title}
      description={description}
      confirmLabel={label}
      destructive
      onConfirm={remove}
    />
  );
}
