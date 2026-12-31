CREATE TABLE "recurrence_series" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"title" text NOT NULL,
	"notes" text,
	"has_checkbox" boolean DEFAULT true NOT NULL,
	"is_event" boolean DEFAULT false NOT NULL,
	"category_id" uuid,
	"priority" "priority" DEFAULT 'medium' NOT NULL,
	"start_date" date NOT NULL,
	"scheduled_time" time,
	"rule" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "series_owner_id_unique" UNIQUE("owner_id","id")
);
--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "series_id" uuid;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "occurrence_date" date;--> statement-breakpoint
ALTER TABLE "recurrence_series" ADD CONSTRAINT "recurrence_series_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurrence_series" ADD CONSTRAINT "series_owner_category_fk" FOREIGN KEY ("owner_id","category_id") REFERENCES "public"."categories"("owner_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "series_owner_start_idx" ON "recurrence_series" USING btree ("owner_id","start_date");--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_owner_series_fk" FOREIGN KEY ("owner_id","series_id") REFERENCES "public"."recurrence_series"("owner_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_series_date_unique" UNIQUE("series_id","occurrence_date");--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_series_occurrence_pair" CHECK (("items"."series_id" IS NULL) = ("items"."occurrence_date" IS NULL));