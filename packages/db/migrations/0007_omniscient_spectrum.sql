CREATE TABLE "catalogue_merges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scholarship_id" uuid NOT NULL,
	"source_id" uuid,
	"candidate_url" text NOT NULL,
	"candidate_title" text NOT NULL,
	"matched_url" text,
	"reason" text NOT NULL,
	"similarity" real,
	"merged_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalogue_merges_reason_valid" CHECK ("catalogue_merges"."reason" IN ('canonical_url', 'fingerprint', 'trigram')),
	CONSTRAINT "catalogue_merges_similarity_range" CHECK ("catalogue_merges"."similarity" IS NULL OR ("catalogue_merges"."similarity" >= 0 AND "catalogue_merges"."similarity" <= 1)),
	CONSTRAINT "catalogue_merges_text_length" CHECK (char_length("catalogue_merges"."candidate_url") <= 2048 AND char_length("catalogue_merges"."candidate_title") <= 300 AND ("catalogue_merges"."matched_url" IS NULL OR char_length("catalogue_merges"."matched_url") <= 2048))
);
--> statement-breakpoint
ALTER TABLE "catalogue_merges" ADD CONSTRAINT "catalogue_merges_scholarship_id_scholarships_id_fk" FOREIGN KEY ("scholarship_id") REFERENCES "public"."scholarships"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalogue_merges" ADD CONSTRAINT "catalogue_merges_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "catalogue_merges_scholarship_url_idx" ON "catalogue_merges" USING btree ("scholarship_id","candidate_url");--> statement-breakpoint
CREATE INDEX "catalogue_merges_scholarship_idx" ON "catalogue_merges" USING btree ("scholarship_id","merged_at");