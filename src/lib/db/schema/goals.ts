import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { goalKind, goalPeriod } from "./enums";

/**
 * What the user plans for a day or a week. Progress on "solve" and "revise"
 * goals is counted from problems and revisions, and never stored here. Planned
 * revisions are not goals either: their dates stay in user_problems.
 */
export const studyGoals = pgTable(
  "study_goals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: goalKind("kind").notNull(),
    period: goalPeriod("period").notNull(),
    /** The day, or the Monday of the week, in the user's time zone. */
    startsOn: date("starts_on", { mode: "string" }).notNull(),
    /** For "solve" and "revise". */
    target: smallint("target"),
    /** For "custom", such as "Read about segment trees". */
    title: text("title"),
    /** For "custom", which the user ticks off. */
    completedOn: date("completed_on", { mode: "string" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("study_goals_user_starts_idx").on(table.userId, table.startsOn),
    // Two targets of one kind for the same time would contradict each other.
    uniqueIndex("study_goals_target_key")
      .on(table.userId, table.period, table.startsOn, table.kind)
      .where(sql`${table.kind} <> 'custom'`),
    check(
      "study_goals_content_check",
      sql`case when ${table.kind} = 'custom'
        then ${table.title} is not null and ${table.target} is null
        else ${table.target} between 1 and 500 and ${table.title} is null and ${table.completedOn} is null
      end`,
    ),
    check(
      "study_goals_week_check",
      sql`${table.period} = 'day' or extract(isodow from ${table.startsOn}) = 1`,
    ),
  ],
);
