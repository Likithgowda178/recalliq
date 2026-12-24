import { sql } from "drizzle-orm";
import {
  date,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { mistakeCategory } from "./enums";
import { problems, topics } from "./problems";

/** What the user wrote. The same in a mistake and in its earlier versions. */
const contentColumns = {
  category: mistakeCategory("category").notNull(),
  /** What went wrong. */
  description: text("description").notNull(),
  /** What is really true. */
  understanding: text("understanding"),
  /** How to avoid it next time. */
  prevention: text("prevention"),
  tags: text("tags")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
};

/** A problem can have any number of mistakes. A new one never replaces another. */
export const mistakes = pgTable(
  "mistakes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Empty after the problem is deleted. The title below stays. */
    problemId: uuid("problem_id").references(() => problems.id, {
      onDelete: "set null",
    }),
    problemTitle: text("problem_title"),
    topicId: uuid("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    ...contentColumns,
    /** The calendar day in the user's time zone. */
    occurredOn: date("occurred_on", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("mistakes_user_occurred_idx").on(table.userId, table.occurredOn),
    index("mistakes_user_category_idx").on(table.userId, table.category),
    index("mistakes_problem_id_idx").on(table.problemId),
    index("mistakes_topic_id_idx").on(table.topicId),
    index("mistakes_tags_idx").using("gin", table.tags),
  ],
);

/**
 * How a mistake read before each edit. The app only ever adds rows, so an edit
 * cannot erase what was first written down.
 */
export const mistakeVersions = pgTable(
  "mistake_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mistakeId: uuid("mistake_id")
      .notNull()
      .references(() => mistakes.id, { onDelete: "cascade" }),
    ...contentColumns,
    replacedAt: timestamp("replaced_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("mistake_versions_mistake_idx").on(table.mistakeId, table.replacedAt),
  ],
);
