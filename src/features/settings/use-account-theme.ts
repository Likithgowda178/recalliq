"use client";

import { useTheme } from "next-themes";
import { toast } from "sonner";

import { saveThemeAction } from "@/features/settings/actions";

/** Like `useTheme`, but also saves the choice to the user's account. */
export function useAccountTheme() {
  const { theme, setTheme } = useTheme();

  async function setAccountTheme(next: string) {
    setTheme(next);
    const result = await saveThemeAction(next).catch(() => null);
    if (!result?.ok) {
      toast.error("The theme changed here but was not saved to your account.");
    }
  }

  return { theme, setTheme: setAccountTheme };
}
