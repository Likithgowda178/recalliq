import type { ReactNode } from "react";
import { Info } from "lucide-react";

import { cn } from "@/lib/utils";

/** Short, neutral information that applies to the content next to it. */
export function Notice({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      className={cn(
        "flex gap-2.5 rounded-lg border bg-muted px-3 py-2.5 text-sm",
        className,
      )}
    >
      <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />
      <div className="min-w-0 text-pretty">{children}</div>
    </div>
  );
}
