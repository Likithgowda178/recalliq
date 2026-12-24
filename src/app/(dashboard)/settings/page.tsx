import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { SettingsTabs } from "@/features/settings/components/settings-tabs";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Choose how RecallIQ looks on this device."
      />
      <SettingsTabs />
    </>
  );
}
