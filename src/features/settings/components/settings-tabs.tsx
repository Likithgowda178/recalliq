import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AccountSettings } from "@/features/settings/components/account-settings";
import { AppearanceSettings } from "@/features/settings/components/appearance-settings";
import { ProfileForm } from "@/features/settings/components/profile-form";
import type { ProfileFormValues } from "@/features/settings/schema";

type SettingsTabsProps = { email: string; profile: ProfileFormValues };

export function SettingsTabs({ email, profile }: SettingsTabsProps) {
  return (
    <Tabs defaultValue="profile" className="max-w-3xl gap-4">
      <TabsList className="h-9!">
        <TabsTrigger value="profile" className="px-3">
          Profile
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
      <TabsContent value="appearance">
        <AppearanceSettings />
      </TabsContent>
      <TabsContent value="account">
        <AccountSettings />
      </TabsContent>
    </Tabs>
  );
}
