"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";

/** Applies the theme saved to the account, for example on a new device. */
export function ThemeSync({ savedTheme }: { savedTheme: string }) {
  const { setTheme } = useTheme();

  useEffect(() => {
    setTheme(savedTheme);
    // Only a newly loaded value counts. `setTheme` changes with every theme,
    // and reacting to it would undo the choice the user has just made.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedTheme]);

  return null;
}
