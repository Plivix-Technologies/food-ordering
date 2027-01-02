ALTER TABLE "restaurants" ALTER COLUMN "minimum_order" SET DEFAULT 1000;--> statement-breakpoint
ALTER TABLE "restaurants" ADD COLUMN "postcode" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "restaurants" ADD COLUMN "latitude" double precision;--> statement-breakpoint
ALTER TABLE "restaurants" ADD COLUMN "longitude" double precision;--> statement-breakpoint
ALTER TABLE "restaurants" ADD COLUMN "range_miles" real;--> statement-breakpoint
UPDATE "restaurants" SET "minimum_order" = 1000 WHERE "minimum_order" < 1000;
