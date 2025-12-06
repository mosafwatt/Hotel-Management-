import { MigrationInterface, QueryRunner } from "typeorm";

export class AddChildrenColumnInBooking1764936215373 implements MigrationInterface {
    name = 'AddChildrenColumnInBooking1764936215373'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. First add the new column for children
        await queryRunner.query(`ALTER TABLE "bookings" ADD "number_of_children" integer NOT NULL DEFAULT '0'`);

        // 2. Drop the foreign key constraints before modifying columns
        await queryRunner.query(`ALTER TABLE "packages" DROP CONSTRAINT "FK_5ae1a78786f0fc0afe74453643b"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19"`);

        // 3. Handle packages table - first update any NULL values to a default value
        // Check if there are existing records in packages table
        const packagesExist = await queryRunner.query(`SELECT EXISTS (SELECT 1 FROM "packages" LIMIT 1)`);

        if (packagesExist[0].exists) {
            // Get all building types from buildings table to use as reference
            const buildingTypes = await queryRunner.query(`SELECT type FROM "buildings"`);

            if (buildingTypes.length > 0) {
                // Use the first building type as default for existing records
                const defaultBuildingType = buildingTypes[0].type;
                await queryRunner.query(`UPDATE "packages" SET "building_type" = $1 WHERE "building_type" IS NULL`, [defaultBuildingType]);
            } else {
                // If no buildings exist, create a default one or set a placeholder
                await queryRunner.query(`UPDATE "packages" SET "building_type" = 'default' WHERE "building_type" IS NULL`);
                // Also insert a default building if it doesn't exist
                await queryRunner.query(`
                    INSERT INTO "buildings" ("type", "name_en", "name_ar", "description_en", "description_ar")
                    SELECT 'default', 'Default Building', 'المبنى الافتراضي', 'Default building description', 'وصف المبنى الافتراضي'
                    WHERE NOT EXISTS (SELECT 1 FROM "buildings" WHERE "type" = 'default')
                `);
            }
        }

        // 4. Now modify the packages table column with NOT NULL constraint
        await queryRunner.query(`ALTER TABLE "packages" ALTER COLUMN "building_type" TYPE character varying(50)`);
        await queryRunner.query(`ALTER TABLE "packages" ALTER COLUMN "building_type" SET NOT NULL`);

        // 5. Handle rooms table - update any NULL values
        const roomsWithNullBuildingType = await queryRunner.query(`SELECT COUNT(*) FROM "rooms" WHERE "building_type" IS NULL`);

        if (parseInt(roomsWithNullBuildingType[0].count) > 0) {
            // Get all building types from buildings table
            const buildingTypes = await queryRunner.query(`SELECT type FROM "buildings"`);

            if (buildingTypes.length > 0) {
                const defaultBuildingType = buildingTypes[0].type;
                await queryRunner.query(`UPDATE "rooms" SET "building_type" = $1 WHERE "building_type" IS NULL`, [defaultBuildingType]);
            } else {
                await queryRunner.query(`UPDATE "rooms" SET "building_type" = 'default' WHERE "building_type" IS NULL`);
                // Ensure default building exists
                await queryRunner.query(`
                    INSERT INTO "buildings" ("type", "name_en", "name_ar", "description_en", "description_ar")
                    SELECT 'default', 'Default Building', 'المبنى الافتراضي', 'Default building description', 'وصف المبنى الافتراضي'
                    WHERE NOT EXISTS (SELECT 1 FROM "buildings" WHERE "type" = 'default')
                `);
            }
        }

        // 6. Now modify the rooms table column with NOT NULL constraint
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "building_type" TYPE character varying(50)`);
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "building_type" SET NOT NULL`);

        // 7. Re-add foreign key constraints
        await queryRunner.query(`ALTER TABLE "packages" ADD CONSTRAINT "FK_5ae1a78786f0fc0afe74453643b" FOREIGN KEY ("building_type") REFERENCES "buildings"("type") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19" FOREIGN KEY ("building_type") REFERENCES "buildings"("type") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "rooms" DROP CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19"`);
        await queryRunner.query(`ALTER TABLE "packages" DROP CONSTRAINT "FK_5ae1a78786f0fc0afe74453643b"`);

        // Revert columns back to nullable
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "building_type" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "building_type" TYPE character varying`);

        await queryRunner.query(`ALTER TABLE "packages" ALTER COLUMN "building_type" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "packages" ALTER COLUMN "building_type" TYPE character varying`);

        // Re-add foreign key constraints with original definitions
        await queryRunner.query(`ALTER TABLE "packages" ADD CONSTRAINT "FK_5ae1a78786f0fc0afe74453643b" FOREIGN KEY ("building_type") REFERENCES "buildings"("type") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19" FOREIGN KEY ("building_type") REFERENCES "buildings"("type") ON DELETE NO ACTION ON UPDATE NO ACTION`);

        await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "number_of_children"`);
    }
}