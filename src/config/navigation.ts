import {
  Bot,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesColumn,
  Gauge,
  LayoutDashboard,
  Layers,
  ListChecks,
  Map,
  NotebookPen,
  NotebookText,
  Settings,
  Shapes,
  Target,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  children?: NavItem[];
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const preparationItems: (NavItem & { description: string })[] = [
  {
    title: "Pattern Mastery",
    href: "/preparation/pattern-mastery",
    icon: Shapes,
    description:
      "See which problem-solving patterns you know well and which need work.",
  },
  {
    title: "Mistake Journal",
    href: "/preparation/mistake-journal",
    icon: NotebookText,
    description: "Record what went wrong so you can avoid repeating it.",
  },
  {
    title: "Similar Problems",
    href: "/preparation/similar-problems",
    icon: Layers,
    description: "Find problems that practise the same idea in a new setting.",
  },
  {
    title: "Interview Readiness",
    href: "/preparation/interview-readiness",
    icon: Gauge,
    description: "Judge how prepared you are, based on your own practice.",
  },
];

export const mainNavigation: NavGroup[] = [
  {
    label: "Practice",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { title: "Roadmaps", href: "/roadmaps", icon: Map },
      { title: "Problems", href: "/problems", icon: ListChecks },
      { title: "Daily Revision", href: "/revision", icon: CalendarCheck },
      { title: "My Notes", href: "/notes", icon: NotebookPen },
      { title: "Analytics", href: "/analytics", icon: ChartNoAxesColumn },
    ],
  },
  {
    label: "Prepare",
    items: [
      {
        title: "Intelligent Preparation",
        href: "/preparation",
        icon: Target,
        children: preparationItems,
      },
      { title: "Study Calendar", href: "/calendar", icon: CalendarDays },
      { title: "AI Revision Studio", href: "/ai-studio", icon: Bot },
    ],
  },
];

export const settingsItem: NavItem = {
  title: "Settings",
  href: "/settings",
  icon: Settings,
};

const allItems = [
  ...mainNavigation.flatMap((group) => group.items),
  settingsItem,
];

/** Pages inside a section that are not about one record. */
const namedPages: Record<string, string> = {
  new: "New",
  import: "Import",
  export: "Export",
  recall: "Recall mode",
};

type Crumb = Pick<NavItem, "title" | "href">;

/** Returns the steps from the top-level section down to `pathname`. */
export function getNavigationTrail(pathname: string): Crumb[] {
  for (const item of allItems) {
    if (item.href === pathname) return [item];
    const child = item.children?.find(({ href }) => href === pathname);
    if (child) return [item, child];
  }

  // Pages for one record, such as /notes/new and /notes/<id>/edit.
  const [section, record, action] = pathname.split("/").slice(1);
  const parent = allItems.find(({ href }) => href === `/${section}`);
  if (!parent || !record) return [];
  if (!action && Object.hasOwn(namedPages, record)) {
    return [parent, { title: namedPages[record], href: pathname }];
  }
  const details = { title: "Details", href: `${parent.href}/${record}` };
  return action === "edit"
    ? [parent, details, { title: "Edit", href: pathname }]
    : [parent, details];
}
