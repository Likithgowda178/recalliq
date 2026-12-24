import { UserMenu } from "@/components/layout/user-menu";
import { ThemeSync } from "@/features/settings/components/theme-sync";
import { requireUserContext } from "@/lib/auth/session";

/** Loads the signed-in user for the header. Needs a Suspense parent. */
export async function AccountMenu() {
  const { user, profile } = await requireUserContext();

  return (
    <>
      <ThemeSync savedTheme={profile.theme} />
      <UserMenu name={user.name} email={user.email} image={user.image} />
    </>
  );
}
