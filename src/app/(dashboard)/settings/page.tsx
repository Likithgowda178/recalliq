import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { firstParam } from "@/features/problems/list-params";
import {
  SettingsTabs,
  settingsTabs,
} from "@/features/settings/components/settings-tabs";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({
  searchParams,
}: PageProps<"/settings">) {
  const { user, profile } = await requireUserContext();
  const tab = firstParam((await searchParams).tab);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Your profile, how RecallIQ looks, and your account."
      />
      <SettingsTabs
        email={user.email}
        intervals={profile.revisionIntervals.join(", ")}
        initialTab={settingsTabs.find((option) => option === tab) ?? "profile"}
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
