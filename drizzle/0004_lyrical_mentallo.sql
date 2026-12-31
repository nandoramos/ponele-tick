ALTER TABLE "items" ADD COLUMN "recurrence_exception" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "recurrence_suppressed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "series_deletion_id" uuid;--> statement-breakpoint
ALTER TABLE "recurrence_series" ADD COLUMN "versions" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "recurrence_series" ADD COLUMN "cancellations" jsonb DEFAULT '[]'::jsonb NOT NULL;