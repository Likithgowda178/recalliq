"use client";

import { useMediaQuery } from "@/hooks/use-media-query";

/** True below Tailwind's `md` breakpoint, where navigation moves to a drawer. */
export function useIsMobile() {
  return useMediaQuery("(max-width: 767.98px)");
}
