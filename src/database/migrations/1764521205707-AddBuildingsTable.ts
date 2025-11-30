import { MigrationInterface, QueryRunner } from "typeorm";

export class AddBuildingsTable1764521205707 implements MigrationInterface {
    name = 'AddBuildingsTable1764521205707'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "buildings" ("type" character varying(50) NOT NULL, "name_en" character varying(255) NOT NULL, "name_ar" character varying(255) NOT NULL, "description_en" text NOT NULL, "description_ar" text NOT NULL, "image_url" character varying(500), "offer_kind_en" character varying(255), "offer_kind_ar" character varying(255), "packages_en" text, "packages_ar" text, "badge" character varying(100), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_38f1715549d276b6351d3f4e52c" PRIMARY KEY ("type"))`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "updatedAt"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "building"`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "building_type" character varying(50) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19" FOREIGN KEY ("building_type") REFERENCES "buildings"("type") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "rooms" DROP CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "building_type"`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "building" character varying(50) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "updatedAt" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`DROP TABLE "buildings"`);
    }

}
