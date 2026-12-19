ALTER TABLE "scholarships" ALTER COLUMN "effort" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "scholarships" ADD COLUMN "value_text" text;--> statement-breakpoint
ALTER TABLE "scholarships" ADD CONSTRAINT "scholarships_value_text_length" CHECK ("scholarships"."value_text" IS NULL OR char_length("scholarships"."value_text") <= 300);