CREATE TABLE "push_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"device_id" uuid NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "push_owner_id_unique" UNIQUE("owner_id","id")
);
--> statement-breakpoint
CREATE TABLE "reminder_deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"subscription_id" uuid NOT NULL,
	"device_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"reminder_id" uuid NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'claimed' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "delivery_once_unique" UNIQUE("owner_id","device_id","item_id","reminder_id","due_at")
);
--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder_deliveries" ADD CONSTRAINT "reminder_deliveries_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder_deliveries" ADD CONSTRAINT "delivery_owner_subscription_fk" FOREIGN KEY ("owner_id","subscription_id") REFERENCES "public"."push_subscriptions"("owner_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder_deliveries" ADD CONSTRAINT "delivery_owner_item_fk" FOREIGN KEY ("owner_id","item_id") REFERENCES "public"."items"("owner_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "push_active_device_unique" ON "push_subscriptions" USING btree ("device_id") WHERE "push_subscriptions"."revoked_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "push_active_endpoint_unique" ON "push_subscriptions" USING btree ("endpoint") WHERE "push_subscriptions"."revoked_at" IS NULL;--> statement-breakpoint
CREATE INDEX "push_owner_idx" ON "push_subscriptions" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "delivery_owner_idx" ON "reminder_deliveries" USING btree ("owner_id");