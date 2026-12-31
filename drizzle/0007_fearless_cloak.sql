ALTER TABLE "items" ADD COLUMN "reminders" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "recurrence_series" ADD COLUMN "reminders" jsonb DEFAULT '[]'::jsonb NOT NULL;