CREATE TYPE "public"."ai_failure" AS ENUM('unavailable', 'configuration', 'timeout', 'refused', 'too_long', 'invalid');--> statement-breakpoint
CREATE TYPE "public"."ai_generation_status" AS ENUM('running', 'succeeded', 'failed');--> statement-breakpoint
CREATE TYPE "public"."ai_note_status" AS ENUM('draft', 'saved', 'archived');--> statement-breakpoint
CREATE TABLE "ai_generations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text,
	"user_problem_id" uuid,
	"status" "ai_generation_status" DEFAULT 'running' NOT NULL,
	"failure" "ai_failure",
	"note_id" uuid,
	"ai_model" text NOT NULL,
	"input_tokens" integer,
	"output_tokens" integer,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	CONSTRAINT "ai_generations_state_check" CHECK (("ai_generations"."status" = 'running') = ("ai_generations"."finished_at" is null) and ("ai_generations"."status" = 'failed') = ("ai_generations"."failure" is not null))
);
--> statement-breakpoint
CREATE TABLE "ai_revision_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"user_problem_id" uuid,
	"problem_title" text NOT NULL,
	"revision_record_id" uuid,
	"status" "ai_note_status" DEFAULT 'draft' NOT NULL,
	"problem_overview" text NOT NULL,
	"key_concept" text NOT NULL,
	"intuition" text NOT NULL,
	"approach" text[] NOT NULL,
	"pattern_identification" text NOT NULL,
	"pattern_recognition" text[] NOT NULL,
	"when_to_use" text[] NOT NULL,
	"when_not_to_use" text[] NOT NULL,
	"tricks" text[] NOT NULL,
	"problem_observations" text[] NOT NULL,
	"edge_cases" text[] NOT NULL,
	"time_complexity" text NOT NULL,
	"space_complexity" text NOT NULL,
	"common_mistakes" text[] NOT NULL,
	"quick_revision" text[] NOT NULL,
	"self_assessment" jsonb NOT NULL,
	"uncertainties" text[] NOT NULL,
	"raw_structured_output" jsonb NOT NULL,
	"ai_model" text NOT NULL,
	"edited_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_generations" ADD CONSTRAINT "ai_generations_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_generations" ADD CONSTRAINT "ai_generations_user_problem_id_user_problems_id_fk" FOREIGN KEY ("user_problem_id") REFERENCES "public"."user_problems"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_generations" ADD CONSTRAINT "ai_generations_note_id_ai_revision_notes_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."ai_revision_notes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_revision_notes" ADD CONSTRAINT "ai_revision_notes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_revision_notes" ADD CONSTRAINT "ai_revision_notes_user_problem_id_user_problems_id_fk" FOREIGN KEY ("user_problem_id") REFERENCES "public"."user_problems"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_revision_notes" ADD CONSTRAINT "ai_revision_notes_revision_record_id_revision_history_id_fk" FOREIGN KEY ("revision_record_id") REFERENCES "public"."revision_history"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ai_generations_one_running" ON "ai_generations" USING btree ("user_id") WHERE "ai_generations"."status" = 'running';--> statement-breakpoint
CREATE INDEX "ai_generations_user_started_idx" ON "ai_generations" USING btree ("user_id","started_at");--> statement-breakpoint
CREATE INDEX "ai_generations_started_idx" ON "ai_generations" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "ai_generations_user_problem_idx" ON "ai_generations" USING btree ("user_problem_id");--> statement-breakpoint
CREATE INDEX "ai_generations_note_idx" ON "ai_generations" USING btree ("note_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ai_revision_notes_one_saved" ON "ai_revision_notes" USING btree ("user_problem_id") WHERE "ai_revision_notes"."status" = 'saved';--> statement-breakpoint
CREATE UNIQUE INDEX "ai_revision_notes_one_draft" ON "ai_revision_notes" USING btree ("user_problem_id") WHERE "ai_revision_notes"."status" = 'draft';--> statement-breakpoint
CREATE INDEX "ai_revision_notes_user_updated_idx" ON "ai_revision_notes" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "ai_revision_notes_user_problem_idx" ON "ai_revision_notes" USING btree ("user_problem_id");--> statement-breakpoint
CREATE INDEX "ai_revision_notes_revision_idx" ON "ai_revision_notes" USING btree ("revision_record_id");