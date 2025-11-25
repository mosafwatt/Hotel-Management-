import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePackagesTable1764104997700 implements MigrationInterface {
    name = 'CreatePackagesTable1764104997700'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "packages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "description_en" character varying(500) NOT NULL, "description_ar" character varying(500) NOT NULL, "price_sar" numeric(10,2) NOT NULL, "price_usd" numeric(10,2) NOT NULL, "currency_sar_ar" character varying(20) NOT NULL DEFAULT 'ر.س', "currency_sar_en" character varying(20) NOT NULL DEFAULT 'SAR', "currency_usd_ar" character varying(20) NOT NULL DEFAULT 'دولار', "currency_usd_en" character varying(20) NOT NULL DEFAULT 'USD', "image" character varying(500) NOT NULL, "badge" character varying(100), "offer_kind_en" character varying(255), "offer_kind_ar" character varying(255), "packages_en" character varying(500), "packages_ar" character varying(500), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_020801f620e21f943ead9311c98" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "packages"`);
    }

}
