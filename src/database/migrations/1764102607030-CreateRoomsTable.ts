import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateRoomsTable1764102607030 implements MigrationInterface {
    name = 'CreateRoomsTable1764102607030'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "rooms" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name_en" character varying(255) NOT NULL, "name_ar" character varying(255) NOT NULL, "price_usd" numeric(10,2) NOT NULL, "price_sar" numeric(10,2) NOT NULL, "currency_sar_ar" character varying(20) NOT NULL DEFAULT 'ر.س', "currency_sar_en" character varying(20) NOT NULL DEFAULT 'SAR', "currency_usd_en" character varying(20) NOT NULL DEFAULT 'USD', "currency_usd_ar" character varying(20) NOT NULL DEFAULT 'دولار', "main_image" character varying(500) NOT NULL, "show_dosh" boolean NOT NULL DEFAULT false, "show_screen" boolean NOT NULL DEFAULT false, "show_wifi" boolean NOT NULL DEFAULT false, "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_0368a2d7c215f2d0458a54933f2" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "rooms"`);
    }

}
