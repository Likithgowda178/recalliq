"use server";

import {
  previewImport,
  runImport,
} from "@/features/data-transfer/import-service";
import { importSchema } from "@/features/data-transfer/schema";
import { getToday } from "@/features/settings/service";
import { runUserAction } from "@/lib/actions/run-user-action";

export async function previewImportAction(input: unknown) {
  return runUserAction(
    importSchema,
    input,
    async ({ db, userId }, file) =>
      previewImport(db, userId, file, await getToday(db, userId)),
    { revalidate: false, limit: "transfer" },
  );
}

export async function runImportAction(input: unknown) {
  return runUserAction(
    importSchema,
    input,
    async ({ db, userId }, file) =>
      runImport(db, userId, file, await getToday(db, userId)),
    { limit: "transfer" },
  );
}
