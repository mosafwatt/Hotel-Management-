import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateEntityRelations1764721196135 implements MigrationInterface {
    name = 'UpdateEntityRelations1764721196135'

    public async up(queryRunner: QueryRunner): Promise<void> {

        await queryRunner.query(`ALTER TABLE "packages" DROP CONSTRAINT "FK_5ae1a78786f0fc0afe74453643b"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19"`);

        // Drop old columns
        await queryRunner.query(`ALTER TABLE "packages" DROP COLUMN "building_type"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "building_type"`);

        // Add new columns as nullable first
        await queryRunner.query(`ALTER TABLE "packages" ADD "building_type" character varying`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "building_type" character varying`);

        // Get the first available building type from buildings table
        const buildings = await queryRunner.query(`SELECT type FROM "buildings" ORDER BY created_at LIMIT 1`);
        const defaultBuildingType = buildings.length > 0 ? buildings[0].type : 'garden';

        // Update existing rows with a valid building type
        await queryRunner.query(`UPDATE "packages" SET "building_type" = $1 WHERE "building_type" IS NULL`, [defaultBuildingType]);
        await queryRunner.query(`UPDATE "rooms" SET "building_type" = $1 WHERE "building_type" IS NULL`, [defaultBuildingType]);

        // Now make NOT NULL
        await queryRunner.query(`ALTER TABLE "packages" ALTER COLUMN "building_type" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "building_type" SET NOT NULL`);

        // Re-add foreign key constraints
        await queryRunner.query(`ALTER TABLE "packages" ADD CONSTRAINT "FK_5ae1a78786f0fc0afe74453643b" FOREIGN KEY ("building_type") REFERENCES "buildings"("type") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19" FOREIGN KEY ("building_type") REFERENCES "buildings"("type") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "rooms" DROP CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19"`);
        await queryRunner.query(`ALTER TABLE "packages" DROP CONSTRAINT "FK_5ae1a78786f0fc0afe74453643b"`);

        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "building_type"`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "building_type" character varying(50) NOT NULL`);

        await queryRunner.query(`ALTER TABLE "packages" DROP COLUMN "building_type"`);
        await queryRunner.query(`ALTER TABLE "packages" ADD "building_type" character varying(50)`);

        await queryRunner.query(`ALTER TABLE "packages" ADD CONSTRAINT "FK_5ae1a78786f0fc0afe74453643b" FOREIGN KEY ("building_type") REFERENCES "buildings"("type") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19" FOREIGN KEY ("building_type") REFERENCES "buildings"("type") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }
}