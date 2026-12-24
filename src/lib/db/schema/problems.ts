import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { difficulty, platform, problemStatus, solveMethod } from "./enums";

/**
 * The patterns that Pattern Mastery reports on. Reference data, loaded by
 * `npm run db:seed`. The more specific `patterns` below belong to a group.
 */
export const patternGroups = pgTable("pattern_groups", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
  position: smallint("position").notNull(),
});

const patternGroupId = () =>
  uuid("group_id").references(() => patternGroups.id, {
    onDelete: "set null",
  });

/** Reference data, loaded by `npm run db:seed`. */
export const topics = pgTable("topics", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull().unique(),
  position: smallint("position").notNull(),
  /** The pattern this topic stands for, if it stands for one. */
  groupId: patternGroupId(),
});

/** Reference data, loaded by `npm run db:seed`. */
export const patterns = pgTable("patterns", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull().unique(),
  position: smallint("position").notNull(),
  /** Empty where no group fits, or where it depends on the problem. */
  groupId: patternGroupId(),
});

/**
 * Master problem records. A row without an owner belongs to the shared
 * catalogue and is read-only in the app. A row with an owner was added by
 * that user and is visible only to them.
 */
export const problems = pgTable(
  "problems",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id").references(() => user.id, {
      onDelete: "cascade",
    }),
    title: text("title").notNull(),
    /** Lower-case letters and digits only, for finding likely duplicates. */
    titleKey: text("title_key").notNull(),
    url: text("url"),
    /** One spelling per page, for exact duplicate detection. */
    urlKey: text("url_key"),
    platform: platform("platform").notNull(),
    difficulty: difficulty("difficulty").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("problems_catalogue_url_key")
      .on(table.urlKey)
      .where(sql`${table.ownerId} is null`),
    uniqueIndex("problems_owner_url_key")
      .on(table.ownerId, table.urlKey)
      .where(sql`${table.ownerId} is not null`),
    index("problems_title_key_idx").on(table.titleKey, table.platform),
  ],
);

export const problemTopics = pgTable(
  "problem_topics",
  {
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id, { onDelete: "cascade" }),
    topicId: uuid("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "restrict" }),
  },
  (table) => [
    primaryKey({ columns: [table.problemId, table.topicId] }),
    index("problem_topics_topic_id_idx").on(table.topicId),
  ],
);

/**
 * The patterns of catalogue problems, loaded by the seed script. Problems that
 * users add get theirs from their topics and primary pattern.
 */
export const problemPatternGroups = pgTable(
  "problem_pattern_groups",
  {
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id, { onDelete: "cascade" }),
    groupId: uuid("group_id")
      .notNull()
      .references(() => patternGroups.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.problemId, table.groupId] }),
    index("problem_pattern_groups_group_id_idx").on(table.groupId),
  ],
);

/**
 * One user's progress on one problem. Dates without a time are calendar days
 * in that user's time zone, and the dashboard derives streaks from them.
 */
export const userProblems = pgTable(
  "user_problems",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id, { onDelete: "cascade" }),
    status: problemStatus("status").notNull().default("not_started"),
    statusChangedAt: timestamp("status_changed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    attemptedOn: date("attempted_on", { mode: "string" }),
    solvedOn: date("solved_on", { mode: "string" }),
    /** Empty until the user says so. Never guessed. */
    solvedHow: solveMethod("solved_how"),
    /** How many tries it took, if the user counted. */
    attempts: smallint("attempts"),
    /**
     * The next revision. There is one row for each user and problem, so a
     * problem can never have two dates waiting.
     */
    reviseOn: date("revise_on", { mode: "string" }),
    /** Position in the user's intervals. A success moves it one further. */
    revisionStep: smallint("revision_step").notNull().default(0),
    patternId: uuid("pattern_id").references(() => patterns.id, {
      onDelete: "set null",
    }),
    timeComplexity: text("time_complexity"),
    spaceComplexity: text("space_complexity"),
    remarks: text("remarks"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("user_problems_user_problem_key").on(
      table.userId,
      table.problemId,
    ),
    index("user_problems_problem_id_idx").on(table.problemId),
    index("user_problems_user_status_idx").on(table.userId, table.status),
    index("user_problems_user_created_idx").on(table.userId, table.createdAt),
    index("user_problems_user_solved_idx").on(table.userId, table.solvedOn),
    index("user_problems_user_revise_idx").on(table.userId, table.reviseOn),
    check(
      "user_problems_solved_on_check",
      sql`(${table.status} = 'solved') = (${table.solvedOn} is not null)`,
    ),
    check(
      "user_problems_revise_on_check",
      sql`${table.reviseOn} is null or ${table.status} = 'solved'`,
    ),
    check(
      "user_problems_solved_how_check",
      sql`${table.solvedHow} is null or ${table.status} = 'solved'`,
    ),
    check(
      "user_problems_attempts_check",
      sql`${table.attempts} between 1 and 99`,
    ),
    check("user_problems_revision_step_check", sql`${table.revisionStep} >= 0`),
  ],
);
