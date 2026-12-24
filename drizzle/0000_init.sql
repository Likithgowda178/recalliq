CREATE TYPE "public"."difficulty" AS ENUM('easy', 'medium', 'hard');--> statement-breakpoint
CREATE TYPE "public"."platform" AS ENUM('leetcode', 'geeksforgeeks', 'codeforces', 'codechef', 'hackerrank', 'other');--> statement-breakpoint
CREATE TYPE "public"."problem_status" AS ENUM('not_started', 'attempted', 'solved');--> statement-breakpoint
CREATE TYPE "public"."roadmap_category" AS ENUM('full_course', 'interview_prep', 'quick_prep', 'custom');--> statement-breakpoint
CREATE TYPE "public"."theme_preference" AS ENUM('light', 'dark', 'system');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "user_profile" (
	"user_id" text PRIMARY KEY NOT NULL,
	"college" text,
	"graduation_year" smallint,
	"daily_target" smallint DEFAULT 2 NOT NULL,
	"time_zone" text DEFAULT 'UTC' NOT NULL,
	"theme" "theme_preference" DEFAULT 'system' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_profile_daily_target_check" CHECK ("user_profile"."daily_target" between 1 and 50)
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "personal_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"problem_id" uuid,
	"topic_id" uuid,
	"title" text NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"is_favorite" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patterns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "patterns_slug_unique" UNIQUE("slug"),
	CONSTRAINT "patterns_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "problem_topics" (
	"problem_id" uuid NOT NULL,
	"topic_id" uuid NOT NULL,
	CONSTRAINT "problem_topics_problem_id_topic_id_pk" PRIMARY KEY("problem_id","topic_id")
);
--> statement-breakpoint
CREATE TABLE "problems" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text,
	"title" text NOT NULL,
	"title_key" text NOT NULL,
	"url" text,
	"url_key" text,
	"platform" "platform" NOT NULL,
	"difficulty" "difficulty" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "topics_slug_unique" UNIQUE("slug"),
	CONSTRAINT "topics_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "user_problems" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"problem_id" uuid NOT NULL,
	"status" "problem_status" DEFAULT 'not_started' NOT NULL,
	"status_changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"attempted_on" date,
	"solved_on" date,
	"revise_on" date,
	"pattern_id" uuid,
	"time_complexity" text,
	"space_complexity" text,
	"remarks" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_problems_solved_on_check" CHECK (("user_problems"."status" = 'solved') = ("user_problems"."solved_on" is not null))
);
--> statement-breakpoint
CREATE TABLE "roadmap_problems" (
	"roadmap_id" uuid NOT NULL,
	"section_id" uuid NOT NULL,
	"problem_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "roadmap_problems_roadmap_id_problem_id_pk" PRIMARY KEY("roadmap_id","problem_id")
);
--> statement-breakpoint
CREATE TABLE "roadmap_sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"roadmap_id" uuid NOT NULL,
	"title" text NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "roadmap_sections_roadmap_id_id_key" UNIQUE("roadmap_id","id")
);
--> statement-breakpoint
CREATE TABLE "roadmaps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text,
	"slug" text,
	"title" text NOT NULL,
	"description" text,
	"category" "roadmap_category" NOT NULL,
	"source_name" text,
	"source_url" text,
	"position" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roadmaps_slug_unique" UNIQUE("slug"),
	CONSTRAINT "roadmaps_owner_or_slug_check" CHECK (("roadmaps"."owner_id" is null) = ("roadmaps"."slug" is not null))
);
--> statement-breakpoint
CREATE TABLE "user_roadmaps" (
	"user_id" text NOT NULL,
	"roadmap_id" uuid NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_roadmaps_user_id_roadmap_id_pk" PRIMARY KEY("user_id","roadmap_id")
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profile" ADD CONSTRAINT "user_profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_notes" ADD CONSTRAINT "personal_notes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_notes" ADD CONSTRAINT "personal_notes_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_notes" ADD CONSTRAINT "personal_notes_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "problem_topics" ADD CONSTRAINT "problem_topics_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "problem_topics" ADD CONSTRAINT "problem_topics_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "problems" ADD CONSTRAINT "problems_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_problems" ADD CONSTRAINT "user_problems_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_problems" ADD CONSTRAINT "user_problems_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_problems" ADD CONSTRAINT "user_problems_pattern_id_patterns_id_fk" FOREIGN KEY ("pattern_id") REFERENCES "public"."patterns"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_problems" ADD CONSTRAINT "roadmap_problems_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_problems" ADD CONSTRAINT "roadmap_problems_section_fk" FOREIGN KEY ("roadmap_id","section_id") REFERENCES "public"."roadmap_sections"("roadmap_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_sections" ADD CONSTRAINT "roadmap_sections_roadmap_id_roadmaps_id_fk" FOREIGN KEY ("roadmap_id") REFERENCES "public"."roadmaps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmaps" ADD CONSTRAINT "roadmaps_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roadmaps" ADD CONSTRAINT "user_roadmaps_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roadmaps" ADD CONSTRAINT "user_roadmaps_roadmap_id_roadmaps_id_fk" FOREIGN KEY ("roadmap_id") REFERENCES "public"."roadmaps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_id_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_user_id_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "personal_notes_user_updated_idx" ON "personal_notes" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "personal_notes_problem_id_idx" ON "personal_notes" USING btree ("problem_id");--> statement-breakpoint
CREATE INDEX "personal_notes_topic_id_idx" ON "personal_notes" USING btree ("topic_id");--> statement-breakpoint
CREATE INDEX "personal_notes_tags_idx" ON "personal_notes" USING gin ("tags");--> statement-breakpoint
CREATE INDEX "problem_topics_topic_id_idx" ON "problem_topics" USING btree ("topic_id");--> statement-breakpoint
CREATE UNIQUE INDEX "problems_catalogue_url_key" ON "problems" USING btree ("url_key") WHERE "problems"."owner_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "problems_owner_url_key" ON "problems" USING btree ("owner_id","url_key") WHERE "problems"."owner_id" is not null;--> statement-breakpoint
CREATE INDEX "problems_title_key_idx" ON "problems" USING btree ("title_key","platform");--> statement-breakpoint
CREATE UNIQUE INDEX "user_problems_user_problem_key" ON "user_problems" USING btree ("user_id","problem_id");--> statement-breakpoint
CREATE INDEX "user_problems_problem_id_idx" ON "user_problems" USING btree ("problem_id");--> statement-breakpoint
CREATE INDEX "user_problems_user_status_idx" ON "user_problems" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "user_problems_user_created_idx" ON "user_problems" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "user_problems_user_solved_idx" ON "user_problems" USING btree ("user_id","solved_on");--> statement-breakpoint
CREATE INDEX "user_problems_user_revise_idx" ON "user_problems" USING btree ("user_id","revise_on");--> statement-breakpoint
CREATE INDEX "roadmap_problems_section_id_idx" ON "roadmap_problems" USING btree ("section_id");--> statement-breakpoint
CREATE INDEX "roadmap_problems_problem_id_idx" ON "roadmap_problems" USING btree ("problem_id");--> statement-breakpoint
CREATE INDEX "roadmaps_owner_id_idx" ON "roadmaps" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "user_roadmaps_roadmap_id_idx" ON "user_roadmaps" USING btree ("roadmap_id");