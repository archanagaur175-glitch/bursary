CREATE TYPE "public"."application_stage" AS ENUM('saved', 'preparing', 'submitted', 'interview', 'offer', 'rejected', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."approval_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."award_type" AS ENUM('one_time', 'renewable', 'full_ride', 'tuition_only', 'stipend', 'fellowship', 'grant');--> statement-breakpoint
CREATE TYPE "public"."document_parser" AS ENUM('jsonld', 'rss', 'html');--> statement-breakpoint
CREATE TYPE "public"."document_status" AS ENUM('pending', 'parsed', 'failed', 'skipped');--> statement-breakpoint
CREATE TYPE "public"."education_level" AS ENUM('hs', 'ug', 'pg', 'phd');--> statement-breakpoint
CREATE TYPE "public"."effort_level" AS ENUM('no_essay', 'short_form', 'essay', 'essay_refs', 'full_portfolio');--> statement-breakpoint
CREATE TYPE "public"."recurrence" AS ENUM('annual', 'biannual', 'rolling', 'one_time', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."reminder_channel" AS ENUM('email', 'in_app');--> statement-breakpoint
CREATE TYPE "public"."reminder_status" AS ENUM('scheduled', 'sent', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."review_reason" AS ENUM('duplicate', 'low_confidence', 'missing_evidence', 'changed', 'manual');--> statement-breakpoint
CREATE TYPE "public"."review_status" AS ENUM('pending', 'approved', 'rejected', 'merged');--> statement-breakpoint
CREATE TYPE "public"."scholarship_status" AS ENUM('active', 'upcoming', 'rolling', 'closed', 'expected', 'unverified');--> statement-breakpoint
CREATE TYPE "public"."source_actor" AS ENUM('seed', 'pipeline', 'admin');--> statement-breakpoint
CREATE TYPE "public"."source_kind" AS ENUM('catalogue', 'database', 'university', 'government', 'foundation');--> statement-breakpoint
CREATE TYPE "public"."source_tier" AS ENUM('A', 'B', 'C');--> statement-breakpoint
CREATE TYPE "public"."verification_outcome" AS ENUM('verified', 'changed', 'unreachable', 'extracted', 'rejected');--> statement-breakpoint
CREATE TABLE "countries" (
	"code" char(2) PRIMARY KEY NOT NULL,
	"alpha3" char(3) NOT NULL,
	"name" text NOT NULL,
	"region" text,
	"subregion" text,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "countries_alpha3_unique" UNIQUE("alpha3")
);
--> statement-breakpoint
CREATE TABLE "disciplines" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"broad_code" text NOT NULL,
	"broad_name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "institutions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ror_id" text,
	"name" text NOT NULL,
	"country_code" char(2),
	"homepage_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "institutions_ror_id_unique" UNIQUE("ror_id")
);
--> statement-breakpoint
CREATE TABLE "source_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid NOT NULL,
	"url" text NOT NULL,
	"url_hash" char(64) NOT NULL,
	"canonical_url" text,
	"content_hash" char(64),
	"etag" text,
	"last_modified" text,
	"http_status" integer,
	"parser" "document_parser" DEFAULT 'html' NOT NULL,
	"status" "document_status" DEFAULT 'pending' NOT NULL,
	"error" text,
	"fetched_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"kind" "source_kind" NOT NULL,
	"tier" "source_tier" NOT NULL,
	"country" char(2),
	"base_url" text NOT NULL,
	"robots_url" text,
	"tos_url" text,
	"enabled" boolean DEFAULT false NOT NULL,
	"approval_status" "approval_status" DEFAULT 'pending' NOT NULL,
	"approved_at" timestamp with time zone,
	"approved_by" text,
	"robots_findings" text,
	"tos_findings" text,
	"rate_limit_ms" integer DEFAULT 1000 NOT NULL,
	"user_agent" text NOT NULL,
	"discovery" text DEFAULT 'manual' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sources_slug_unique" UNIQUE("slug"),
	CONSTRAINT "sources_rate_limit_min" CHECK ("sources"."rate_limit_ms" >= 1000),
	CONSTRAINT "sources_enabled_requires_approval" CHECK ("sources"."enabled" = false OR "sources"."approval_status" = 'approved')
);
--> statement-breakpoint
CREATE TABLE "scholarship_cycles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scholarship_id" uuid NOT NULL,
	"cycle_label" text NOT NULL,
	"opens_at" date,
	"deadline_at" date,
	"status" "scholarship_status" NOT NULL,
	"projected" boolean DEFAULT false NOT NULL,
	"source_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scholarship_eligibility" (
	"scholarship_id" uuid PRIMARY KEY NOT NULL,
	"levels" "education_level"[] NOT NULL,
	"citizenship_in" char(2)[] NOT NULL,
	"citizenship_not_in" char(2)[] NOT NULL,
	"residency_in" char(2)[] NOT NULL,
	"study_countries" char(2)[] NOT NULL,
	"institutions" text[] NOT NULL,
	"disciplines" text[] NOT NULL,
	"min_gpa" real,
	"gpa_scale" real,
	"age_min" integer,
	"age_max" integer,
	"need_based" boolean,
	"merit_based" boolean,
	"tags_required" text[] NOT NULL,
	"tags_any" text[] NOT NULL,
	"language" text[] NOT NULL,
	"notes" text,
	CONSTRAINT "eligibility_age_order" CHECK ("scholarship_eligibility"."age_min" <= "scholarship_eligibility"."age_max")
);
--> statement-breakpoint
CREATE TABLE "scholarship_evidence" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scholarship_id" uuid NOT NULL,
	"field_path" text NOT NULL,
	"snippet" text NOT NULL,
	"source_url" text NOT NULL,
	"content_hash" char(64),
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scholarship_evidence_snippet_length" CHECK (char_length("scholarship_evidence"."snippet") <= 400)
);
--> statement-breakpoint
CREATE TABLE "scholarships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"provider_name" text NOT NULL,
	"provider_country" char(2) NOT NULL,
	"provider_url" text NOT NULL,
	"provider_institution_id" uuid,
	"source_id" uuid,
	"source_url" text NOT NULL,
	"apply_url" text,
	"award_type" "award_type" NOT NULL,
	"amount_min" integer,
	"amount_max" integer,
	"currency" char(3),
	"awards_count" integer,
	"effort" "effort_level" NOT NULL,
	"effort_hours_est" integer,
	"status" "scholarship_status" NOT NULL,
	"recurrence" "recurrence" DEFAULT 'unknown' NOT NULL,
	"next_deadline" date,
	"deadline_checked_at" timestamp with time zone,
	"confidence" real DEFAULT 0.5 NOT NULL,
	"last_verified_at" date,
	"canonical_url" text NOT NULL,
	"canonical_hash" char(64) NOT NULL,
	"fingerprint" text NOT NULL,
	"embedding" vector(1536),
	"search_vector" "tsvector" GENERATED ALWAYS AS (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(provider_name, ''))) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "scholarships_slug_unique" UNIQUE("slug"),
	CONSTRAINT "scholarships_amount_order" CHECK ("scholarships"."amount_min" <= "scholarships"."amount_max"),
	CONSTRAINT "scholarships_amount_needs_currency" CHECK (("scholarships"."amount_min" IS NULL AND "scholarships"."amount_max" IS NULL) OR "scholarships"."currency" IS NOT NULL),
	CONSTRAINT "scholarships_confidence_range" CHECK ("scholarships"."confidence" >= 0 AND "scholarships"."confidence" <= 1)
);
--> statement-breakpoint
CREATE TABLE "review_queue" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scholarship_id" uuid,
	"source_id" uuid,
	"reason" "review_reason" NOT NULL,
	"status" "review_status" DEFAULT 'pending' NOT NULL,
	"notes" text,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"resolved_by" text,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scholarship_id" uuid,
	"source_id" uuid,
	"outcome" "verification_outcome" NOT NULL,
	"http_status" integer,
	"content_hash" char(64),
	"confidence" real,
	"notes" text,
	"actor" "source_actor" DEFAULT 'pipeline' NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "verification_confidence_range" CHECK ("verification_events"."confidence" IS NULL OR ("verification_events"."confidence" >= 0 AND "verification_events"."confidence" <= 1))
);
--> statement-breakpoint
CREATE TABLE "alert_digests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"saved_filter_id" uuid NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"sent_at" timestamp with time zone,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "application_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "application_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL,
	"label" text NOT NULL,
	"done" boolean DEFAULT false NOT NULL,
	"due_at" date,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"scholarship_id" uuid NOT NULL,
	"stage" "application_stage" DEFAULT 'saved' NOT NULL,
	"priority" smallint DEFAULT 0 NOT NULL,
	"deadline" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"link" text,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"education_level" "education_level",
	"citizenship" char(2),
	"residency" char(2),
	"study_countries" char(2)[],
	"disciplines" text[],
	"gpa" integer,
	"gpa_scale" integer,
	"age" integer,
	"need_based" boolean,
	"language_tests" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reminders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"application_id" uuid,
	"scholarship_id" uuid,
	"channel" "reminder_channel" DEFAULT 'email' NOT NULL,
	"status" "reminder_status" DEFAULT 'scheduled' NOT NULL,
	"send_at" timestamp with time zone NOT NULL,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_filters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"query" jsonb NOT NULL,
	"alerts_enabled" boolean DEFAULT false NOT NULL,
	"frequency" text DEFAULT 'weekly' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_scholarships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"scholarship_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "institutions" ADD CONSTRAINT "institutions_country_code_countries_code_fk" FOREIGN KEY ("country_code") REFERENCES "public"."countries"("code") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_documents" ADD CONSTRAINT "source_documents_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_country_countries_code_fk" FOREIGN KEY ("country") REFERENCES "public"."countries"("code") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scholarship_cycles" ADD CONSTRAINT "scholarship_cycles_scholarship_id_scholarships_id_fk" FOREIGN KEY ("scholarship_id") REFERENCES "public"."scholarships"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scholarship_eligibility" ADD CONSTRAINT "scholarship_eligibility_scholarship_id_scholarships_id_fk" FOREIGN KEY ("scholarship_id") REFERENCES "public"."scholarships"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scholarship_evidence" ADD CONSTRAINT "scholarship_evidence_scholarship_id_scholarships_id_fk" FOREIGN KEY ("scholarship_id") REFERENCES "public"."scholarships"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scholarships" ADD CONSTRAINT "scholarships_provider_country_countries_code_fk" FOREIGN KEY ("provider_country") REFERENCES "public"."countries"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scholarships" ADD CONSTRAINT "scholarships_provider_institution_id_institutions_id_fk" FOREIGN KEY ("provider_institution_id") REFERENCES "public"."institutions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scholarships" ADD CONSTRAINT "scholarships_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_queue" ADD CONSTRAINT "review_queue_scholarship_id_scholarships_id_fk" FOREIGN KEY ("scholarship_id") REFERENCES "public"."scholarships"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_queue" ADD CONSTRAINT "review_queue_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_events" ADD CONSTRAINT "verification_events_scholarship_id_scholarships_id_fk" FOREIGN KEY ("scholarship_id") REFERENCES "public"."scholarships"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_events" ADD CONSTRAINT "verification_events_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alert_digests" ADD CONSTRAINT "alert_digests_saved_filter_id_saved_filters_id_fk" FOREIGN KEY ("saved_filter_id") REFERENCES "public"."saved_filters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_notes" ADD CONSTRAINT "application_notes_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_tasks" ADD CONSTRAINT "application_tasks_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_scholarship_id_scholarships_id_fk" FOREIGN KEY ("scholarship_id") REFERENCES "public"."scholarships"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_scholarship_id_scholarships_id_fk" FOREIGN KEY ("scholarship_id") REFERENCES "public"."scholarships"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_scholarships" ADD CONSTRAINT "saved_scholarships_scholarship_id_scholarships_id_fk" FOREIGN KEY ("scholarship_id") REFERENCES "public"."scholarships"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "disciplines_broad_idx" ON "disciplines" USING btree ("broad_code");--> statement-breakpoint
