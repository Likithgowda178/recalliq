import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
};

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-page-title">{title}</h1>
        {description ? (
          <p className="mt-1 max-w-reading text-pretty text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        // Many buttons wrap, so that they leave room for the title.
        <div className="flex shrink-0 flex-wrap gap-2 sm:max-w-1/2 sm:justify-end">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
