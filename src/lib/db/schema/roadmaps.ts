import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { roadmapCategory } from "./enums";
import { problems } from "./problems";

/** A roadmap without an owner is curated and read-only in the app. */
export const roadmaps = pgTable(
  "roadmaps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id").references(() => user.id, {
      onDelete: "cascade",
    }),
    /** Set for curated roadmaps only, so the seed script can find them. */
    slug: text("slug").unique(),
    title: text("title").notNull(),
    description: text("description"),
    category: roadmapCategory("category").notNull(),
    sourceName: text("source_name"),
    sourceUrl: text("source_url"),
    position: smallint("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("roadmaps_owner_id_idx").on(table.ownerId),
    check(
      "roadmaps_owner_or_slug_check",
      sql`(${table.ownerId} is null) = (${table.slug} is not null)`,
    ),
  ],
);

export const roadmapSections = pgTable(
  "roadmap_sections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    roadmapId: uuid("roadmap_id")
      .notNull()
      .references(() => roadmaps.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    position: smallint("position").notNull(),
  },
  (table) => [
    // Target of the composite foreign key below.
    unique("roadmap_sections_roadmap_id_id_key").on(table.roadmapId, table.id),
  ],
);

/** Places a master problem in a section. A roadmap lists a problem once. */
export const roadmapProblems = pgTable(
  "roadmap_problems",
  {
    roadmapId: uuid("roadmap_id").notNull(),
    sectionId: uuid("section_id").notNull(),
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.roadmapId, table.problemId] }),
    // Guarantees that the section belongs to the same roadmap.
    foreignKey({
      name: "roadmap_problems_section_fk",
      columns: [table.roadmapId, table.sectionId],
      foreignColumns: [roadmapSections.roadmapId, roadmapSections.id],
    }).onDelete("cascade"),
    index("roadmap_problems_section_id_idx").on(table.sectionId),
    index("roadmap_problems_problem_id_idx").on(table.problemId),
  ],
);

/** Roadmaps a user has started. Progress itself comes from user_problems. */
export const userRoadmaps = pgTable(
  "user_roadmaps",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    roadmapId: uuid("roadmap_id")
      .notNull()
      .references(() => roadmaps.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.roadmapId] }),
    index("user_roadmaps_roadmap_id_idx").on(table.roadmapId),
  ],
);
