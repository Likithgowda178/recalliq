import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { SettingsTabs } from "@/features/settings/components/settings-tabs";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user, profile } = await requireUserContext();

  return (
    <>
      <PageHeader
        title="Settings"
        description="Your profile, how RecallIQ looks, and your account."
      />
      <SettingsTabs
        email={user.email}
        profile={{
          name: user.name,
          image: user.image ?? "",
          college: profile.college ?? "",
          graduationYear: profile.graduationYear?.toString() ?? "",
          dailyTarget: profile.dailyTarget.toString(),
          timeZone: profile.timeZone,
        }}
      />
    </>
  );
}