CREATE INDEX "institutions_name_trgm_idx" ON "institutions" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "institutions_country_idx" ON "institutions" USING btree ("country_code");--> statement-breakpoint
CREATE UNIQUE INDEX "source_documents_source_url_idx" ON "source_documents" USING btree ("source_id","url_hash");--> statement-breakpoint
CREATE INDEX "source_documents_content_hash_idx" ON "source_documents" USING btree ("content_hash");--> statement-breakpoint
CREATE INDEX "source_documents_status_idx" ON "source_documents" USING btree ("status");--> statement-breakpoint
CREATE INDEX "sources_enabled_idx" ON "sources" USING btree ("enabled");--> statement-breakpoint
CREATE INDEX "sources_tier_idx" ON "sources" USING btree ("tier");--> statement-breakpoint
CREATE UNIQUE INDEX "scholarship_cycles_label_idx" ON "scholarship_cycles" USING btree ("scholarship_id","cycle_label");--> statement-breakpoint
CREATE INDEX "scholarship_cycles_deadline_idx" ON "scholarship_cycles" USING btree ("deadline_at");--> statement-breakpoint
CREATE INDEX "eligibility_levels_idx" ON "scholarship_eligibility" USING gin ("levels");--> statement-breakpoint
CREATE INDEX "eligibility_citizenship_idx" ON "scholarship_eligibility" USING gin ("citizenship_in");--> statement-breakpoint
CREATE INDEX "eligibility_study_countries_idx" ON "scholarship_eligibility" USING gin ("study_countries");--> statement-breakpoint
CREATE INDEX "eligibility_disciplines_idx" ON "scholarship_eligibility" USING gin ("disciplines");--> statement-breakpoint
CREATE UNIQUE INDEX "scholarship_evidence_field_idx" ON "scholarship_evidence" USING btree ("scholarship_id","field_path");--> statement-breakpoint
CREATE UNIQUE INDEX "scholarships_canonical_hash_idx" ON "scholarships" USING btree ("canonical_hash");--> statement-breakpoint
CREATE INDEX "scholarships_status_deadline_idx" ON "scholarships" USING btree ("status","next_deadline");--> statement-breakpoint
CREATE INDEX "scholarships_deadline_idx" ON "scholarships" USING btree ("next_deadline");--> statement-breakpoint
CREATE INDEX "scholarships_amount_idx" ON "scholarships" USING btree ("amount_max");--> statement-breakpoint
CREATE INDEX "scholarships_effort_idx" ON "scholarships" USING btree ("effort");--> statement-breakpoint
CREATE INDEX "scholarships_provider_country_idx" ON "scholarships" USING btree ("provider_country");--> statement-breakpoint
CREATE INDEX "scholarships_search_idx" ON "scholarships" USING gin ("search_vector");--> statement-breakpoint
CREATE INDEX "scholarships_title_trgm_idx" ON "scholarships" USING gin ("title" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "review_queue_status_idx" ON "review_queue" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "review_queue_reason_idx" ON "review_queue" USING btree ("reason");--> statement-breakpoint
CREATE INDEX "review_queue_scholarship_idx" ON "review_queue" USING btree ("scholarship_id");--> statement-breakpoint
CREATE INDEX "verification_events_scholarship_idx" ON "verification_events" USING btree ("scholarship_id","checked_at");--> statement-breakpoint
CREATE INDEX "verification_events_source_idx" ON "verification_events" USING btree ("source_id","checked_at");--> statement-breakpoint
CREATE INDEX "verification_events_outcome_idx" ON "verification_events" USING btree ("outcome");--> statement-breakpoint
CREATE UNIQUE INDEX "alert_digests_period_idx" ON "alert_digests" USING btree ("saved_filter_id","period_start","period_end");--> statement-breakpoint
CREATE INDEX "application_notes_application_idx" ON "application_notes" USING btree ("application_id");--> statement-breakpoint
CREATE INDEX "application_tasks_application_idx" ON "application_tasks" USING btree ("application_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "applications_user_scholarship_idx" ON "applications" USING btree ("user_id","scholarship_id");--> statement-breakpoint
CREATE INDEX "applications_user_stage_idx" ON "applications" USING btree ("user_id","stage");--> statement-breakpoint
CREATE INDEX "notifications_user_idx" ON "notifications" USING btree ("user_id","read_at");--> statement-breakpoint
CREATE INDEX "reminders_due_idx" ON "reminders" USING btree ("send_at","status");--> statement-breakpoint
CREATE INDEX "reminders_user_idx" ON "reminders" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "saved_filters_user_idx" ON "saved_filters" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "saved_scholarships_unique_idx" ON "saved_scholarships" USING btree ("user_id","scholarship_id");--> statement-breakpoint
CREATE INDEX "saved_scholarships_user_idx" ON "saved_scholarships" USING btree ("user_id");