import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  /** "compact" fits inside a card. "page" is for the main area of a page. */
  size?: "compact" | "page";
  /** Heading level for the title. Leave out inside a section with a heading. */
  headingLevel?: 2 | 3;
  className?: string;
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  size = "compact",
  headingLevel,
  className,
}: EmptyStateProps) {
  const Title = headingLevel ? (`h${headingLevel}` as const) : "p";

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        size === "page" ? "px-4 py-12" : "px-2 py-6",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        strokeWidth={1.5}
        className={cn(
          "text-muted-foreground",
          size === "page" ? "size-9" : "size-7",
        )}
      />
      <Title className={cn("mt-3 font-medium", size === "page" && "text-base")}>
        {title}
      </Title>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-pretty text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? (
        <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>
      ) : null}
    </div>
  );
}
