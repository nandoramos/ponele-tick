ALTER TABLE "items" ADD COLUMN "archive_batch_id" uuid;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "notification_not_before" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "recurrence_series" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "recurrence_series" ADD COLUMN "archived_from" date;--> statement-breakpoint
ALTER TABLE "recurrence_series" ADD COLUMN "paused_ranges" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "recurrence_series" ADD COLUMN "notification_not_before" timestamp with time zone;