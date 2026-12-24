import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { aiFailure, aiGenerationStatus, aiNoteStatus } from "./enums";
import { userProblems } from "./problems";
import { revisionHistory } from "./revisions";

const list = (name: string) => text(name).array().notNull();
const moment = (name: string) => timestamp(name, { withTimezone: true });

/**
 * Revision notes written by AI. They never share a row, a column or a link
 * with `personal_notes`, which holds what the user wrote.
 */
export const aiRevisionNotes = pgTable(
  "ai_revision_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Empty after the problem leaves the user's list. The title stays. */
    userProblemId: uuid("user_problem_id").references(() => userProblems.id, {
      onDelete: "set null",
    }),
    problemTitle: text("problem_title").notNull(),
    /** The latest completed revision when the note was generated, if any. */
    revisionRecordId: uuid("revision_record_id").references(
      () => revisionHistory.id,
      { onDelete: "set null" },
    ),
    status: aiNoteStatus("status").notNull().default("draft"),

    problemOverview: text("problem_overview").notNull(),
    keyConcept: text("key_concept").notNull(),
    intuition: text("intuition").notNull(),
    approach: list("approach"),
    patternIdentification: text("pattern_identification").notNull(),
    patternRecognition: list("pattern_recognition"),
    whenToUse: list("when_to_use"),
    whenNotToUse: list("when_not_to_use"),
    /** Tricks of the pattern in general. */
    tricks: list("tricks"),
    /** Observations that hold for this problem only. */
    problemObservations: list("problem_observations"),
    edgeCases: list("edge_cases"),
    timeComplexity: text("time_complexity").notNull(),
    spaceComplexity: text("space_complexity").notNull(),
    commonMistakes: list("common_mistakes"),
    quickRevision: list("quick_revision"),
    selfAssessment: jsonb("self_assessment")
      .$type<{ question: string; answer: string }[]>()
      .notNull(),
    /** What the model was not sure about. */
    uncertainties: list("uncertainties"),
    /** The checked answer as it was generated. Edits never change it. */
    rawStructuredOutput: jsonb("raw_structured_output").notNull(),
    aiModel: text("ai_model").notNull(),

    /** Set when the user changes the text. */
    editedAt: moment("edited_at"),
    createdAt: moment("created_at").notNull().defaultNow(),
    updatedAt: moment("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    // At most one saved note and one waiting draft for each problem.
    uniqueIndex("ai_revision_notes_one_saved")
      .on(table.userProblemId)
      .where(sql`${table.status} = 'saved'`),
    uniqueIndex("ai_revision_notes_one_draft")
      .on(table.userProblemId)
      .where(sql`${table.status} = 'draft'`),
    index("ai_revision_notes_user_updated_idx").on(
      table.userId,
      table.updatedAt,
    ),
    index("ai_revision_notes_user_problem_idx").on(table.userProblemId),
    index("ai_revision_notes_revision_idx").on(table.revisionRecordId),
  ],
);

/**
 * One row for each request to generate. It shows progress, limits use and
 * counts tokens. It holds no text from the user or the model.
 */
export const aiGenerations = pgTable(
  "ai_generations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /**
     * Empty after the account is deleted. The row stays without a name, or a
     * new account could start again below the daily limit for the whole app.
     */
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    userProblemId: uuid("user_problem_id").references(() => userProblems.id, {
      onDelete: "set null",
    }),
    status: aiGenerationStatus("status").notNull().default("running"),
    failure: aiFailure("failure"),
    /** The draft it made. Empty again once that note is deleted. */
    noteId: uuid("note_id").references(() => aiRevisionNotes.id, {
      onDelete: "set null",
    }),
    aiModel: text("ai_model").notNull(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    startedAt: moment("started_at").notNull().defaultNow(),
    finishedAt: moment("finished_at"),
  },
  (table) => [
    uniqueIndex("ai_generations_one_running")
      .on(table.userId)
      .where(sql`${table.status} = 'running'`),
    index("ai_generations_user_started_idx").on(table.userId, table.startedAt),
    index("ai_generations_started_idx").on(table.startedAt),
    index("ai_generations_user_problem_idx").on(table.userProblemId),
    index("ai_generations_note_idx").on(table.noteId),
    check(
      "ai_generations_state_check",
      sql`(${table.status} = 'running') = (${table.finishedAt} is null) and (${table.status} = 'failed') = (${table.failure} is not null)`,
    ),
  ],
);
