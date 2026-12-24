"use client";

import {
  PanelLeft,
  PanelLeftClose,
  PanelLeftDashed,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { OptionCards } from "@/components/shared/option-cards";
import { SectionCard } from "@/components/shared/section-card";
import { themeOptions } from "@/components/shared/theme-options";
import { Button } from "@/components/ui/button";
import { useAccountTheme } from "@/features/settings/use-account-theme";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  useSidebarPreference,
  type SidebarPreference,
} from "@/hooks/use-sidebar-preference";

const sidebarOptions: {
  value: SidebarPreference;
  label: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    value: "auto",
    label: "Automatic",
    description: "Open on desktop, icons only on tablets.",
    icon: PanelLeftDashed,
  },
  {
    value: "expanded",
    label: "Open",
    description: "Always show icons and names.",
    icon: PanelLeft,
  },
  {
    value: "collapsed",
    label: "Icons only",
    description: "Leave more room for the page.",
    icon: PanelLeftClose,
  },
];

export function AppearanceSettings() {
  const hydrated = useHydrated();
  const { theme, setTheme } = useAccountTheme();
  const [sidebar, setSidebar] = useSidebarPreference();

  function resetPreferences() {
    setTheme("system");
    setSidebar("auto");
    toast.success("Appearance reset");
  }

  return (
    <div className="space-y-4">
      <SectionCard title="Theme">
        <OptionCards
          name="theme"
          legend="Theme"
          options={themeOptions}
          value={hydrated ? theme : undefined}
          onValueChange={setTheme}
        />
      </SectionCard>
      <SectionCard
        title="Sidebar"
        description="Phones always use a menu that slides in."
      >
        <OptionCards
          name="sidebar"
          legend="Sidebar"
          options={sidebarOptions}
          value={hydrated ? sidebar : undefined}
          onValueChange={setSidebar}
        />
      </SectionCard>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          The theme is saved to your account. The sidebar choice stays in this
          browser.
        </p>
        <ConfirmDialog
          trigger={
            <Button variant="outline" size="lg" className="self-start">
              Reset appearance
            </Button>
          }
          title="Reset appearance?"
          description="The theme will follow your device and the sidebar will return to automatic."
          confirmLabel="Reset appearance"
          onConfirm={resetPreferences}
        />
      </div>
    </div>
  );
}
