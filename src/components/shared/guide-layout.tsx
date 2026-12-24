import type { ReactNode } from "react";

/** Main content with a narrower guide beside it, stacked on small screens. */
export function GuideLayout({
  children,
  guide,
}: {
  children: ReactNode;
  guide: ReactNode;
}) {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0">{children}</div>
      <aside>{guide}</aside>
    </div>
  );
}
