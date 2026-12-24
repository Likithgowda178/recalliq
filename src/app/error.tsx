"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/shared/error-state";

export default function RootError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 items-center justify-center">
      <ErrorState onRetry={retry} />
    </main>
  );
}
