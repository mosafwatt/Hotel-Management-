import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFacilitiesOptions1765136730214 implements MigrationInterface {
    name = 'AddFacilitiesOptions1765136730214'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "facility_options" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "facility_id" uuid NOT NULL, "title_en" character varying(255) NOT NULL, "title_ar" character varying(255) NOT NULL, "price_sar" numeric(10,2), "description_en" text, "description_ar" text, "is_available" boolean NOT NULL DEFAULT true, "order_index" integer NOT NULL DEFAULT '0', CONSTRAINT "PK_b9087dd04fd55b2994aab065972" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "options"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "category"`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "icon" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "price_sar" numeric(10,2)`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "description_en" text`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "description_ar" text`);
        await queryRunner.query(`CREATE TYPE "public"."facilities_service_category_enum" AS ENUM('laundry_men', 'laundry_women', 'laundry_kids', 'laundry_general')`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "service_category" "public"."facilities_service_category_enum"`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "parent_id" uuid`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "order_index" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "has_options" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "subItems" jsonb`);
        await queryRunner.query(`DROP INDEX "public"."IDX_78710d83553ccb02b9d2474f9f"`);

        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "facility_type"`);
        await queryRunner.query(`CREATE TYPE "public"."facilities_facility_type_enum" AS ENUM('laundry_service', 'luggage_service', 'room_service', 'amenities', 'food_beverages', 'hygiene_toiletries')`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "facility_type" "public"."facilities_facility_type_enum" NOT NULL DEFAULT 'laundry_service'`);
        await queryRunner.query(`ALTER TABLE "facilities" ALTER COLUMN "facility_type" DROP DEFAULT`);

        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "service_type"`);
        await queryRunner.query(`CREATE TYPE "public"."facilities_service_type_enum" AS ENUM('quick', 'normal', 'dry_washing', 'steam_washing', 'clothes_ironing')`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "service_type" "public"."facilities_service_type_enum"`);

        await queryRunner.query(`CREATE INDEX "IDX_78710d83553ccb02b9d2474f9f" ON "facilities" ("facility_type") `);
        await queryRunner.query(`CREATE INDEX "IDX_fd4596c9bce27c5ab5185c6d76" ON "facilities" ("parent_id") `);
        await queryRunner.query(`ALTER TABLE "facility_options" ADD CONSTRAINT "FK_3a0a9ea4dd03117e408edfbe540" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "facility_options" DROP CONSTRAINT "FK_3a0a9ea4dd03117e408edfbe540"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_fd4596c9bce27c5ab5185c6d76"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_78710d83553ccb02b9d2474f9f"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "service_type"`);
        await queryRunner.query(`DROP TYPE "public"."facilities_service_type_enum"`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "service_type" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "facility_type"`);
        await queryRunner.query(`DROP TYPE "public"."facilities_facility_type_enum"`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "facility_type" character varying(50) NOT NULL DEFAULT 'laundry_service'`);
        await queryRunner.query(`ALTER TABLE "facilities" ALTER COLUMN "facility_type" DROP DEFAULT`);
        await queryRunner.query(`CREATE INDEX "IDX_78710d83553ccb02b9d2474f9f" ON "facilities" ("facility_type") `);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "subItems"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "has_options"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "order_index"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "parent_id"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "service_category"`);
        await queryRunner.query(`DROP TYPE "public"."facilities_service_category_enum"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "description_ar"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "description_en"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "price_sar"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "icon"`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "category" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "options" jsonb DEFAULT '[]'`);
        await queryRunner.query(`DROP TABLE "facility_options"`);
    }
}