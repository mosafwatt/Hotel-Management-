import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFacilitiesTable1764617452362 implements MigrationInterface {
    name = 'UpdateFacilitiesTable1764617452362'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "is_Active"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "item_id"`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "is_active" boolean NOT NULL DEFAULT true`);
        await queryRunner.query(`CREATE INDEX "IDX_78710d83553ccb02b9d2474f9f" ON "facilities" ("facility_type") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_78710d83553ccb02b9d2474f9f"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "is_active"`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "item_id" character varying(100) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "is_Active" boolean NOT NULL DEFAULT true`);
    }

}
