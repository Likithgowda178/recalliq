CREATE TYPE "public"."goal_kind" AS ENUM('solve', 'revise', 'custom');--> statement-breakpoint
CREATE TYPE "public"."goal_period" AS ENUM('day', 'week');--> statement-breakpoint
CREATE TYPE "public"."mistake_category" AS ENUM('conceptual', 'wrong_approach', 'logic_error', 'implementation_error', 'edge_case', 'time_limit', 'memory_limit', 'complexity', 'debugging');--> statement-breakpoint
CREATE TYPE "public"."solve_method" AS ENUM('independent', 'with_hints', 'from_solution');--> statement-breakpoint
CREATE TABLE "study_goals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"kind" "goal_kind" NOT NULL,
	"period" "goal_period" NOT NULL,
	"starts_on" date NOT NULL,
	"target" smallint,
	"title" text,
	"completed_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_goals_content_check" CHECK (case when "study_goals"."kind" = 'custom'
        then "study_goals"."title" is not null and "study_goals"."target" is null
        else "study_goals"."target" between 1 and 500 and "study_goals"."title" is null and "study_goals"."completed_on" is null
      end),
	CONSTRAINT "study_goals_week_check" CHECK ("study_goals"."period" = 'day' or extract(isodow from "study_goals"."starts_on") = 1)
);
--> statement-breakpoint
CREATE TABLE "mistake_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mistake_id" uuid NOT NULL,
	"category" "mistake_category" NOT NULL,
	"description" text NOT NULL,
	"understanding" text,
	"prevention" text,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"replaced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mistakes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"problem_id" uuid,
	"problem_title" text,
	"topic_id" uuid,
	"category" "mistake_category" NOT NULL,
	"description" text NOT NULL,
	"understanding" text,
	"prevention" text,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"occurred_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pattern_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "pattern_groups_slug_unique" UNIQUE("slug"),
	CONSTRAINT "pattern_groups_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "problem_pattern_groups" (
	"problem_id" uuid NOT NULL,
	"group_id" uuid NOT NULL,
	CONSTRAINT "problem_pattern_groups_problem_id_group_id_pk" PRIMARY KEY("problem_id","group_id")
);
--> statement-breakpoint
ALTER TABLE "patterns" ADD COLUMN "group_id" uuid;--> statement-breakpoint
ALTER TABLE "topics" ADD COLUMN "group_id" uuid;--> statement-breakpoint
ALTER TABLE "user_problems" ADD COLUMN "solved_how" "solve_method";--> statement-breakpoint
ALTER TABLE "user_problems" ADD COLUMN "attempts" smallint;--> statement-breakpoint
ALTER TABLE "study_goals" ADD CONSTRAINT "study_goals_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mistake_versions" ADD CONSTRAINT "mistake_versions_mistake_id_mistakes_id_fk" FOREIGN KEY ("mistake_id") REFERENCES "public"."mistakes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mistakes" ADD CONSTRAINT "mistakes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mistakes" ADD CONSTRAINT "mistakes_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mistakes" ADD CONSTRAINT "mistakes_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "problem_pattern_groups" ADD CONSTRAINT "problem_pattern_groups_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "problem_pattern_groups" ADD CONSTRAINT "problem_pattern_groups_group_id_pattern_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."pattern_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "study_goals_user_starts_idx" ON "study_goals" USING btree ("user_id","starts_on");--> statement-breakpoint
CREATE UNIQUE INDEX "study_goals_target_key" ON "study_goals" USING btree ("user_id","period","starts_on","kind") WHERE "study_goals"."kind" <> 'custom';--> statement-breakpoint
CREATE INDEX "mistake_versions_mistake_idx" ON "mistake_versions" USING btree ("mistake_id","replaced_at");--> statement-breakpoint
CREATE INDEX "mistakes_user_occurred_idx" ON "mistakes" USING btree ("user_id","occurred_on");--> statement-breakpoint
CREATE INDEX "mistakes_user_category_idx" ON "mistakes" USING btree ("user_id","category");--> statement-breakpoint
CREATE INDEX "mistakes_problem_id_idx" ON "mistakes" USING btree ("problem_id");--> statement-breakpoint
CREATE INDEX "mistakes_topic_id_idx" ON "mistakes" USING btree ("topic_id");--> statement-breakpoint
CREATE INDEX "mistakes_tags_idx" ON "mistakes" USING gin ("tags");--> statement-breakpoint
CREATE INDEX "problem_pattern_groups_group_id_idx" ON "problem_pattern_groups" USING btree ("group_id");--> statement-breakpoint
ALTER TABLE "patterns" ADD CONSTRAINT "patterns_group_id_pattern_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."pattern_groups"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topics" ADD CONSTRAINT "topics_group_id_pattern_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."pattern_groups"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_problems" ADD CONSTRAINT "user_problems_solved_how_check" CHECK ("user_problems"."solved_how" is null or "user_problems"."status" = 'solved');--> statement-breakpoint
ALTER TABLE "user_problems" ADD CONSTRAINT "user_problems_attempts_check" CHECK ("user_problems"."attempts" between 1 and 99);