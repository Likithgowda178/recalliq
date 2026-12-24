import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { confidenceRating } from "./enums";
import { problems } from "./problems";

/**
 * One row for each completed revision. The app only ever adds rows, so the
 * history stays as it was even when the schedule changes later.
 */
export const revisionHistory = pgTable(
  "revision_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Empty after the problem is deleted. The title below stays. */
    problemId: uuid("problem_id").references(() => problems.id, {
      onDelete: "set null",
    }),
    problemTitle: text("problem_title").notNull(),
    confidence: confidenceRating("confidence").notNull(),
    /** Calendar days in the user's time zone at that moment. */
    dueOn: date("due_on", { mode: "string" }).notNull(),
    revisedOn: date("revised_on", { mode: "string" }).notNull(),
    nextOn: date("next_on", { mode: "string" }).notNull(),
    intervalDays: smallint("interval_days").notNull(),
    stepBefore: smallint("step_before").notNull(),
    stepAfter: smallint("step_after").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("revision_history_user_revised_idx").on(
      table.userId,
      table.revisedOn,
    ),
    index("revision_history_user_created_idx").on(
      table.userId,
      table.createdAt,
    ),
    index("revision_history_problem_id_idx").on(table.problemId),
    check(
      "revision_history_days_check",
      sql`${table.revisedOn} >= ${table.dueOn} and ${table.nextOn} > ${table.revisedOn}`,
    ),
  ],
);
