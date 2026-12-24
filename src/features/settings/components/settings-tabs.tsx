import { UserRound } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionCard } from "@/components/shared/section-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppearanceSettings } from "@/features/settings/components/appearance-settings";

export function SettingsTabs() {
  return (
    <Tabs defaultValue="appearance" className="max-w-3xl gap-4">
      <TabsList className="h-9!">
        <TabsTrigger value="appearance" className="px-3">
          Appearance
        </TabsTrigger>
        <TabsTrigger value="account" className="px-3">
          Account
        </TabsTrigger>
      </TabsList>
      <TabsContent value="appearance">
        <AppearanceSettings />
      </TabsContent>
      <TabsContent value="account">
        <SectionCard title="Account">
          <EmptyState
            icon={UserRound}
            title="Not logged in"
            description="Your name, email and password settings will show here once accounts are available."
            action={
              <ButtonLink href="/login" variant="outline" size="lg">
                Go to log in
              </ButtonLink>
            }
          />
        </SectionCard>
      </TabsContent>
    </Tabs>
  );
}
