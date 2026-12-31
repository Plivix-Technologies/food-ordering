import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_page" ADD COLUMN "promo_title" varchar DEFAULT 'Hungry for something new?';
  ALTER TABLE "home_page" ADD COLUMN "promo_text" varchar DEFAULT 'Browse every menu in one place and order from the kitchen you like.';
  ALTER TABLE "home_page" ADD COLUMN "promo_image_id" integer;
  ALTER TABLE "home_page" ADD CONSTRAINT "home_page_promo_image_id_media_id_fk" FOREIGN KEY ("promo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "home_page_promo_image_idx" ON "home_page" USING btree ("promo_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_page" DROP CONSTRAINT "home_page_promo_image_id_media_id_fk";
  
  DROP INDEX "home_page_promo_image_idx";
  ALTER TABLE "home_page" DROP COLUMN "promo_title";
  ALTER TABLE "home_page" DROP COLUMN "promo_text";
  ALTER TABLE "home_page" DROP COLUMN "promo_image_id";`)
}
