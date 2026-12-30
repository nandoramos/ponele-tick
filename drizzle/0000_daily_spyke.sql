CREATE TYPE "public"."planning_list" AS ENUM('week', 'month', 'someday');--> statement-breakpoint
CREATE TYPE "public"."priority" AS ENUM('high', 'medium', 'low');--> statement-breakpoint
CREATE TYPE "public"."sort_mode" AS ENUM('manual', 'priority');--> statement-breakpoint
CREATE TYPE "public"."week_start" AS ENUM('monday', 'sunday');--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"icon" text NOT NULL,
	"manual_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_owner_id_unique" UNIQUE("owner_id","id"),
	CONSTRAINT "categories_nonblank_name" CHECK (length(btrim("categories"."name")) > 0)
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"title" text NOT NULL,
	"notes" text,
	"has_checkbox" boolean DEFAULT true NOT NULL,
	"is_event" boolean DEFAULT false NOT NULL,
	"category_id" uuid,
	"priority" "priority" DEFAULT 'medium' NOT NULL,
	"scheduled_date" date,
	"flexible_list" "planning_list" DEFAULT 'week',
	"scheduled_time" time,
	"completed_at" timestamp with time zone,
	"manual_order" integer DEFAULT 0 NOT NULL,
	"archived_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "items_owner_id_unique" UNIQUE("owner_id","id"),
	CONSTRAINT "items_nonblank_title" CHECK (length(btrim("items"."title")) > 0),
	CONSTRAINT "items_exactly_one_planning" CHECK (("items"."scheduled_date" IS NULL) <> ("items"."flexible_list" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "preferences" (
	"owner_id" text PRIMARY KEY NOT NULL,
	"default_priority" "priority" DEFAULT 'medium' NOT NULL,
	"default_list" "planning_list" DEFAULT 'week' NOT NULL,
	"sort_mode" "sort_mode" DEFAULT 'manual' NOT NULL,
	"week_start" "week_start" DEFAULT 'monday' NOT NULL,
	"snooze_minutes" integer DEFAULT 60 NOT NULL,
	"timezone" text,
	"push_enabled" boolean DEFAULT false NOT NULL,
	"notification_sound" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "preferences_positive_snooze" CHECK ("preferences"."snooze_minutes" > 0)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text,
	"email" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_google_identity" CHECK (length("users"."id") > 7 AND left("users"."id", 7) = 'google:')
);
--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_owner_category_fk" FOREIGN KEY ("owner_id","category_id") REFERENCES "public"."categories"("owner_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preferences" ADD CONSTRAINT "preferences_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "categories_owner_order_idx" ON "categories" USING btree ("owner_id","manual_order");--> statement-breakpoint
CREATE INDEX "items_owner_date_idx" ON "items" USING btree ("owner_id","scheduled_date");--> statement-breakpoint
CREATE INDEX "items_owner_list_idx" ON "items" USING btree ("owner_id","flexible_list");--> statement-breakpoint
CREATE INDEX "items_owner_category_idx" ON "items" USING btree ("owner_id","category_id");