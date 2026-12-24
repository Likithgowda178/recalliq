import { z } from "zod";

import {
  dateFormats,
  importFields,
  MAX_COLUMNS,
  MAX_FILE_BYTES,
  type ColumnMapping,
  type ImportFieldId,
} from "@/features/data-transfer/import-fields";

const column = z
  .number()
  .int()
  .min(0)
  .max(MAX_COLUMNS - 1)
  .nullable();

const mappingSchema = z
  .object(
    Object.fromEntries(importFields.map(({ id }) => [id, column])) as Record<
      ImportFieldId,
      typeof column
    >,
  )
  .superRefine((mapping: ColumnMapping, context) => {
    for (const field of importFields) {
      if ("required" in field && mapping[field.id] === null) {
        context.addIssue({
          code: "custom",
          message: `Choose the column for ${field.label}.`,
        });
      }
    }
  });

export const importSchema = z.object({
  // Counted in characters here, which is never more than the size in bytes.
  csv: z.string().max(MAX_FILE_BYTES, "The file is larger than 1 MB."),
  mapping: mappingSchema,
  dateFormat: z.enum(dateFormats),
});

export type ImportInput = z.output<typeof importSchema>;
