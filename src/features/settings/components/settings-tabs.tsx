import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AccountSettings } from "@/features/settings/components/account-settings";
import { AppearanceSettings } from "@/features/settings/components/appearance-settings";
import { ProfileForm } from "@/features/settings/components/profile-form";
import { RevisionSettings } from "@/features/settings/components/revision-settings";
import type { ProfileFormValues } from "@/features/settings/schema";

export const settingsTabs = [
  "profile",
  "revision",
  "appearance",
  "account",
] as const;

type SettingsTabsProps = {
  email: string;
  profile: ProfileFormValues;
  /** For example "1, 3, 7". */
  intervals: string;
  initialTab: (typeof settingsTabs)[number];
};

export function SettingsTabs({
  email,
  profile,
  intervals,
  initialTab,
}: SettingsTabsProps) {
  return (
    <Tabs
      key={initialTab}
      defaultValue={initialTab}
      className="max-w-3xl gap-4"
    >
      <TabsList className="h-9!">
        <TabsTrigger value="profile" className="px-3">
          Profile
        </TabsTrigger>
        <TabsTrigger value="revision" className="px-3">
          Revision
        </TabsTrigger>
        <TabsTrigger value="appearance" className="px-3">
          Appearance
        </TabsTrigger>
        <TabsTrigger value="account" className="px-3">
          Account
        </TabsTrigger>
      </TabsList>
      <TabsContent value="profile">
        <ProfileForm email={email} profile={profile} />
      </TabsContent>
      <TabsContent value="revision">
        <RevisionSettings key={intervals} intervals={intervals} />
      </TabsContent>
      <TabsContent value="appearance">
        <AppearanceSettings />
      </TabsContent>
      <TabsContent value="account">
        <AccountSettings />
      </TabsContent>
    </Tabs>
  );
}
