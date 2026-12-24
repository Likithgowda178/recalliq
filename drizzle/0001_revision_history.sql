CREATE TYPE "public"."confidence_rating" AS ENUM('easy', 'needed_hints', 'forgot');--> statement-breakpoint
CREATE TABLE "revision_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"problem_id" uuid,
	"problem_title" text NOT NULL,
	"confidence" "confidence_rating" NOT NULL,
	"due_on" date NOT NULL,
	"revised_on" date NOT NULL,
	"next_on" date NOT NULL,
	"interval_days" smallint NOT NULL,
	"step_before" smallint NOT NULL,
	"step_after" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "revision_history_days_check" CHECK ("revision_history"."revised_on" >= "revision_history"."due_on" and "revision_history"."next_on" > "revision_history"."revised_on")
);
--> statement-breakpoint
ALTER TABLE "user_profile" ADD COLUMN "revision_intervals" smallint[] DEFAULT '{1,3,7,14,30,60}'::smallint[] NOT NULL;--> statement-breakpoint
ALTER TABLE "user_problems" ADD COLUMN "revision_step" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "revision_history" ADD CONSTRAINT "revision_history_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revision_history" ADD CONSTRAINT "revision_history_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "revision_history_user_revised_idx" ON "revision_history" USING btree ("user_id","revised_on");--> statement-breakpoint
CREATE INDEX "revision_history_user_created_idx" ON "revision_history" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "revision_history_problem_id_idx" ON "revision_history" USING btree ("problem_id");--> statement-breakpoint
ALTER TABLE "user_profile" ADD CONSTRAINT "user_profile_revision_intervals_check" CHECK (cardinality("user_profile"."revision_intervals") between 2 and 12 and 1 <= all("user_profile"."revision_intervals"));--> statement-breakpoint
ALTER TABLE "user_problems" ADD CONSTRAINT "user_problems_revise_on_check" CHECK ("user_problems"."revise_on" is null or "user_problems"."status" = 'solved');--> statement-breakpoint
ALTER TABLE "user_problems" ADD CONSTRAINT "user_problems_revision_step_check" CHECK ("user_problems"."revision_step" >= 0);