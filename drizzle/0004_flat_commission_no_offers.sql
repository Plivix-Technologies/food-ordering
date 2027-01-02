ALTER TABLE "restaurants" ALTER COLUMN "commission_value" SET DEFAULT 1000;--> statement-breakpoint
UPDATE "restaurants" SET "offer_percent" = 0, "offer_minimum" = 0;--> statement-breakpoint
UPDATE "restaurants" SET "commission_value" = 1000 WHERE "commission_type" = 'percent' AND ("commission_value" = 0 OR "slug" LIKE 'demo-%');
