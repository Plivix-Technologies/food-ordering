ALTER TABLE "orders" ADD COLUMN "fulfilment" text DEFAULT 'delivery' NOT NULL;--> statement-breakpoint
ALTER TABLE "restaurants" ADD COLUMN "collection" boolean DEFAULT true NOT NULL;