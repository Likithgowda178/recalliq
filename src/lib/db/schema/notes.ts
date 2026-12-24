import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { problems, topics } from "./problems";

/**
 * Notes written by the user. AI-generated revision notes have a table of
 * their own, `ai_revision_notes`, so nothing generated can overwrite a row here.
 */
export const personalNotes = pgTable(
  "personal_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Empty for standalone notes, and after the problem is deleted. */
    problemId: uuid("problem_id").references(() => problems.id, {
      onDelete: "set null",
    }),
    topicId: uuid("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    /** Markdown source. */
    content: text("content").notNull().default(""),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    isFavorite: boolean("is_favorite").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("personal_notes_user_updated_idx").on(table.userId, table.updatedAt),
    index("personal_notes_problem_id_idx").on(table.problemId),
    index("personal_notes_topic_id_idx").on(table.topicId),
    index("personal_notes_tags_idx").using("gin", table.tags),
  ],
);
