CREATE TABLE "agreement" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"agency_name" text DEFAULT '' NOT NULL,
	"template" text DEFAULT '' NOT NULL,
	"payout_terms" text DEFAULT '' NOT NULL,
	"card_fee_share" integer DEFAULT 50 NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "signatures" (
	"id" serial PRIMARY KEY NOT NULL,
	"restaurant_id" integer NOT NULL,
	"version" integer NOT NULL,
	"commission_type" text NOT NULL,
	"commission_value" integer NOT NULL,
	"card_fee_share" integer NOT NULL,
	"body" text NOT NULL,
	"signer_name" text NOT NULL,
	"signer_role" text NOT NULL,
	"signer_email" text NOT NULL,
	"ip" text DEFAULT '' NOT NULL,
	"signed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "restaurants" ADD COLUMN "pending_commission_type" text;--> statement-breakpoint
ALTER TABLE "restaurants" ADD COLUMN "pending_commission_value" integer;--> statement-breakpoint
ALTER TABLE "signatures" ADD CONSTRAINT "signatures_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "signatures_restaurant_id_index" ON "signatures" USING btree ("restaurant_id");